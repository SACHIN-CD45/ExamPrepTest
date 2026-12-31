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

        filter.$or = [
          { categoryIds: { $in: allIds } },
          { slug: cleanSlug },
          { name: new RegExp(`^${cleanTerm}$`, 'i') },
          { name: new RegExp(`\\b${cleanTerm}\\b`, 'i') }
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

    // Parallel fetch: Lean exams + single aggregation count query + active categories
    const [rawExams, testCounts, allCats] = await Promise.all([
      Exam.find(filter)
        .populate('categoryIds', 'name slug type isActive parentId')
        .populate('qualificationIds', 'name slug')
        .populate('stateId', 'name code')
        .populate('subjectIds', 'name slug icon')
        .sort({ createdAt: -1 })
        .lean(),
      Test.aggregate([
        { $match: { status: { $ne: 'archived' } } },
        { $group: { _id: '$examId', count: { $sum: 1 } } }
      ]),
      Category.find({}).select('_id parentId isActive').lean()
    ]);

    // Filter out exams whose attached categories are ALL inactive (or under inactive parents)
    const catMap = new Map(allCats.map(c => [String(c._id), c]));
    const isCatActiveChain = (idStr, seen = new Set()) => {
      if (seen.has(idStr)) return false;
      const c = catMap.get(idStr);
      if (!c || c.isActive === false) return false;
      if (!c.parentId) return true;
      const pStr = String(c.parentId);
      if (!catMap.has(pStr)) return true;
      seen.add(idStr);
      return isCatActiveChain(pStr, seen);
    };
    const exams = rawExams.filter(ex => {
      if (!Array.isArray(ex.categoryIds) || ex.categoryIds.length === 0) return true;
      return ex.categoryIds.some(c => isCatActiveChain(String(c?._id || c)));
    });

    // Fast O(1) Map lookup for mock counts
    const countMap = new Map();
    testCounts.forEach(c => {
      if (c._id) countMap.set(String(c._id), c.count);
    });

    const enrichedExams = exams.map((exam) => {
      const examIdStr = String(exam._id);
      const mocksCount = countMap.get(examIdStr) || 0;
      const catType = exam.categoryIds?.[0]?.type || (exam.stateId ? 'state' : 'central');
      const qualName = exam.qualificationIds?.[0]?.name || exam.eligibility || 'GRADUATE';

      return {
        ...exam,
        id: examIdStr,
        title: exam.name,
        conductingBody: exam.conductingBody || exam.name || 'Official Examination Board',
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

// Get single exam details (supports ObjectId, slug, and legacy aliases)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let filter = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      filter = { _id: id };
    } else {
      const cleanSlug = id.toLowerCase().replace(/^exam_/, '').replace(/_/g, '-');
      filter = {
        $or: [
          { slug: id.toLowerCase() },
          { slug: cleanSlug },
          { name: new RegExp('^' + id.replace(/[-_]/g, ' ') + '$', 'i') }
        ]
      };
    }

    const rawExam = await Exam.findOne(filter)
      .populate('categoryIds', 'name slug type')
      .populate('qualificationIds', 'name slug')
      .populate('subjectIds', 'name')
      .lean();

    if (!rawExam) return res.status(404).json({ success: false, error: 'Exam not found' });

    const mocksCount = await Test.countDocuments({ examId: rawExam._id, status: { $ne: 'archived' } });
    const exam = {
      ...rawExam,
      mocksCount
    };
    res.json({ success: true, exam });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
