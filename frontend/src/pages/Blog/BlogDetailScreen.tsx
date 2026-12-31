import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Clock, 
  Eye, 
  Share2, 
  ChevronRight, 
  Sparkles, 
  ArrowLeft, 
  CheckCircle2, 
  Flame, 
  Award,
  BookOpen,
  Volume2,
  Copy,
  Check,
  Zap,
  Brain,
  FileText,
  Bookmark,
  GraduationCap
} from 'lucide-react';
import { blogApi } from '../../lib/api';
import { AudioReadAloudPlayer } from '../../components/Audio/AudioReadAloudPlayer';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';

export const BlogDetailScreen: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [selectedLang, setSelectedLang] = useState<'en' | 'hi'>('en');
  const [readingProgress, setReadingProgress] = useState(0);

  const { data: blogResponse, isLoading, error } = useQuery({
    queryKey: ['blog-detail', slug],
    queryFn: () => blogApi.getBySlug(slug || ''),
    enabled: !!slug,
  });

  const rawBlog = blogResponse?.data || blogResponse;
  const blog = rawBlog || null;
  const relatedBlogs = blogResponse?.related || [];

  // Scroll reading progress listener
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const currentProgress = (window.scrollY / totalHeight) * 100;
        setReadingProgress(Math.min(100, Math.max(0, currentProgress)));
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`📌 Check out this high-yield exam guide: ${blog?.title}\n\n${window.location.href}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleShareTelegram = () => {
    const text = encodeURIComponent(`📌 ${blog?.title}`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${text}`, '_blank');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
        <PublicHeader />
        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-5 animate-pulse">
          <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-10 w-4/5 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-64 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
        <PublicHeader />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Article Not Found</h2>
          <p className="text-xs text-slate-400">The requested exam guide may have been updated or relocated.</p>
          <Link
            to="/blog"
            className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold shadow-md"
          >
            Explore All Exam Articles
          </Link>
        </div>
        <PublicFooter />
      </div>
    );
  }

  const displayTitle = selectedLang === 'hi' && blog.titleHi ? blog.titleHi : blog.title;
  const displaySummary = selectedLang === 'hi' && blog.summaryHi ? blog.summaryHi : blog.summary;
  const displayContent = selectedLang === 'hi' && blog.contentHi ? blog.contentHi : blog.content;

  // Extract table of contents headings
  const headings = displayContent
    .split('\n')
    .filter((line: string) => line.startsWith('## ') || line.startsWith('### '))
    .map((line: string) => line.replace(/^###?\s+/, '').trim());

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased selection:bg-brand-500 selection:text-white">
      <SeoHead
        title={`${blog.metaTitle || blog.title} | Examlyn`}
        description={blog.metaDescription || blog.summary || displaySummary}
        keywords={blog.keywords ? blog.keywords.join(', ') : `${blog.category}, Examlyn exam guide, syllabus, cut off`}
        canonicalUrl={`https://www.examlyn.in/blog/${blog.slug}`}
        ogType="article"
        ogImage={blog.featuredImage?.startsWith('http') ? blog.featuredImage : `https://www.examlyn.in${blog.featuredImage || '/images/blog-railways-ssc.jpg'}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Exam Guides & Insights', url: '/blog' },
          { name: blog.title, url: `/blog/${blog.slug}` }
        ]}
        articleMeta={{
          publishedTime: blog.publishedAt || blog.createdAt,
          modifiedTime: blog.updatedAt || blog.publishedAt || blog.createdAt,
          authorName: typeof blog.author === 'object' ? blog.author?.name : (blog.author || 'Examlyn Editorial Board'),
          section: blog.category,
          tags: blog.tags
        }}
      />
      
      {/* ── 1. STICKY TOP NAVBAR WITH READING PROGRESS BAR ── */}
      <div className="sticky top-0 z-50">
        <PublicHeader />
        {/* Subtle Reading Progress Line */}
        <div className="h-1 bg-slate-100 dark:bg-slate-800 w-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-brand-600 via-brand-600 to-amber-500 transition-all duration-150"
            style={{ width: `${readingProgress}%` }}
          />
        </div>
      </div>

      {/* ── 2. BREADCRUMB STRIP ── */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 py-3 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5 truncate">
            <Link to="/" className="hover:text-brand-600 transition-colors">Home</Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <Link to="/blog" className="hover:text-brand-600 transition-colors">Exam Guides</Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="text-brand-600 dark:text-brand-400 font-bold truncate max-w-xs sm:max-w-md">
              {blog.category}
            </span>
          </div>

          <Link to="/blog" className="text-slate-500 hover:text-brand-600 font-bold hidden sm:inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Back to All Guides
          </Link>
        </div>
      </div>

      {/* ── 3. MAIN ARTICLE LAYOUT (8 COLS CORE + 4 COLS SIDEBAR) ── */}
      <main className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ── LEFT ARTICLE BODY (8 COLS) ── */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-10 shadow-xs space-y-8">
            
            {/* Header Meta */}
            <header className="space-y-4">
              
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-200 dark:border-brand-900">
                    {blog.category}
                  </span>
                  {blog.relatedExamName && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20">
                      🎯 {blog.relatedExamName}
                    </span>
                  )}
                </div>

                {/* Bilingual Switcher if available */}
                {blog.titleHi && (
                  <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-bold border border-slate-200 dark:border-slate-700">
                    <button
                      onClick={() => setSelectedLang('en')}
                      className={`px-3 py-1 rounded-lg transition-all ${
                        selectedLang === 'en' ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-white shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      English
                    </button>
                    <button
                      onClick={() => setSelectedLang('hi')}
                      className={`px-3 py-1 rounded-lg transition-all ${
                        selectedLang === 'hi' ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-white shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      हिंदी
                    </button>
                  </div>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                {displayTitle}
              </h1>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {displaySummary}
              </p>

              {/* Author & Published Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 pb-3 border-y border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-brand-600 to-brand-700 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                    {(blog.author?.name || 'E')[0]}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{typeof blog.author === 'object' ? blog.author?.name : (blog.author || 'Examlyn Board')}</span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">Verified</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Published: {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{blog.readTimeMinutes || 5} Min Read</span>
                  </span>
                  <span className="flex items-center gap-1 font-mono font-medium">
                    <Eye className="h-3.5 w-3.5 text-slate-400" />
                    <span>{(blog.viewsCount || 0).toLocaleString()} Views</span>
                  </span>
                </div>
              </div>

              {/* 🎙️ Bilingual Audio Read-Aloud Player */}
              <div className="pt-2">
                <AudioReadAloudPlayer
                  title={displayTitle}
                  textToRead={`${displayTitle}. ${displaySummary}. ${displayContent.replace(/[#*|`-]/g, ' ')}`}
                />
              </div>

            </header>

            {/* ⚡ High-Converting In-Article CTA */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-slate-900 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                  ⚡ 100% Real Exam Simulation
                </span>
                <h3 className="text-base sm:text-lg font-bold">
                  Attempt Official Mock Tests for {blog.relatedExamName || 'All Govt Exams'}
                </h3>
                <p className="text-xs text-brand-100/90 max-w-md">
                  Experience server-authoritative CBT engine with negative marking, national percentile, and 1-Click Printable OMR Sheet.
                </p>
              </div>

              <button
                onClick={() => navigate('/user/tests')}
                className="px-5 py-3 rounded-2xl bg-white hover:bg-brand-50 text-brand-900 font-bold text-xs shadow-lg transition-transform active:scale-95 shrink-0 self-start sm:self-auto cursor-pointer"
              >
                Start Free Mock Test ➔
              </button>
            </div>

            {/* 📖 Semantic Article Body */}
            <article className="prose prose-slate dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-sm leading-relaxed space-y-6">
              {displayContent.split('\n\n').map((block: string, idx: number) => {
                // Heading 2
                if (block.startsWith('## ')) {
                  return (
                    <h2 key={idx} className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white pt-4 pb-1 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-brand-600" />
                      {block.replace('## ', '')}
                    </h2>
                  );
                }
                // Heading 3
                if (block.startsWith('### ')) {
                  return (
                    <h3 key={idx} className="text-base font-bold text-slate-900 dark:text-white pt-2">
                      {block.replace('### ', '')}
                    </h3>
                  );
                }
                // Table rendering (safe inline bold JSX)
                const renderBold = (txt: string) =>
                  txt.split(/(\*\*[^*]+\*\*)/g).map((part, pIdx) =>
                    part.startsWith('**') && part.endsWith('**')
                      ? <strong key={pIdx} className="font-semibold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>
                      : part.replace(/^\*([^*]+)\*$/, '$1')
                  );
                if (block.includes('|')) {
                  const rows = block.trim().split('\n').map(r => r.split('|').filter(c => c.trim() !== ''));
                  if (rows.length >= 2) {
                    const headerRow = rows[0];
                    const dataRows = rows.slice(2);
                    return (
                      <div key={idx} className="overflow-x-auto my-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 dark:bg-slate-850 text-slate-900 dark:text-white font-bold">
                            <tr>
                              {headerRow.map((col, cIdx) => (
                                <th key={cIdx} className="py-2.5 px-3 border-b border-slate-200 dark:border-slate-800 font-extrabold">{renderBold(col.trim())}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {dataRows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="py-2 px-3 text-slate-700 dark:text-slate-300">{renderBold(cell.trim())}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                }
                // Bullet List
                if (block.startsWith('- ') || block.startsWith('1. ')) {
                  const items = block.split('\n');
                  return (
                    <ul key={idx} className="space-y-1.5 list-disc list-inside pl-2 text-slate-700 dark:text-slate-300">
                      {items.map((item, iIdx) => (
                        <li key={iIdx} className="text-xs sm:text-sm leading-relaxed">
                          {renderBold(item.replace(/^[-*]\s+|\d+\.\s+/, ''))}
                        </li>
                      ))}
                    </ul>
                  );
                }
                // Regular Paragraph
                return (
                  <p key={idx} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {renderBold(block)}
                  </p>
                );
              })}
            </article>

            {/* 🔗 Social Share Bar */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Share2 className="h-4 w-4 text-brand-600" />
                <span>Share this guide with fellow aspirants:</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleShareWhatsApp}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 cursor-pointer"
                >
                  WhatsApp
                </button>
                <button
                  onClick={handleShareTelegram}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 cursor-pointer"
                >
                  Telegram
                </button>
                <button
                  onClick={handleCopyLink}
                  className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied Link!' : 'Copy Link'}</span>
                </button>
              </div>
            </div>

            {/* 📚 Related Guides Section */}
            {relatedBlogs.length > 0 && (
              <section className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-brand-500" />
                  <span>Recommended Exam Guides & Shift Analysis</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {relatedBlogs.map((rel: any) => (
                    <Link
                      key={rel._id || rel.id || rel.slug}
                      to={`/blog/${rel.slug}`}
                      className="bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs hover:border-brand-500 transition-all block space-y-2 group"
                    >
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300">
                        {rel.category}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-600 line-clamp-2">
                        {rel.title}
                      </h4>
                      <span className="text-[10px] text-brand-600 dark:text-brand-400 font-bold flex items-center gap-1">
                        Read Article <ChevronRight className="h-3 w-3" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

          </div>

          {/* ── RIGHT STICKY SIDEBAR (4 COLS) ── */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
            
            {/* 1. TABLE OF CONTENTS */}
            {headings.length > 0 && (
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Bookmark className="h-4 w-4 text-brand-500" />
                  <span>Table of Contents</span>
                </h4>
                <ul className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {headings.map((h: string, idx: number) => (
                    <li key={idx} className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors flex items-start gap-1.5">
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5">•</span>
                      <span className="line-clamp-1">{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 2. ATTEMPT FULL MOCK TEST PROMPT */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 text-white shadow-xl space-y-4">
              <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
                🎯 Exam Preparedness
              </span>
              <h3 className="text-lg font-bold leading-tight">
                Practice Shift-Wise Mock Tests for {blog.relatedExamName || 'All Govt Exams'}
              </h3>
              <p className="text-xs text-brand-100/85 leading-relaxed">
                Take timed mocks with live All-India leaderboard ranking and AI Weak-Area Radar.
              </p>
              <button
                onClick={() => navigate('/user/tests')}
                className="w-full py-3 rounded-2xl bg-white hover:bg-brand-50 text-brand-900 font-bold text-xs shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Launch CBT Exam Simulation</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* 3. TEST PASS CARD */}
            <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-amber-500 text-white">
                  ⚡ Pass Offer
                </span>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300">From ₹49</span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Examlyn Full Pass Access
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Unlimited access to 260+ mock test series, chapter sectionals, and previous 10 years papers.
              </p>
              <button
                onClick={() => navigate('/user/pass')}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
              >
                Unlock Full Pass
              </button>
            </div>

          </aside>

        </div>
      </main>

      {/* ── 4. COMPLETE DARK ENTERPRISE FOOTER ── */}
      <PublicFooter />

    </div>
  );
};
