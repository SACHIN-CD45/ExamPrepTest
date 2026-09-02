import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { 
  BookOpen, 
  Search, 
  TrendingUp, 
  Clock, 
  ChevronRight, 
  Sparkles, 
  Tag, 
  ArrowRight,
  Eye,
  CheckCircle2,
  GraduationCap,
  Zap,
  Brain,
  FileCheck,
  Flame,
  Award,
  Layers,
  FileText
} from 'lucide-react';
import { blogApi } from '../../lib/api';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';

const FALLBACK_ARTICLES = [
  {
    id: 'blog_1',
    _id: 'blog_1',
    title: 'UP Police Constable 2026 Expected Cut-Off & Shift-Wise Safe Score Analysis',
    titleHi: 'यूपी पुलिस कांस्टेबल 2026 संभावित कट-ऑफ एवं शिफ्ट-वार सेफ स्कोर विश्लेषण',
    slug: 'up-police-constable-2026-expected-cut-off-analysis',
    category: 'Cut-Off Analysis',
    summary: 'Comprehensive analysis of UP Police Constable exam normalization, category-wise safe scores (General, OBC, SC, ST), and expected cut-off benchmarks based on student attempts.',
    featuredImage: '/weblogoexamlyn.webp',
    author: { name: 'Dr. Vivek Verma', role: 'Chief Exam Analyst & Ex-Invigilator' },
    tags: ['UP Police', 'Cut Off 2026', 'Safe Score', 'Exam Pattern'],
    relatedExamName: 'UP Police Constable (CSBC)',
    readTimeMinutes: 5,
    isPublished: true,
    isFeatured: true,
    viewsCount: 14280,
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
  },
  {
    id: 'blog_2',
    _id: 'blog_2',
    title: 'SSC CGL 2026 Tier-1 Complete Syllabus, Section-Wise Weightage & 60-Day Study Plan',
    titleHi: 'एसएससी सीजीएल 2026 टियर-1 संपूर्ण पाठ्यक्रम, टॉपिक वेटेज एवं 60-दिवसीय स्टडी प्लान',
    slug: 'ssc-cgl-2026-tier-1-complete-syllabus-study-plan',
    category: 'Syllabus & Pattern',
    summary: 'Detailed chapter weightage breakdown for Quantitative Aptitude, General Intelligence, English Language, and General Awareness along with a high-efficiency 60-day timetable.',
    featuredImage: '/weblogoexamlyn.webp',
    author: { name: 'Pooja Kashyap', role: 'Senior SSC Faculty & Content Lead' },
    tags: ['SSC CGL', 'Syllabus PDF', 'Study Plan', 'Quantitative Aptitude'],
    relatedExamName: 'SSC CGL Tier-1',
    readTimeMinutes: 6,
    isPublished: true,
    isFeatured: false,
    viewsCount: 22410,
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString()
  },
  {
    id: 'blog_3',
    _id: 'blog_3',
    title: 'Railway RRB NTPC Shift-Wise Question Trends: Science & Static GK Repeated Patterns',
    titleHi: 'रेलवे आरआरबी एनटीपीसी शिफ्ट-वार प्रश्न प्रवृत्तियां: विज्ञान एवं स्टेटिक जीके रिपीटेड पैटर्न',
    slug: 'railway-rrb-ntpc-shift-wise-question-trends-repeated-patterns',
    category: 'Preparation Strategy',
    summary: 'Analysis of past 5 years of RRB NTPC CBT-1 questions reveals 45+ concepts that repeat in every single shift. Master these high-yield topics to lock in 35+ marks in General Awareness.',
    featuredImage: '/weblogoexamlyn.webp',
    author: { name: 'Examlyn Research Wing', role: 'Railway Exam Specialists' },
    tags: ['RRB NTPC', 'Railway Exams', 'Static GK', 'Science MCQs'],
    relatedExamName: 'Railway RRB NTPC Non-Tech',
    readTimeMinutes: 4,
    isPublished: true,
    isFeatured: false,
    viewsCount: 18950,
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString()
  }
];

export const BlogListScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { data: blogResponse, isLoading } = useQuery({
    queryKey: ['public-blogs', selectedCategory, searchTerm],
    queryFn: () => blogApi.getAll({ category: selectedCategory, search: searchTerm }),
  });

  const rawBlogs = blogResponse?.data || (Array.isArray(blogResponse) ? blogResponse : []) || [];
  const blogs = rawBlogs.length > 0 ? rawBlogs : FALLBACK_ARTICLES;
  
  // Featured article is the first featured or index 0
  const featuredBlog = blogs.find((b: any) => b.isFeatured) || blogs[0];
  const regularBlogs = blogs.filter((b: any) => (b._id || b.id || b.slug) !== (featuredBlog?._id || featuredBlog?.id || featuredBlog?.slug));

  const categories = [
    { id: 'all', label: '🔥 All Guides', count: blogs.length },
    { id: 'Cut-Off Analysis', label: '📊 Cut-Off & Safe Scores', count: blogs.filter((b: any) => b.category === 'Cut-Off Analysis').length },
    { id: 'Syllabus & Pattern', label: '📖 Syllabus & Pattern', count: blogs.filter((b: any) => b.category === 'Syllabus & Pattern').length },
    { id: 'Preparation Strategy', label: '🎯 60-Day Study Plans', count: blogs.filter((b: any) => b.category === 'Preparation Strategy').length },
    { id: 'Exam Notifications', label: '📢 Exam Notifications', count: blogs.filter((b: any) => b.category === 'Exam Notifications').length },
    { id: 'Current Affairs & GK', label: '🌍 Static GK & Affairs', count: blogs.filter((b: any) => b.category === 'Current Affairs & GK').length }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased selection:bg-brand-500 selection:text-white">
      <SeoHead 
        title="Official Exam Guides, Cut-Offs & Syllabus Breakdown | Examlyn Insights"
        description="Data-backed analysis of shift-wise question trends, normalization safe scores, chapter weightage, and proven topper strategies for SSC, Railways, Banking, Police & State PSC exams."
        canonicalUrl="https://www.examlyn.in/blog"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Exam Guides & Insights', url: '/blog' }
        ]}
      />
      
      {/* ── 1. STICKY TOP NAVBAR (LOCKED ON TOP) ── */}
      <PublicHeader />

      {/* ── 2. HERO SEARCH & CATEGORIES BANNER ── */}
      <section className="bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-white pt-10 pb-16 px-4 sm:px-6 md:px-8 relative overflow-hidden border-b border-slate-800">
        
        {/* Soft background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-72 bg-indigo-600/15 blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center space-y-4 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-xs font-black uppercase tracking-wider shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Official Exam Insights & Faculty Research</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
            Official Exam Guides, Cut-Offs & Syllabus Breakdown
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed font-medium">
            Data-backed analysis of shift-wise question trends, normalization safe scores, chapter weightage, and proven topper strategies for 2026 competitive examinations.
          </p>

          {/* Search Input Bar */}
          <div className="max-w-2xl mx-auto pt-3">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-brand-400 transition-colors" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by exam (e.g. UP Police, SSC CGL, RRB NTPC, Safe Score)..."
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 dark:bg-slate-900/90 backdrop-blur-md border border-white/20 dark:border-slate-700 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent shadow-xl transition-all"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-bold text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> 100% Free & Open Access
            </span>
            <span className="flex items-center gap-1.5 font-bold text-slate-300">
              <Award className="h-3.5 w-3.5 text-indigo-400" /> Verified by Ex-Invigilators
            </span>
            <span className="flex items-center gap-1.5 font-bold text-slate-300">
              <Flame className="h-3.5 w-3.5 text-amber-400" /> Updated for 2026 Syllabus
            </span>
          </div>

        </div>
      </section>

      {/* ── 3. MAIN CONTENT SECTION WITH STICKY SIDEBAR ── */}
      <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 py-8 flex-1">
        
        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-2 shadow-2xs ${
                selectedCategory === cat.id
                  ? 'bg-brand-600 text-white font-black shadow-md shadow-brand-600/30 scale-102'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850'
              }`}
            >
              <span>{cat.label}</span>
              {cat.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                  selectedCategory === cat.id ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}>
                  {cat.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 12-Column Grid (8 Cols Articles + 4 Cols Sticky Sidebar) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ── LEFT COLUMN (ARTICLES FEED - 8 COLS) ── */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* 🌟 FEATURED MASTER GUIDE (HERO CARD) */}
            {featuredBlog && !searchTerm && selectedCategory === 'all' && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-indigo-200/80 dark:border-indigo-900/60 p-6 sm:p-8 shadow-lg hover:shadow-xl transition-all relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-48 h-48 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="px-3 py-1 rounded-full bg-brand-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                    ⭐ Featured Master Guide
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold border border-indigo-200 dark:border-indigo-900">
                    {featuredBlog.category}
                  </span>
                  {featuredBlog.relatedExamName && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-900">
                      🎯 {featuredBlog.relatedExamName}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 flex items-center gap-1 font-medium ml-auto">
                    <Clock className="h-3.5 w-3.5" /> {featuredBlog.readTimeMinutes || 5} min read
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors leading-snug">
                  <Link to={`/blog/${featuredBlog.slug}`}>
                    {featuredBlog.title}
                  </Link>
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-3 line-clamp-3 font-normal">
                  {featuredBlog.summary}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-700 text-white flex items-center justify-center font-black text-xs shadow-xs">
                      {(featuredBlog.author?.name || 'E')[0]}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {typeof featuredBlog.author === 'object' ? featuredBlog.author?.name : (featuredBlog.author || 'Examlyn Board')}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {typeof featuredBlog.author === 'object' ? featuredBlog.author?.role : 'Senior Exam Analyst'}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/blog/${featuredBlog.slug}`}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black shadow-md shadow-brand-600/30 transition-transform active:scale-95 self-start sm:self-auto"
                  >
                    <span>Read Complete Guide</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}

            {/* FEED SECTION HEADER */}
            <div className="flex items-center justify-between pt-2">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-brand-500" />
                <span>All Published Exam Analysis & Articles ({blogs.length})</span>
              </h3>
            </div>

            {/* ARTICLES FEED GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(regularBlogs.length > 0 ? regularBlogs : blogs).map((blog: any) => (
                <article
                  key={blog._id || blog.id || blog.slug}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs hover:shadow-md hover:border-brand-500/50 transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-extrabold border border-indigo-200 dark:border-indigo-900">
                        {blog.category}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                        <Clock className="h-3 w-3" /> {blog.readTimeMinutes || 4}m read
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-2 leading-snug">
                      <Link to={`/blog/${blog.slug}`}>
                        {blog.title}
                      </Link>
                    </h4>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {blog.summary}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold flex items-center justify-center">
                        {(blog.author?.name || 'E')[0]}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                        {typeof blog.author === 'object' ? blog.author?.name : 'Examlyn Board'}
                      </span>
                    </div>

                    <Link
                      to={`/blog/${blog.slug}`}
                      className="text-xs font-black text-brand-600 dark:text-brand-400 group-hover:underline flex items-center gap-1"
                    >
                      <span>Read Guide</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

          </div>

          {/* ── RIGHT COLUMN (STICKY CONVERSION SIDEBAR - 4 COLS) ── */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
            
            {/* 1. TEST PASS BANNER WIDGET */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 text-slate-950 shadow-xl space-y-4">
              <span className="px-3 py-1 rounded-full bg-slate-950 text-amber-300 text-[10px] font-black uppercase tracking-wider shadow-xs">
                ⚡ Examlyn Pass From ₹49
              </span>
              <h3 className="text-lg font-black leading-tight text-slate-950">
                Unlock 260+ Full CBT Mock Tests & Shift PYQs
              </h3>
              <p className="text-xs text-amber-950/80 leading-relaxed font-semibold">
                Get unlimited access to All-India Live Arena, AI Weakness Radar, step-by-step solutions, and 1-Click Printable OMR Sheets.
              </p>
              <button
                onClick={() => navigate('/user/pass')}
                className="w-full py-3 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black text-xs shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Zap className="h-4 w-4 text-amber-400" />
                <span>View Test Pass Plans (₹49 / ₹79)</span>
              </button>
            </div>

            {/* 2. SMART FLASHCARDS ACTIVE RECALL WIDGET */}
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-fuchsia-200/80 dark:border-fuchsia-900/60 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 text-[10px] font-black uppercase tracking-wider border border-fuchsia-500/20">
                  🧠 Active Recall
                </span>
                <span className="text-[11px] font-bold text-amber-500 flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 fill-amber-500" /> 5-Day Streak
                </span>
              </div>

              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                Spaced-Repetition Smart Flashcards
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Retain 95%+ of Indian Polity Articles, Quant shortcuts, and Hindi Grammar with scientific Leitner intervals.
              </p>

              <button
                onClick={() => navigate('/user/flashcards')}
                className="w-full py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-black shadow-xs transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Brain className="h-4 w-4" />
                <span>Practice Flashcard Decks</span>
              </button>
            </div>

            {/* 3. POPULAR EXAMS DIRECTORY */}
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-brand-500" />
                <span>Popular Mock Test Series</span>
              </h4>

              <div className="space-y-2 text-xs font-bold">
                <button
                  onClick={() => navigate('/user/tests')}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-brand-50 dark:hover:bg-brand-950/40 text-left flex items-center justify-between text-slate-700 dark:text-slate-300 hover:text-brand-600 transition-colors"
                >
                  <span>UP Police Constable (CSBC)</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  onClick={() => navigate('/user/tests')}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-brand-50 dark:hover:bg-brand-950/40 text-left flex items-center justify-between text-slate-700 dark:text-slate-300 hover:text-brand-600 transition-colors"
                >
                  <span>SSC CGL Tier-1 & Tier-2</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  onClick={() => navigate('/user/tests')}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-brand-50 dark:hover:bg-brand-950/40 text-left flex items-center justify-between text-slate-700 dark:text-slate-300 hover:text-brand-600 transition-colors"
                >
                  <span>Railway RRB NTPC Non-Tech</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <button
                  onClick={() => navigate('/user/tests')}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-brand-50 dark:hover:bg-brand-950/40 text-left flex items-center justify-between text-slate-700 dark:text-slate-300 hover:text-brand-600 transition-colors"
                >
                  <span>Banking SBI & IBPS Clerk</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </div>
            </div>

          </aside>

        </div>

      </div>

      {/* ── 4. COMPLETE DARK ENTERPRISE FOOTER ── */}
      <PublicFooter />

    </div>
  );
};
