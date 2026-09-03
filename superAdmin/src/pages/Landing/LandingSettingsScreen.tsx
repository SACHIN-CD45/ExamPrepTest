import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Palette, 
  Sparkles, 
  Save, 
  RefreshCw, 
  Type, 
  Layout, 
  Eye, 
  Check, 
  Globe, 
  Sliders, 
  Layers, 
  ExternalLink,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Users
} from 'lucide-react';
import { landingSettingsApi, getStudentPortalUrl } from '../../lib/api';
import { Button, Card, Badge, Input } from '../../components/ui';

const PRESET_PRIMARY_COLORS = [
  { name: 'Examlyn Indigo', hex: '#4f46e5' },
  { name: 'Royal Purple', hex: '#7c3aed' },
  { name: 'Electric Violet', hex: '#6366f1' },
  { name: 'Ocean Cyan', hex: '#0284c7' },
  { name: 'Emerald Trust', hex: '#059669' },
  { name: 'Ruby Red', hex: '#dc2626' },
];

const PRESET_ACCENT_COLORS = [
  { name: 'Lavender Mist', hex: '#8b5cf6' },
  { name: 'Light Purple', hex: '#a855f7' },
  { name: 'Soft Orchid', hex: '#c084fc' },
  { name: 'Sky Indigo', hex: '#818cf8' },
  { name: 'Rose Pink', hex: '#f43f5e' },
];

const FONT_OPTIONS = [
  { id: 'Inter', name: 'Inter (Modern & Neutral - Testbook Standard)' },
  { id: 'Outfit', name: 'Outfit (Friendly, Clean & Modern EdTech)' },
  { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans (High-End SaaS Authority)' },
  { id: 'Roboto', name: 'Roboto (Google Classical Standard)' },
  { id: 'Poppins', name: 'Poppins (Geometric & Impactful)' },
  { id: 'Lexend', name: 'Lexend (Maximum Readability for Aspirants)' },
];

export const LandingSettingsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const studentPortalUrl = getStudentPortalUrl();

  const { data: settings, isLoading, isError } = useQuery({
    queryKey: ['admin-landing-settings'],
    queryFn: () => landingSettingsApi.get(),
  });

  const [form, setForm] = useState({
    primaryColor: '#4f46e5',
    accentColor: '#8b5cf6',
    fontFamily: 'Inter',
    heroCardGradient: 'purple-white',
    heroBadgeText: '100% Authentic Exam-Hall Simulation & OMR Kits',
    heroTitle: 'Practice Like the Real Exam: CBT Mocks & OMR Practice',
    heroSubtitle: 'Official exam-pattern practice for Banking, State Police, SSC, Railways, Teaching, and Board Exams (Class 10th & 12th) with time-bound Computer-Based Test (CBT) halls, real-time All-India rank percentiles, and 1-click printable OMR kits.',
    heroCtaPrimaryText: 'Start Free Mock Test Now',
    heroCtaPrimaryLink: '/user/home',
    heroCtaSecondaryText: 'Printable OMR Portal',
    heroCtaSecondaryLink: '/user/omr-portal',
    heroTags: [
      'Bihar Police Constable',
      'SSC CGL & GD',
      'Railway RRB NTPC',
      'Class 10th & 12th',
      'BPSC Civil Services',
      'SBI Clerk'
    ],
    statStreamsCount: '25+',
    statMocksCount: '260+',
    statPassStartingPrice: '₹49',
    statPatternAccuracy: '100%',
    announcementActive: false,
    announcementText: '⚡ Sunday All-India Mega CBT Live Mock Test is now LIVE! Free entry for all aspirants.',
    announcementLink: '/user/live-tests',
  });

  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setForm({
        primaryColor: settings.primaryColor || '#4f46e5',
        accentColor: settings.accentColor || '#8b5cf6',
        fontFamily: settings.fontFamily || 'Inter',
        heroCardGradient: settings.heroCardGradient || 'purple-white',
        heroBadgeText: settings.heroBadgeText || '100% Authentic Exam-Hall Simulation & OMR Kits',
        heroTitle: settings.heroTitle || 'Practice Like the Real Exam: CBT Mocks & OMR Practice',
        heroSubtitle: settings.heroSubtitle || 'Official exam-pattern practice for Banking, State Police, SSC, Railways, Teaching, and Board Exams (Class 10th & 12th) with time-bound Computer-Based Test (CBT) halls, real-time All-India rank percentiles, and 1-click printable OMR kits.',
        heroCtaPrimaryText: settings.heroCtaPrimaryText || 'Start Free Mock Test Now',
        heroCtaPrimaryLink: settings.heroCtaPrimaryLink || '/user/home',
        heroCtaSecondaryText: settings.heroCtaSecondaryText || 'Printable OMR Portal',
        heroCtaSecondaryLink: settings.heroCtaSecondaryLink || '/user/omr-portal',
        heroTags: settings.heroTags && settings.heroTags.length > 0 ? settings.heroTags : [
          'Bihar Police Constable',
          'SSC CGL & GD',
          'Railway RRB NTPC',
          'Class 10th & 12th',
          'BPSC Civil Services',
          'SBI Clerk'
        ],
        statStreamsCount: settings.statStreamsCount || '25+',
        statMocksCount: settings.statMocksCount || '260+',
        statPassStartingPrice: settings.statPassStartingPrice || '₹49',
        statPatternAccuracy: settings.statPatternAccuracy || '100%',
        announcementActive: Boolean(settings.announcementActive),
        announcementText: settings.announcementText || '⚡ Sunday All-India Mega CBT Live Mock Test is now LIVE! Free entry for all aspirants.',
        announcementLink: settings.announcementLink || '/user/live-tests',
      });
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => landingSettingsApi.update(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-landing-settings'] });
      setSaveSuccessMsg('✅ Landing Page Studio configuration saved and published live to production!');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(form);
  };

  const handleTagsChange = (val: string) => {
    const arr = val.split(',').map(s => s.trim()).filter(Boolean);
    setForm(prev => ({ ...prev, heroTags: arr }));
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-400 font-semibold">
          <RefreshCw className="h-5 w-5 animate-spin text-brand-500" />
          <span>Loading Landing Page Studio configuration...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      
      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Palette className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-black text-white tracking-tight">Landing Page Studio & CMS</h1>
            <Badge variant="success" className="text-[10px] uppercase font-bold tracking-wider">
              Production Live
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Centrally control theme colors, typography, Hero section headlines, trust badges, and metrics from SuperAdmin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={studentPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-700"
          >
            <span>Preview Live Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-brand-600/20"
          >
            {updateMutation.isPending ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{updateMutation.isPending ? 'Publishing...' : 'Save & Publish Live'}</span>
          </Button>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* ── TWO-COLUMN WORKBENCH: CONTROLS (LEFT) + REAL-TIME PREVIEW (RIGHT) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ── LEFT COLUMN: EDIT CONTROLS (7 COLS) ── */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* SECTION 1: THEME & COLOR PALETTE */}
          <Card className="p-6 bg-slate-900 border-slate-800 space-y-6 rounded-2xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Sliders className="h-4 w-4 text-brand-400" />
              <h2 className="text-sm font-extrabold text-white">Visual Branding, Colors & Typography</h2>
            </div>

            {/* Primary Brand Color */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                <span>Primary Brand Color</span>
                <span className="font-mono text-[11px] text-slate-400">{form.primaryColor}</span>
              </label>
              
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_PRIMARY_COLORS.map(c => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, primaryColor: c.hex }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                      form.primaryColor.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-white text-white shadow-md'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.hex }} />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => setForm(prev => ({ ...prev, primaryColor: e.target.value }))}
                  className="h-8 w-10 rounded-lg cursor-pointer bg-transparent border-0"
                />
                <Input
                  type="text"
                  value={form.primaryColor}
                  onChange={(e) => setForm(prev => ({ ...prev, primaryColor: e.target.value }))}
                  placeholder="#4f46e5"
                  className="font-mono text-xs max-w-[140px]"
                />
              </div>
            </div>

            {/* Accent Purple Tint */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                <span>Hero Accent Glow & Purple Tint</span>
                <span className="font-mono text-[11px] text-purple-400">{form.accentColor}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {PRESET_ACCENT_COLORS.map(c => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, accentColor: c.hex }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                      form.accentColor.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-purple-400 text-white shadow-md'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.hex }} />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm(prev => ({ ...prev, accentColor: e.target.value }))}
                  className="h-8 w-10 rounded-lg cursor-pointer bg-transparent border-0"
                />
                <Input
                  type="text"
                  value={form.accentColor}
                  onChange={(e) => setForm(prev => ({ ...prev, accentColor: e.target.value }))}
                  placeholder="#8b5cf6"
                  className="font-mono text-xs max-w-[140px]"
                />
              </div>
            </div>

            {/* Font Family Selector */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-brand-400" />
                <span>Primary Font Family (Typography)</span>
              </label>
              <select
                value={form.fontFamily}
                onChange={(e) => setForm(prev => ({ ...prev, fontFamily: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-white focus:outline-hidden focus:border-brand-500"
              >
                {FONT_OPTIONS.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Hero Card Gradient Style */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <label className="text-xs font-bold text-slate-300">
                Hero Card Ambient Blend Style
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'purple-white', label: 'Light Purple & Crisp White', desc: 'Soft purple mist with white clarity' },
                  { id: 'indigo-white', label: 'Indigo & White Classic', desc: 'Deep indigo gradient' },
                  { id: 'slate-white', label: 'Clean Slate & Pure White', desc: 'Neutral corporate monochrome' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, heroCardGradient: opt.id }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      form.heroCardGradient === opt.id
                        ? 'border-purple-500 bg-purple-950/20 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* SECTION 2: HERO SECTION COPY & HEADLINES */}
          <Card className="p-6 bg-slate-900 border-slate-800 space-y-5 rounded-2xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Layout className="h-4 w-4 text-purple-400" />
              <h2 className="text-sm font-extrabold text-white">Hero Section Copy & Value Propositions</h2>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Top Trust Badge Text</label>
              <Input
                type="text"
                value={form.heroBadgeText}
                onChange={(e) => setForm(prev => ({ ...prev, heroBadgeText: e.target.value }))}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Hero Main Title (H1)</label>
              <Input
                type="text"
                value={form.heroTitle}
                onChange={(e) => setForm(prev => ({ ...prev, heroTitle: e.target.value }))}
                className="text-xs font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Hero Subtitle / Description</label>
              <textarea
                rows={3}
                value={form.heroSubtitle}
                onChange={(e) => setForm(prev => ({ ...prev, heroSubtitle: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-hidden focus:border-brand-500"
              />
            </div>

            {/* CTAs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Primary CTA Button Label</label>
                <Input
                  type="text"
                  value={form.heroCtaPrimaryText}
                  onChange={(e) => setForm(prev => ({ ...prev, heroCtaPrimaryText: e.target.value }))}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Primary CTA Target URL</label>
                <Input
                  type="text"
                  value={form.heroCtaPrimaryLink}
                  onChange={(e) => setForm(prev => ({ ...prev, heroCtaPrimaryLink: e.target.value }))}
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Secondary CTA Button Label</label>
                <Input
                  type="text"
                  value={form.heroCtaSecondaryText}
                  onChange={(e) => setForm(prev => ({ ...prev, heroCtaSecondaryText: e.target.value }))}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Secondary CTA Target URL</label>
                <Input
                  type="text"
                  value={form.heroCtaSecondaryLink}
                  onChange={(e) => setForm(prev => ({ ...prev, heroCtaSecondaryLink: e.target.value }))}
                  className="text-xs font-mono"
                />
              </div>
            </div>

            {/* Quick Search Chips */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <label className="text-xs font-bold text-slate-300">
                Trending Exam Search Chips (Comma-separated)
              </label>
              <Input
                type="text"
                value={form.heroTags.join(', ')}
                onChange={(e) => handleTagsChange(e.target.value)}
                placeholder="Bihar Police, SSC GD, Railway NTPC..."
                className="text-xs"
              />
              <p className="text-[10px] text-slate-500">
                Aspirants can click these tags directly below search input on landing page.
              </p>
            </div>
          </Card>

          {/* SECTION 3: METRICS COUNTERS */}
          <Card className="p-6 bg-slate-900 border-slate-800 space-y-4 rounded-2xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Zap className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-extrabold text-white">Metrics Strip Numbers</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400">Official Streams</label>
                <Input
                  type="text"
                  value={form.statStreamsCount}
                  onChange={(e) => setForm(prev => ({ ...prev, statStreamsCount: e.target.value }))}
                  className="text-xs font-black text-center"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400">Full CBT Mocks</label>
                <Input
                  type="text"
                  value={form.statMocksCount}
                  onChange={(e) => setForm(prev => ({ ...prev, statMocksCount: e.target.value }))}
                  className="text-xs font-black text-center text-emerald-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400">Starting Pass</label>
                <Input
                  type="text"
                  value={form.statPassStartingPrice}
                  onChange={(e) => setForm(prev => ({ ...prev, statPassStartingPrice: e.target.value }))}
                  className="text-xs font-black text-center text-amber-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400">Pattern Match</label>
                <Input
                  type="text"
                  value={form.statPatternAccuracy}
                  onChange={(e) => setForm(prev => ({ ...prev, statPatternAccuracy: e.target.value }))}
                  className="text-xs font-black text-center text-indigo-400"
                />
              </div>
            </div>
          </Card>

        </div>

        {/* ── RIGHT COLUMN: LIVE INTERACTIVE PREVIEW (5 COLS) ── */}
        <div className="lg:col-span-5 sticky top-8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-300">
              <Eye className="h-4 w-4 text-brand-400" />
              <span>Live Visual Mini-Preview</span>
            </div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              {form.fontFamily} Font • {form.heroCardGradient}
            </span>
          </div>

          {/* SIMULATED LANDING HERO CARD */}
          <div 
            className="rounded-3xl border border-purple-200/80 p-6 shadow-2xl transition-all space-y-5 relative overflow-hidden"
            style={{
              fontFamily: form.fontFamily,
              background: form.heroCardGradient === 'purple-white'
                ? 'linear-gradient(135deg, #faf5ff 0%, #ffffff 50%, #f5f3ff 100%)'
                : form.heroCardGradient === 'indigo-white'
                ? 'linear-gradient(135deg, #eef2ff 0%, #ffffff 50%, #f8fafc 100%)'
                : '#ffffff',
            }}
          >
            {/* Top Accent Ambient Glow */}
            <div 
              className="absolute -top-12 -right-12 w-44 h-44 rounded-full blur-2xl opacity-20 pointer-events-none"
              style={{ backgroundColor: form.accentColor }}
            />

            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100/80 border border-purple-200 text-purple-900 text-[11px] font-bold">
              <span className="h-2 w-2 rounded-full bg-purple-600 animate-pulse" />
              <span className="truncate max-w-[280px]">{form.heroBadgeText}</span>
            </div>

            {/* Title */}
            <h3 className="text-xl font-black text-slate-900 leading-tight">
              {form.heroTitle}
            </h3>

            {/* Subtitle */}
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              {form.heroSubtitle}
            </p>

            {/* Search Input Mockup */}
            <div className="p-1 rounded-2xl bg-white border border-purple-200 shadow-sm flex items-center justify-between">
              <span className="text-xs text-slate-400 pl-3">Search 25+ official tests...</span>
              <button 
                className="px-4 py-1.5 rounded-xl text-white text-xs font-bold cursor-default"
                style={{ backgroundColor: form.primaryColor }}
              >
                Search
              </button>
            </div>

            {/* Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {form.heroTags.slice(0, 4).map((t, idx) => (
                <span 
                  key={idx} 
                  className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-100"
                >
                  {t}
                </span>
              ))}
            </div>

            {/* Feature USPs */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-purple-100 text-[11px] font-bold text-slate-700">
              <div className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-600" /> Official CBT Interface
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-purple-600" /> Printable OMR Kits
              </div>
            </div>

            {/* CTAs */}
            <div className="flex items-center gap-2 pt-2">
              <button
                className="flex-1 py-2.5 rounded-xl text-white text-xs font-black shadow-md cursor-default text-center"
                style={{ backgroundColor: form.primaryColor }}
              >
                {form.heroCtaPrimaryText} ➔
              </button>
              <button
                className="px-4 py-2.5 rounded-xl bg-purple-100/70 border border-purple-200 text-purple-800 text-xs font-bold cursor-default text-center"
              >
                {form.heroCtaSecondaryText}
              </button>
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400 space-y-2">
            <div className="font-bold text-slate-200 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Real-Time High-Speed Sync</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              When you click <strong>Save & Publish Live</strong>, these settings are instantly saved in MongoDB Atlas and cached for high-performance worldwide delivery via Cloudflare.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
};
