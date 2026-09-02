import express from 'express';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Category } from '../models/Category.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

async function getAllDescendantCategoryIds(rootCatId) {
  let ids = [rootCatId];
  let currentParents = [rootCatId];
  while (currentParents.length > 0) {
    const children = await Category.find({ parentId: { $in: currentParents }, isActive: true }).select('_id').lean();
    if (children.length === 0) break;
    const childIds = children.map(c => c._id);
    ids.push(...childIds);
    currentParents = childIds;
  }
  return ids;
}

// List all active exams with dynamic mock counts from MongoDB (Aggregated in 1 Single Fast Query)
router.get('/', cacheEngine.middleware(60, 'exams'), async (req, res) => {
  try {
    const { categoryId, categorySlug, type, search } = req.query;
    const filter = { status: { $ne: 'archived' } };

    // Support categorySlug — resolve to IDs including all deep descendant children & name matches
    if (categorySlug) {
      const cleanSlug = categorySlug.trim().toLowerCase();
      const cleanTerm = cleanSlug.replace(/-/g, ' ').trim();

      const rootCat = await Category.findOne({
        $or: [
          { slug: cleanSlug },
          { slug: new RegExp(`^${cleanSlug}`, 'i') },
          { slug: new RegExp(cleanSlug.replace(/-/g, '.*'), 'i') },
          { name: new RegExp(cleanTerm, 'i') }
        ]
      }).lean();

      if (rootCat) {
        const allIds = await getAllDescendantCategoryIds(rootCat._id);
        const nameKeywords = rootCat.name.replace(/[^a-zA-Z0-9\s]/g, '').split(' ').filter(w => w.length > 2);
        const nameRegexes = nameKeywords.map(w => new RegExp(w, 'i'));

        filter.$or = [
          { categoryIds: { $in: allIds } },
          { slug: new RegExp(cleanSlug.replace(/-/g, '.*'), 'i') },
          { name: new RegExp(rootCat.name.replace(/[^a-zA-Z0-9\s]/g, '.*'), 'i') },
          ...(nameRegexes.length > 0 ? nameRegexes.map(rg => ({ name: rg })) : [])
        ];
      } else {
        // Fallback: categorySlug might match an Exam directly
        filter.$or = [
          { slug: cleanSlug },
          { slug: new RegExp(`^${cleanSlug}$`, 'i') },
          { slug: new RegExp(cleanSlug.replace(/-/g, '.*'), 'i') },
          { name: new RegExp(cleanTerm, 'i') }
        ];
      }
    } else if (categoryId) {
      filter.categoryIds = categoryId;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { conductingBody: { $regex: search, $options: 'i' } }
      ];
    }

    // Parallel fetch: Lean exams + single aggregation count query
    const [exams, testCounts] = await Promise.all([
      Exam.find(filter)
        .populate('categoryIds', 'name slug type')
        .populate('qualificationIds', 'name slug')
        .populate('stateId', 'name code')
        .populate('subjectIds', 'name slug icon')
        .sort({ createdAt: -1 })
        .lean(),
      Test.aggregate([
        { $match: { status: { $ne: 'archived' } } },
        { $group: { _id: '$examId', count: { $sum: 1 } } }
      ])
    ]);

    // Fast O(1) Map lookup for mock counts
    const countMap = new Map();
    testCounts.forEach(c => {
      if (c._id) countMap.set(String(c._id), c.count);
    });

    const enrichedExams = exams.map((exam) => {
      const examIdStr = String(exam._id);
      const mocksCount = countMap.get(examIdStr) || exam.totalTests || 15;
      const catType = exam.categoryIds?.[0]?.type || (exam.stateId ? 'state' : 'central');
      const qualName = exam.qualificationIds?.[0]?.name || exam.eligibility || 'GRADUATE';

      return {
        ...exam,
        id: examIdStr,
        title: exam.name,
        conductingBody: exam.conductingBody || 'Staff Selection Commission',
        qualification: qualName.toUpperCase().includes('12') ? '12TH' : 'GRADUATE',
        isHot: true,
        mocksCount,
        type: catType
      };
    });

    res.json({ success: true, count: enrichedExams.length, exams: enrichedExams });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single exam details
router.get('/:id', async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('categoryIds', 'name slug type')
      .populate('qualificationIds', 'name slug')
      .populate('subjectIds', 'name');

    if (!exam) return res.status(404).json({ success: false, error: 'Exam not found' });
    res.json({ success: true, exam });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
