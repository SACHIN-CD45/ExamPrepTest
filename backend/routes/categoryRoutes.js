import express from 'express';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Note } from '../models/Note.js';
import { cacheEngine } from '../utils/cache.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const router = express.Router();

// Helper: keep only categories whose entire ancestor chain is active
function filterEffectivelyActive(allCategories) {
  const byId = new Map();
  allCategories.forEach(c => byId.set(String(c._id), c));

  const memo = new Map();
  const isEffectivelyActive = (cat, seen = new Set()) => {
    const id = String(cat._id);
    if (memo.has(id)) return memo.get(id);
    if (seen.has(id)) return false;
    if (cat.isActive === false) {
      memo.set(id, false);
      return false;
    }
    if (!cat.parentId) {
      memo.set(id, true);
      return true;
    }
    const parent = byId.get(String(cat.parentId));
    // If parent record is missing (or deleted), keep only if active; if parent exists and inactive, hide child
    if (!parent) {
      memo.set(id, true);
      return true;
    }
    seen.add(id);
    const ok = isEffectivelyActive(parent, seen);
    memo.set(id, ok);
    return ok;
  };

  return allCategories.filter(c => isEffectivelyActive(c));
}

function purgeCategoryAndHierarchyCaches() {
  cacheEngine.invalidateByTag('categories');
  cacheEngine.invalidateByTag('categories-tree');
  cacheEngine.invalidateByTag('categories-roots');
  cacheEngine.invalidateByTag('hierarchy-tree');
  cacheEngine.invalidateByTag('hierarchy-context');
  cacheEngine.invalidateByTag('exams');
  cacheEngine.delPattern('*categories*');
  cacheEngine.delPattern('*hierarchy*');
  cacheEngine.delPattern('*exams*');
}

// ──────────────────────────────────────────────────────────────────
// GET /categories — Flat list (for SuperAdmin dropdowns & student app)
// ──────────────────────────────────────────────────────────────────
router.get('/', cacheEngine.middleware(60, 'categories'), async (req, res) => {
  try {
    const { activeOnly } = req.query;
    const raw = await Category.find({}).sort({ sortOrder: 1, name: 1 }).lean();
    const categories = activeOnly === 'true' ? filterEffectivelyActive(raw) : raw;
    res.json({ success: true, count: categories.length, categories });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /categories/tree — Full nested hierarchy for student app
// Returns root categories with nested children arrays (active chain only)
// ──────────────────────────────────────────────────────────────────
router.get('/tree', cacheEngine.middleware(60, 'categories-tree'), async (req, res) => {
  try {
    const raw = await Category.find({}).sort({ sortOrder: 1, name: 1 }).lean();
    const all = filterEffectivelyActive(raw);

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
    const rawSlug = req.params.slug.trim().toLowerCase();
    let category = await Category.findOne({ slug: rawSlug, isActive: true }).lean();
    
    if (!category) {
      // Smart fallback: try matching by partial slug or name in Category collection
      const cleanTerm = rawSlug.replace(/-/g, ' ').trim();
      category = await Category.findOne({
        $or: [
          { slug: new RegExp(`^${rawSlug}`, 'i') },
          { slug: new RegExp(rawSlug.replace(/-/g, '.*'), 'i') },
          { name: new RegExp(cleanTerm, 'i') }
        ],
        isActive: true
      }).lean();
    }

    // ── SMART EXAM FALLBACK (When slug is an Exam series like bihar-police-constable) ──
    if (!category) {
      const cleanTerm = rawSlug.replace(/-/g, ' ').trim();
      const exam = await Exam.findOne({
        $or: [
          { slug: rawSlug },
          { slug: new RegExp(`^${rawSlug}`, 'i') },
          { name: new RegExp(`^${cleanTerm}`, 'i') },
          { name: new RegExp(cleanTerm, 'i') }
        ],
        status: { $ne: 'archived' }
      }).populate('categoryIds').lean();

      if (exam) {
        const testCount = await Test.countDocuments({ examId: exam._id, status: { $ne: 'archived' } });
        const parentCategory = (exam.categoryIds && exam.categoryIds[0]) || null;

        const breadcrumbs = [];
        if (parentCategory) {
          breadcrumbs.push({ name: parentCategory.name, slug: parentCategory.slug });
        }
        breadcrumbs.push({ name: exam.name, slug: exam.slug });

        const isPolice = exam.slug.includes('police') || exam.name.toLowerCase().includes('police');
        const isBank = exam.slug.includes('bank') || exam.slug.includes('clerk') || exam.slug.includes('po');
        const isRailway = exam.slug.includes('railway') || exam.slug.includes('rrb');

        return res.json({
          success: true,
          category: {
            _id: exam._id,
            name: exam.name,
            slug: exam.slug,
            description: exam.description || `Official ${exam.name} examination test series, full mocks, PYQs and syllabus blueprints.`,
            type: isPolice ? 'police' : isBank ? 'banking' : isRailway ? 'railway' : 'govt',
            icon: isPolice ? '👮' : isBank ? '🏦' : isRailway ? '🚆' : '🏛️',
            stats: { examCount: 1, testCount }
          },
          children: [],
          breadcrumbs,
          stats: {
            examCount: 1,
            testCount
          }
        });
      }

      // ── COMING SOON VIRTUAL CATEGORY (For upcoming exams like MP Police, Delhi Police, CTET) ──
      const titleCase = rawSlug
        .split('-')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      const isPoliceSlug = rawSlug.includes('police');
      const isBankSlug = rawSlug.includes('bank') || rawSlug.includes('insurance');
      const isTeaching = rawSlug.includes('tet') || rawSlug.includes('ctet') || rawSlug.includes('teach');

      return res.json({
        success: true,
        category: {
          _id: `virtual_${rawSlug}`,
          name: titleCase,
          slug: rawSlug,
          description: `Official mock tests, previous year papers and syllabus curriculum for ${titleCase} (Curated for 2026 examination cycle).`,
          type: isPoliceSlug ? 'police' : isBankSlug ? 'banking' : isTeaching ? 'teaching' : 'govt',
          icon: isPoliceSlug ? '👮' : isBankSlug ? '🏦' : isTeaching ? '📖' : '🏛️',
          isComingSoon: true,
          stats: { examCount: 0, testCount: 0 }
        },
        children: [],
        breadcrumbs: [
          { name: 'Explore', slug: '' },
          { name: titleCase, slug: rawSlug }
        ],
        stats: {
          examCount: 0,
          testCount: 0
        }
      });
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
// POST /categories — Create category (Admin Only)
// ──────────────────────────────────────────────────────────────────
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { name, slug, parentId } = req.body;
    const cleanName = (name || '').trim();
    const cleanSlug = (slug || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim();

    if (!cleanName) {
      return res.status(400).json({ success: false, error: 'Category name is required' });
    }

    const parentQuery = (parentId && parentId !== 'null' && parentId !== 'undefined') ? parentId : null;

    // Check duplicate slug
    const existingSlug = await Category.findOne({ slug: cleanSlug });
    if (existingSlug) {
      return res.status(400).json({ success: false, error: `Category with slug "${cleanSlug}" already exists.` });
    }

    // Check duplicate name under the same parent
    const existingName = await Category.findOne({
      name: new RegExp(`^${cleanName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i'),
      parentId: parentQuery
    });
    if (existingName) {
      return res.status(400).json({ success: false, error: `Category with name "${cleanName}" already exists in this section.` });
    }

    const newCategory = new Category({
      ...req.body,
      name: cleanName,
      slug: cleanSlug,
      parentId: parentQuery
    });
    await newCategory.save();
    purgeCategoryAndHierarchyCaches();
    res.status(201).json({ success: true, category: newCategory });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// PUT /categories/:id — Update category (Admin Only)
// ──────────────────────────────────────────────────────────────────
router.put('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const updated = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    purgeCategoryAndHierarchyCaches();
    res.json({ success: true, category: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// DELETE /categories/:id — Delete category (+ recursive children) (Admin Only)
// ──────────────────────────────────────────────────────────────────
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const categoryId = req.params.id;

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

    const allIds = await collectDescendants(categoryId);

    // 1. Cleanly unlink from Exams
    await Exam.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 2. Cleanly unlink from Tests
    await Test.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 3. Cleanly unlink from Questions
    await Question.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 4. Cleanly unlink from Notes
    await Note.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 5. Delete all collected categories
    await Category.deleteMany({ _id: { $in: allIds } });
    
    purgeCategoryAndHierarchyCaches();

    res.json({ success: true, message: `Deleted ${allIds.length} categories (incl. children) and unlinked all dependent items cleanly.` });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
