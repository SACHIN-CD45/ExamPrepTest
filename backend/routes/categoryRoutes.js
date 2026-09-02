import express from 'express';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

// ──────────────────────────────────────────────────────────────────
// GET /categories — Flat list (for SuperAdmin dropdowns & existing usage)
// ──────────────────────────────────────────────────────────────────
router.get('/', cacheEngine.middleware(120, 'categories'), async (req, res) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, count: categories.length, categories });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /categories/tree — Full nested hierarchy for student app
// Returns root categories with nested children arrays
// ──────────────────────────────────────────────────────────────────
router.get('/tree', cacheEngine.middleware(120, 'categories-tree'), async (req, res) => {
  try {
    const all = await Category.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Build tree from flat list
    const map = new Map();
    const roots = [];

    // First pass: index all items
    all.forEach(cat => {
      map.set(String(cat._id), { ...cat, children: [] });
    });

    // Second pass: attach children to parents
    all.forEach(cat => {
      const node = map.get(String(cat._id));
      if (cat.parentId && map.has(String(cat.parentId))) {
        map.get(String(cat.parentId)).children.push(node);
      } else {
        roots.push(node);
      }
    });

    res.json({ success: true, count: roots.length, tree: roots });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /categories/roots — Only root-level categories (for Explore index)
// ──────────────────────────────────────────────────────────────────
router.get('/roots', cacheEngine.middleware(120, 'categories-roots'), async (req, res) => {
  try {
    const roots = await Category.find({ parentId: null, isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Count children for each root
    const rootIds = roots.map(r => r._id);
    const childCounts = await Category.aggregate([
      { $match: { parentId: { $in: rootIds }, isActive: true } },
      { $group: { _id: '$parentId', count: { $sum: 1 } } }
    ]);
    const countMap = new Map();
    childCounts.forEach(c => countMap.set(String(c._id), c.count));

    const enriched = roots.map(r => ({
      ...r,
      childrenCount: countMap.get(String(r._id)) || 0
    }));

    res.json({ success: true, count: enriched.length, categories: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /categories/by-slug/:slug — Single category + children + exam/test stats
// Used by ExploreCategoryScreen for dynamic drill-down
// ──────────────────────────────────────────────────────────────────
router.get('/by-slug/:slug', cacheEngine.middleware(60, 'categories'), async (req, res) => {
  try {
    let category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
    if (!category) {
      // Smart fallback: try matching by partial slug or name
      const cleanTerm = req.params.slug.replace(/-/g, ' ').trim();
      category = await Category.findOne({
        $or: [
          { slug: new RegExp(`^${req.params.slug}`, 'i') },
          { name: new RegExp(cleanTerm, 'i') }
        ],
        isActive: true
      }).lean();
    }

    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }

    // Fetch direct children
    const children = await Category.find({ parentId: category._id, isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Count grandchildren for each child
    const childIds = children.map(c => c._id);
    const grandchildCounts = await Category.aggregate([
      { $match: { parentId: { $in: childIds }, isActive: true } },
      { $group: { _id: '$parentId', count: { $sum: 1 } } }
    ]);
    const gcMap = new Map();
    grandchildCounts.forEach(gc => gcMap.set(String(gc._id), gc.count));

    // Collect this category + all descendant IDs for exam/test counting
    const allDescendantIds = [category._id, ...childIds];
    const nameKeywords = category.name.replace(/[^a-zA-Z0-9\s]/g, '').split(' ').filter(w => w.length > 2);
    const nameRegexes = nameKeywords.map(w => new RegExp(w, 'i'));

    const examQuery = {
      $or: [
        { categoryIds: { $in: allDescendantIds } },
        { slug: new RegExp(req.params.slug.replace(/-/g, '.*'), 'i') },
        { name: new RegExp(category.name.replace(/[^a-zA-Z0-9\s]/g, '.*'), 'i') },
        ...(nameRegexes.length > 0 ? nameRegexes.map(rg => ({ name: rg })) : [])
      ],
      status: { $ne: 'archived' }
    };

    const examCount = await Exam.countDocuments(examQuery);
    const matchedExams = await Exam.find(examQuery).select('_id').lean();
    const matchedExamIds = matchedExams.map(e => e._id);

    const testQuery = {
      $or: [
        { categoryIds: { $in: allDescendantIds } },
        { examId: { $in: matchedExamIds } },
        { title: new RegExp(category.name.replace(/[^a-zA-Z0-9\s]/g, '.*'), 'i') },
        ...(nameRegexes.length > 0 ? nameRegexes.map(rg => ({ title: rg })) : [])
      ],
      status: { $ne: 'archived' }
    };

    const testCount = await Test.countDocuments(testQuery);

    // Build breadcrumb trail by walking up parentId chain
    const breadcrumbs = [{ name: category.name, slug: category.slug }];
    let currentParentId = category.parentId;
    while (currentParentId) {
      const parent = await Category.findById(currentParentId).lean();
      if (parent) {
        breadcrumbs.unshift({ name: parent.name, slug: parent.slug });
        currentParentId = parent.parentId;
      } else {
        break;
      }
    }

    const enrichedChildren = children.map(c => ({
      ...c,
      childrenCount: gcMap.get(String(c._id)) || 0
    }));

    res.json({
      success: true,
      category,
      children: enrichedChildren,
      breadcrumbs,
      stats: { examCount, testCount }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /categories — Create category
// ──────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const newCategory = new Category(req.body);
    await newCategory.save();
    cacheEngine.invalidateByTag('categories');
    cacheEngine.invalidateByTag('categories-tree');
    cacheEngine.invalidateByTag('categories-roots');
    res.status(201).json({ success: true, category: newCategory });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// PUT /categories/:id — Update category
// ──────────────────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const updated = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    cacheEngine.invalidateByTag('categories');
    cacheEngine.invalidateByTag('categories-tree');
    cacheEngine.invalidateByTag('categories-roots');
    res.json({ success: true, category: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// DELETE /categories/:id — Delete category (+ recursive children)
// ──────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    // Recursively find all descendant IDs
    const collectDescendants = async (parentId) => {
      const children = await Category.find({ parentId }).lean();
      let ids = [parentId];
      for (const child of children) {
        const childDescendants = await collectDescendants(child._id);
        ids = ids.concat(childDescendants);
      }
      return ids;
    };

    const allIds = await collectDescendants(req.params.id);
    await Category.deleteMany({ _id: { $in: allIds } });
    
    cacheEngine.invalidateByTag('categories');
    cacheEngine.invalidateByTag('categories-tree');
    cacheEngine.invalidateByTag('categories-roots');
    res.json({ success: true, message: `Deleted ${allIds.length} categories (incl. children)` });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
