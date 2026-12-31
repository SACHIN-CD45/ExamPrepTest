import express from 'express';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Course } from '../models/Course.js';
import { Note } from '../models/Note.js';
import Blog from '../models/Blog.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();
const BASE_URL = 'https://www.examlyn.in';

/**
 * Enterprise Dynamic Sitemap Generator
 * Automatically queries live MongoDB collections:
 * - Categories: /user/explore/:slug (Auto updates when SuperAdmin adds new categories)
 * - Exams: /user/exams/:id & /user/exams/:id/syllabus
 * - Mock Tests: /user/tests/:id/instructions
 * - SEO Blogs: /blog/:slug
 * - Static Landing & Feature Pages
 */
export async function generateSitemapXml() {
  const cached = cacheEngine.get('sitemap_xml');
  if (cached) return cached;

  const now = new Date().toISOString();

  // 1. Core static routes
  const staticUrls = [
    { loc: `${BASE_URL}/`, priority: '1.00', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/home`, priority: '0.95', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/explore`, priority: '0.95', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/tests`, priority: '0.95', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/exams`, priority: '0.95', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/live-tests`, priority: '0.90', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/current-affairs`, priority: '0.90', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/omr-portal`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${BASE_URL}/user/pass`, priority: '0.90', changefreq: 'weekly' },
    { loc: `${BASE_URL}/user/notes`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${BASE_URL}/user/flashcards`, priority: '0.80', changefreq: 'weekly' },
    { loc: `${BASE_URL}/user/leaderboard`, priority: '0.75', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/syllabus`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${BASE_URL}/blog`, priority: '0.85', changefreq: 'daily' },
    { loc: `${BASE_URL}/privacy-policy`, priority: '0.30', changefreq: 'monthly' },
    { loc: `${BASE_URL}/terms-and-conditions`, priority: '0.30', changefreq: 'monthly' },
    { loc: `${BASE_URL}/refund-policy`, priority: '0.30', changefreq: 'monthly' },
  ];

  // 2. Dynamic Categories (Live from MongoDB - Whenever Admin adds category, it auto-reflects)
  let categoryUrls = [];
  try {
    const categories = await Category.find({ isActive: true }).select('slug updatedAt createdAt').lean();
    categoryUrls = categories
      .filter(cat => cat && cat.slug)
      .map(cat => ({
        loc: `${BASE_URL}/user/explore/${encodeURIComponent(cat.slug)}`,
        lastmod: cat.updatedAt ? new Date(cat.updatedAt).toISOString() : (cat.createdAt ? new Date(cat.createdAt).toISOString() : now),
        priority: '0.85',
        changefreq: 'weekly'
      }));
  } catch (e) {
    console.warn('Sitemap categories fetch fallback:', e.message);
  }

  // 3. Dynamic Exams (Live from MongoDB)
  let examUrls = [];
  try {
    const exams = await Exam.find({ status: { $ne: 'archived' } }).select('_id updatedAt createdAt').lean();
    examUrls = exams.flatMap(exam => [
      {
        loc: `${BASE_URL}/user/exams/${exam._id}`,
        lastmod: exam.updatedAt ? new Date(exam.updatedAt).toISOString() : now,
        priority: '0.85',
        changefreq: 'weekly'
      },
      {
        loc: `${BASE_URL}/user/exams/${exam._id}/syllabus`,
        lastmod: exam.updatedAt ? new Date(exam.updatedAt).toISOString() : now,
        priority: '0.80',
        changefreq: 'weekly'
      }
    ]);
  } catch (e) {
    console.warn('Sitemap exams fetch fallback:', e.message);
  }

  // 4. Crawlable Hub URLs (avoid emitting robots-disallowed /instructions URLs)
  const testUrls = [
    { loc: `${BASE_URL}/user/courses`, lastmod: now, priority: '0.90', changefreq: 'daily' },
    { loc: `${BASE_URL}/user/sample-papers`, lastmod: now, priority: '0.85', changefreq: 'weekly' },
    { loc: `${BASE_URL}/user/ai-teacher`, lastmod: now, priority: '0.80', changefreq: 'weekly' }
  ];

  // 5. Dynamic SEO Blogs (Live from MongoDB)
  let blogUrls = [];
  try {
    const blogs = await Blog.find({ isPublished: true }).select('slug updatedAt createdAt').lean();
    blogUrls = blogs
      .filter(b => b && b.slug)
      .map(b => ({
        loc: `${BASE_URL}/blog/${encodeURIComponent(b.slug)}`,
        lastmod: b.updatedAt ? new Date(b.updatedAt).toISOString() : now,
        priority: '0.75',
        changefreq: 'weekly'
      }));
  } catch (e) {
    console.warn('Sitemap blogs fetch fallback:', e.message);
  }

  // 6. Dynamic Published Video Courses & Notes (Live from MongoDB)
  let courseUrls = [];
  try {
    const courses = await Course.find({ isPublished: true }).select('_id slug updatedAt createdAt').lean();
    courseUrls = courses.map(c => ({
      loc: `${BASE_URL}/user/courses/${encodeURIComponent(c.slug || String(c._id))}`,
      lastmod: c.updatedAt ? new Date(c.updatedAt).toISOString() : now,
      priority: '0.85',
      changefreq: 'weekly'
    }));
  } catch (e) {
    console.warn('Sitemap courses fetch fallback:', e.message);
  }

  let noteUrls = [];
  try {
    const notes = await Note.find().select('_id updatedAt createdAt').limit(200).lean();
    noteUrls = notes.map(n => ({
      loc: `${BASE_URL}/user/notes/${n._id}`,
      lastmod: n.updatedAt ? new Date(n.updatedAt).toISOString() : now,
      priority: '0.70',
      changefreq: 'monthly'
    }));
  } catch (e) {
    console.warn('Sitemap notes fetch fallback:', e.message);
  }

  const allUrls = [
    ...staticUrls.map(u => ({ ...u, lastmod: now })),
    ...categoryUrls,
    ...examUrls,
    ...testUrls,
    ...courseUrls,
    ...noteUrls,
    ...blogUrls
  ];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
  xml += `        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n`;
  xml += `        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n`;
  xml += `        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n\n`;

  allUrls.forEach(item => {
    xml += `  <url>\n`;
    xml += `    <loc>${item.loc}</loc>\n`;
    xml += `    <lastmod>${item.lastmod}</lastmod>\n`;
    xml += `    <changefreq>${item.changefreq}</changefreq>\n`;
    xml += `    <priority>${item.priority}</priority>\n`;
    xml += `  </url>\n\n`;
  });

  xml += `</urlset>`;

  // Cache in memory for 15 minutes (instantly cleared when admin updates categories)
  cacheEngine.set('sitemap_xml', xml, 900);
  return xml;
}

const sitemapHandler = async (req, res) => {
  try {
    const xml = await generateSitemapXml();
    res.header('Content-Type', 'application/xml; charset=utf-8');
    res.header('Cache-Control', 'public, max-age=900, stale-while-revalidate=3600');
    res.send(xml);
  } catch (err) {
    console.error('Error generating dynamic sitemap:', err);
    res.status(500).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
  }
};

router.get('/sitemap.xml', sitemapHandler);
router.get('/', sitemapHandler);

export default router;
