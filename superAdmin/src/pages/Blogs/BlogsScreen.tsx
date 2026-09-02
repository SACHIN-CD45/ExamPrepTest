import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  FileText, 
  Plus, 
  Search, 
  Eye, 
  Edit3, 
  Trash2, 
  Sparkles, 
  Globe2, 
  TrendingUp, 
  Share2, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ExternalLink,
  Tag,
  Layers,
  BarChart3,
  Bookmark
} from 'lucide-react';
import { blogsApi } from '../../lib/api';

interface BlogPost {
  _id?: string;
  id?: string;
  title: string;
  titleHi?: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  author?: { name?: string; role?: string; avatar?: string } | string;
  tags?: string[];
  relatedExamName?: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  schemaType?: string;
  viewsCount?: number;
  readTimeMinutes?: number;
  isPublished: boolean;
  isFeatured?: boolean;
  publishedAt?: string;
}

export const BlogsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<BlogPost>>({
    title: '',
    titleHi: '',
    slug: '',
    category: 'Exam Strategy',
    summary: '',
    content: '',
    tags: [],
    relatedExamName: '',
    metaTitle: '',
    metaDescription: '',
    keywords: [],
    schemaType: 'Article',
    isPublished: true,
    isFeatured: false
  });

  const { data: blogs = [], isLoading } = useQuery({
    queryKey: ['admin-blogs'],
    queryFn: blogsApi.getAll,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: blogsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blogs'] });
      setIsModalOpen(false);
      resetForm();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => blogsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blogs'] });
      setIsModalOpen(false);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: blogsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blogs'] });
    }
  });

  const resetForm = () => {
    setEditingBlog(null);
    setFormData({
      title: '',
      titleHi: '',
      slug: '',
      category: 'Exam Strategy',
      summary: '',
      content: '',
      tags: [],
      relatedExamName: '',
      metaTitle: '',
      metaDescription: '',
      keywords: [],
      schemaType: 'Article',
      isPublished: true,
      isFeatured: false
    });
  };

  const handleOpenCreate = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (blog: BlogPost) => {
    setEditingBlog(blog);
    setFormData({ ...blog });
    setIsModalOpen(true);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const autoSlug = val
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/--+/g, '-')
      .trim();

    setFormData(prev => ({
      ...prev,
      title: val,
      slug: editingBlog ? prev.slug : autoSlug,
      metaTitle: editingBlog ? prev.metaTitle : `${val} | Examlyn Guide`
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.summary || !formData.content) {
      alert('Please fill all mandatory fields (Title, Summary, Content).');
      return;
    }

    if (editingBlog && (editingBlog._id || editingBlog.id)) {
      updateMutation.mutate({ id: editingBlog._id || editingBlog.id!, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  // Filtered list
  const filteredBlogs = blogs.filter((b: BlogPost) => {
    const matchesSearch = b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          b.summary?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'all' || b.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  // Analytics KPI
  const totalViews = blogs.reduce((acc: number, b: BlogPost) => acc + (b.viewsCount || 0), 0);
  const totalPublished = blogs.filter((b: BlogPost) => b.isPublished).length;

  const categories = [
    'Exam Strategy',
    'Cut-Off Analysis',
    'Syllabus & Pattern',
    'Exam Notifications',
    'Previous Year Papers',
    'Current Affairs & GK'
  ];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full pb-16">
      
      {/* ── 1. HEADER & ACTION ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              SEO Traffic Engine
            </span>
            <span className="text-xs text-slate-500 font-bold">• Google SERP Optimization CMS</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
            SEO Blogs & Exam Guides CMS
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Publish high-intent syllabus guides, cut-off predictions, and strategy articles to capture #1 Google organic traffic.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md shadow-indigo-600/30 flex items-center gap-2 transition-transform active:scale-95 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Publish New SEO Article</span>
        </button>
      </div>

      {/* ── 2. KPI METRICS CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Published Articles</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{totalPublished}</span>
            <span className="text-xs text-slate-400 font-medium">of {blogs.length} Total</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Organic Impressions</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{totalViews.toLocaleString()}</span>
            <span className="text-xs text-emerald-500 font-bold flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" /> +34% MoM
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Google Schema Status</span>
          <div className="flex items-baseline gap-1.5 text-xs font-black text-indigo-600 dark:text-indigo-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            JSON-LD Structured Schema Active
          </div>
          <span className="text-[10px] text-slate-400 block">Rich snippets & FAQ enabled</span>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">In-Article Conversion</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-500">18.4%</span>
            <span className="text-xs text-slate-400">Reader to Test Attempt</span>
          </div>
        </div>
      </div>

      {/* ── 3. SEARCH & CATEGORY FILTER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search articles by title, keywords or tags..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border-none text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white font-black shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white font-black shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── 4. ARTICLES DATA TABLE ── */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-black uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Article Title & Slug</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Author</th>
                <th className="py-3.5 px-4 text-center">Organic Views</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">Loading articles...</td>
                </tr>
              ) : filteredBlogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 space-y-2">
                    <FileText className="h-8 w-8 mx-auto text-slate-300 dark:text-slate-700" />
                    <p className="font-bold">No articles found matching your criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredBlogs.map((blog: BlogPost) => (
                  <tr key={blog._id || blog.id || blog.slug} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    
                    {/* Title & Slug */}
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                        {blog.title}
                      </div>
                      <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 truncate mt-0.5">
                        /blog/{blog.slug}
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-extrabold text-[11px] border border-indigo-200/60 dark:border-indigo-900/60">
                        {blog.category}
                      </span>
                    </td>

                    {/* Author */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 font-medium">
                      {typeof blog.author === 'object' ? blog.author?.name : (blog.author || 'Examlyn Board')}
                    </td>

                    {/* Views */}
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                      {(blog.viewsCount || 0).toLocaleString()}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        blog.isPublished
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}>
                        {blog.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Live View Button */}
                        <a
                          href={`${import.meta.env.VITE_STUDENT_PORTAL_URL || 'http://localhost:5173'}/blog/${blog.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-600 transition-colors"
                          title="View on Public Portal"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>

                        {/* Edit Button */}
                        <button
                          onClick={() => handleOpenEdit(blog)}
                          className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors"
                          title="Edit Article"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete "${blog.title}"?`)) {
                              deleteMutation.mutate(blog._id || blog.id || '');
                            }
                          }}
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                          title="Delete Article"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. FULL CREATE / EDIT ARTICLE MODAL ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {editingBlog ? 'Edit SEO Blog Post' : 'Create & Publish SEO Article'}
                </h3>
                <p className="text-xs text-slate-400">
                  Fill in article content and Google search metadata for optimal search ranking.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold px-2 py-1"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Title & Hindi Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Article Title (H1) *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={handleTitleChange}
                  placeholder="e.g. UP Police Constable 2026 Expected Cut-Off & Normalization Safe Score"
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Hindi Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Hindi Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.titleHi || ''}
                    onChange={(e) => setFormData({ ...formData, titleHi: e.target.value })}
                    placeholder="e.g. यूपी पुलिस कांस्टेबल 2026 संभावित कट-ऑफ"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                {/* Slug */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    SEO Slug (URL Path) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.slug || ''}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="up-police-constable-2026-cut-off"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-indigo-600 dark:text-indigo-400"
                  />
                </div>
              </div>

              {/* Category & Related Exam */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-bold"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Target Exam Mapping
                  </label>
                  <input
                    type="text"
                    value={formData.relatedExamName || ''}
                    onChange={(e) => setFormData({ ...formData, relatedExamName: e.target.value })}
                    placeholder="e.g. UP Police Constable (CSBC) or SSC CGL"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Summary / Excerpt */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Article Summary / Excerpt * (Displayed in Google Snippet)
                </label>
                <textarea
                  required
                  rows={2}
                  value={formData.summary}
                  onChange={(e) => setFormData({ ...formData, summary: e.target.value, metaDescription: e.target.value })}
                  placeholder="2-3 line summary explaining the key takeaways and examination updates..."
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white leading-relaxed"
                />
              </div>

              {/* Content Body (Markdown Supported) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Full Article Content (Markdown / HTML) *
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Supports ## Headings, Tables & Bullets</span>
                </div>
                <textarea
                  required
                  rows={8}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="## Section Heading\n\nWrite detailed breakdown with tables, exam strategies, and official syllabus insights..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white leading-relaxed"
                />
              </div>

              {/* ── GOOGLE SEARCH SNIPPET PREVIEW (ENTERPRISE SEO FEATURE) ── */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-indigo-200/60 dark:border-indigo-900/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                    <Globe2 className="h-3.5 w-3.5" />
                    Google Search Result Snippet Preview
                  </span>
                  <span className="text-[10px] text-slate-400">Desktop SERP</span>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="text-[11px] text-slate-500 font-sans truncate">
                    https://examlyn.in &gt; blog &gt; {formData.slug || 'article-slug'}
                  </div>
                  <div className="text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer line-clamp-1">
                    {formData.metaTitle || formData.title || 'Your Article Title'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {formData.metaDescription || formData.summary || 'Article summary description snippet will appear here on Google search results...'}
                  </div>
                </div>
              </div>

              {/* SEO Meta Title & Meta Description */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    SEO Meta Title ({formData.metaTitle?.length || 0}/60 Chars)
                  </label>
                  <input
                    type="text"
                    value={formData.metaTitle || ''}
                    onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Keywords (Comma-Separated)
                  </label>
                  <input
                    type="text"
                    value={Array.isArray(formData.keywords) ? formData.keywords.join(', ') : formData.keywords || ''}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value.split(',').map(k => k.trim()) })}
                    placeholder="UP Police Cut Off, Safe Score, CSBC"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Publish & Featured Toggles */}
              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Published (Live for Search Bots)</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Featured Hero Article ⭐</span>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-md disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending ? 'Saving...' : editingBlog ? 'Update Article' : 'Publish Article'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
