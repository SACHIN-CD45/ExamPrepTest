import express from 'express';
import Blog from '../models/Blog.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. PUBLIC GET /api/blogs (List with Category Filter & Search)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get('/', cacheEngine.middleware(60, 'blogs'), async (req, res) => {
  try {
    const { category, search, page = 1, limit = 12, featured } = req.query;

    const query = { isPublished: true };
    if (category && category !== 'all') {
      query.category = category;
    }
    if (featured === 'true') {
      query.isFeatured = true;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { summary: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    let blogs = [];
    let total = 0;

    try {
      blogs = await Blog.find(query)
        .sort({ publishedAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .lean();

      total = await Blog.countDocuments(query);
    } catch (dbErr) {
      console.warn('DB Blog fetch error, utilizing fallback blogs:', dbErr.message);
    }

    // Strictly return real DB blogs (ZERO hardcoded fallback articles)
    res.json({
      success: true,
      data: blogs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching blogs:', error);
    res.status(500).json({ success: false, message: 'Server error fetching blogs', data: [] });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 2. PUBLIC GET /api/blogs/:slug (Single Blog Details + Related Articles)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    let blog = null;
    let relatedBlogs = [];

    try {
      blog = await Blog.findOneAndUpdate(
        { slug, isPublished: true },
        { $inc: { viewsCount: 1 } },
        { new: true }
      ).lean();

      if (blog) {
        relatedBlogs = await Blog.find({
          _id: { $ne: blog._id },
          category: blog.category,
          isPublished: true
        })
        .limit(3)
        .lean();
      }
    } catch (dbErr) {
      console.warn('DB single blog fetch error, looking in fallback:', dbErr.message);
    }

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog article not found'
      });
    }

    res.json({
      success: true,
      data: blog,
      related: relatedBlogs
    });
  } catch (error) {
    console.error('Error fetching blog detail:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 3. ADMIN GET /api/blogs/admin/all (All Blogs including Drafts)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get('/admin/all', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    let blogs = [];
    try {
      blogs = await Blog.find().sort({ createdAt: -1 }).lean();
    } catch (dbErr) {
      console.warn('DB admin blog fetch error:', dbErr.message);
    }

    res.json({
      success: true,
      data: blogs
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 4. ADMIN POST /api/blogs (Create New SEO Article)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const {
      title,
      titleHi,
      slug: customSlug,
      category,
      featuredImage,
      summary,
      summaryHi,
      content,
      contentHi,
      tags,
      relatedExamName,
      relatedTestId,
      metaTitle,
      metaDescription,
      keywords,
      schemaType,
      isPublished,
      isFeatured
    } = req.body;

    // Generate URL friendly slug if missing
    const slug = (customSlug || title)
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/--+/g, '-')
      .trim();

    const blog = new Blog({
      title,
      titleHi,
      slug,
      category: category || 'Exam Strategy',
      featuredImage: featuredImage || '',
      summary,
      summaryHi,
      content,
      contentHi,
      tags: Array.isArray(tags) ? tags : (tags ? String(tags).split(',').map(t => t.trim()) : []),
      relatedExamName: relatedExamName || '',
      relatedTestId: relatedTestId || '',
      metaTitle: metaTitle || title,
      metaDescription: metaDescription || summary,
      keywords: Array.isArray(keywords) ? keywords : (keywords ? String(keywords).split(',').map(k => k.trim()) : []),
      schemaType: schemaType || 'Article',
      isPublished: isPublished !== false,
      isFeatured: Boolean(isFeatured),
      publishedAt: new Date()
    });

    const saved = await blog.save();
    cacheEngine.invalidateByTag('blogs');
    cacheEngine.delPattern('*blog*');

    res.status(201).json({
      success: true,
      message: 'SEO Blog article published successfully',
      data: saved
    });
  } catch (error) {
    console.error('Error creating blog:', error);
    res.status(500).json({ success: false, message: error.message || 'Error creating blog post' });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 5. ADMIN PUT /api/blogs/:id (Update Blog Post)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.put('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.tags && !Array.isArray(updateData.tags)) {
      updateData.tags = String(updateData.tags).split(',').map(t => t.trim());
    }
    if (updateData.keywords && !Array.isArray(updateData.keywords)) {
      updateData.keywords = String(updateData.keywords).split(',').map(k => k.trim());
    }

    const updated = await Blog.findByIdAndUpdate(id, updateData, { new: true });
    cacheEngine.invalidateByTag('blogs');
    cacheEngine.delPattern('*blog*');

    res.json({
      success: true,
      message: 'Article updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating blog:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating blog post' });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 6. ADMIN DELETE /api/blogs/:id (Delete Blog Post)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;
    await Blog.findByIdAndDelete(id);
    cacheEngine.invalidateByTag('blogs');
    cacheEngine.delPattern('*blog*');

    res.json({
      success: true,
      message: 'Article deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting blog:', error);
    res.status(500).json({ success: false, message: error.message || 'Error deleting blog post' });
  }
});

export default router;
