import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Radio,
  Clock,
  Users,
  CheckCircle2,
  ArrowRight,
  PlayCircle,
  ShieldCheck,
  Layers,
  FileText
} from 'lucide-react';
import { bannersApi, testsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface BannerItem {
  _id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaText: string;
  targetUrl: string;
  testId?: any;
  bgGradient: string;
  candidateCount: number;
  countdownEndAt?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export const BannersScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerItem | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('LIVE ARENA');
  const [ctaText, setCtaText] = useState('Join Live Test Now');
  const [targetUrl, setTargetUrl] = useState('/user/live-tests');
  const [testId, setTestId] = useState('');
  const [bgGradient, setBgGradient] = useState('from-[#12132e] via-[#1a1b49] to-[#0d0e24]');
  const [candidateCount, setCandidateCount] = useState(0);
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  // Queries
  const { data: bannersData, isLoading } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => bannersApi.getAll(),
  });

  const { data: testsData } = useQuery({
    queryKey: ['admin-tests-for-banners'],
    queryFn: () => testsApi.getAll(),
  });

  const banners: BannerItem[] = bannersData?.banners || [];
  const tests = testsData?.tests || [];

  const createMutation = useMutation({
    mutationFn: (bData: any) => bannersApi.create(bData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create banner'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, bData }: { id: string; bData: any }) => bannersApi.update(id, bData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update banner'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => bannersApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-banners'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete banner'),
  });

  const resetForm = () => {
    setEditingBanner(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('LIVE ARENA');
    setCtaText('Join Live Test Now');
    setTargetUrl('/user/live-tests');
    setTestId('');
    setBgGradient('from-[#12132e] via-[#1a1b49] to-[#0d0e24]');
    setCandidateCount(0);
    setSortOrder(1);
    setIsActive(true);
  };

  const handleOpenEdit = (b: BannerItem) => {
    setEditingBanner(b);
    setTitle(b.title);
    setSubtitle(b.subtitle || '');
    setBadgeText(b.badgeText || 'LIVE ARENA');
    setCtaText(b.ctaText || 'Join Live Test Now');
    setTargetUrl(b.targetUrl || '/user/live-tests');
    setTestId(b.testId?._id || b.testId || '');
    setBgGradient(b.bgGradient || 'from-[#12132e] via-[#1a1b49] to-[#0d0e24]');
    setCandidateCount(b.candidateCount || 0);
    setSortOrder(b.sortOrder || 1);
    setIsActive(b.isActive);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;

    const payload = {
      title,
      subtitle,
      badgeText,
      ctaText,
      targetUrl,
      testId: testId || null,
      bgGradient,
      candidateCount: Number(candidateCount) || 0,
      sortOrder: Number(sortOrder) || 1,
      isActive
    };

    if (editingBanner) {
      updateMutation.mutate({ id: editingBanner._id, bData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleToggleActive = (b: BannerItem) => {
    updateMutation.mutate({
      id: b._id,
      bData: { isActive: !b.isActive }
    });
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            Home Hero Banners & Live Arena Manager
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Control the live multi-slide hero carousel, promotional cards, and test alerts displayed on student home screen.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create New Hero Banner
        </Button>
      </div>

      {/* ── BANNERS LIST ── */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading banners from MongoDB...</div>
      ) : banners.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-8 h-8 text-indigo-400" />}
          title="No banners published yet"
          description="Create your first home hero banner to display live tests, promotions or exam alerts to students."
          actionLabel="Create Hero Banner"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="space-y-4">
          {banners.map((b) => (
            <Card key={b._id} hoverEffect className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    {b.badgeText}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${b.isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-800 text-slate-400'}`}>
                    {b.isActive ? 'Active on Student Home' : 'Inactive / Hidden'}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">Order: #{b.sortOrder}</span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">{b.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{b.subtitle || 'No subtitle provided'}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono">
                  <span>CTA: <strong className="text-slate-200">{b.ctaText}</strong></span>
                  <span>Link: <strong className="text-indigo-400">{b.targetUrl}</strong></span>
                  {b.candidateCount > 0 && (
                    <span>Aspirants: <strong className="text-amber-400">{b.candidateCount.toLocaleString()}</strong></span>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 self-end md:self-center">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleToggleActive(b)}
                >
                  {b.isActive ? 'Hide' : 'Activate'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(b)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <button
                  onClick={() => deleteMutation.mutate(b._id)}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                  title="Delete Banner"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── CREATE / EDIT BANNER MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBanner ? 'Edit Hero Banner' : 'Create Home Hero Banner'}
        subtitle="This banner will appear at the top of the student home screen in the live rotating carousel."
        maxWidth="xl"
      >
        <div className="space-y-4">
          {/* AI Banner Copy Presets */}
          <div className="p-3 rounded-xl bg-brand-950/40 border border-brand-500/30 space-y-2">
            <span className="text-[11px] font-black uppercase text-amber-400 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" /> 1-Click AI Marketing Banner Presets:
            </span>
            <div className="grid grid-cols-2 gap-2 text-left">
              <button
                type="button"
                onClick={() => {
                  setTitle('🔥 Sunday All India Mega Mock Challenge 2026');
                  setSubtitle('Compete with 50,000+ Aspirants across India • Win 100% Scholarship Pass • Real-time Rank');
                  setBadgeText('MEGA ARENA');
                  setCtaText('Register & Attempt Free');
                  setTargetUrl('/user/live-tests');
                  setCandidateCount(48250);
                }}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
              >
                🏆 Sunday Mega Mock Banner
              </button>

              <button
                type="button"
                onClick={() => {
                  setTitle('⚡ Festive All-Access Pass: 50% OFF (Starting ₹49)');
                  setSubtitle('Unlock 500+ Official CBT Mocks, Bilingual Engine, Mistake Notebook & AI Performance Coach');
                  setBadgeText('SPECIAL OFFER');
                  setCtaText('Get Test Pass (₹49)');
                  setTargetUrl('/user/pass');
                  setCandidateCount(12800);
                }}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
              >
                🎟️ ₹49 Test Pass Promo
              </button>

              <button
                type="button"
                onClick={() => {
                  setTitle('🎯 SSC CGL Tier-1 Mission 160+ Test Series');
                  setSubtitle('Sectional Speed Drills, Previous 10 Years Papers & Detailed Bilingual Explanations');
                  setBadgeText('OFFICIAL PATTERN');
                  setCtaText('Start Practice');
                  setTargetUrl('/user/tests');
                  setCandidateCount(24500);
                }}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
              >
                📚 SSC CGL 160+ Series
              </button>

              <button
                type="button"
                onClick={() => {
                  setTitle('📰 Daily 10-Min Speed Quiz & Current Affairs');
                  setSubtitle('High-yield bilingual news capsule + 10-minute speed drill to maintain your 7-Day Streak');
                  setBadgeText('DAILY HABIT');
                  setCtaText('Solve Today\'s Quiz');
                  setTargetUrl('/user/current-affairs');
                  setCandidateCount(9400);
                }}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
              >
                ⚡ Daily 10-Min Quiz
              </button>
            </div>
          </div>

          <Input
            label="Banner Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. SSC CGL Tier-I All India Mega Mock #01"
            required
          />

          <Textarea
            label="Subtitle / Description"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g. National Ranking Mock Test • 100% Official Exam Pattern • All India Leaderboard"
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Badge Tag Text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              placeholder="e.g. LIVE ARENA, SPECIAL MOCK"
            />

            <Input
              label="Button Text (CTA)"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              placeholder="e.g. Join Live Test Now"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Attach Mock Test (Optional)"
              value={testId}
              onChange={(e) => {
                const selectedTId = e.target.value;
                setTestId(selectedTId);
                if (selectedTId) {
                  setTargetUrl(`/user/tests/${selectedTId}/instructions`);
                  const matched = tests.find((t: any) => t._id === selectedTId);
                  if (matched && !title) {
                    setTitle(matched.title);
                    setSubtitle(matched.description || '');
                  }
                }
              }}
            >
              <option value="">None (Custom Link)</option>
              {tests.map((t: any) => (
                <option key={t._id} value={t._id}>{t.title} ({t.type})</option>
              ))}
            </Select>

            <Input
              label="Target Click URL"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="/user/live-tests"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Aspirants Count (Display)"
              type="number"
              value={candidateCount}
              onChange={(e) => setCandidateCount(Number(e.target.value))}
            />

            <Input
              label="Carousel Sort Order"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
            />

            <Select
              label="Status"
              value={isActive ? 'active' : 'inactive'}
              onChange={(e) => setIsActive(e.target.value === 'active')}
            >
              <option value="active">Active (Visible)</option>
              <option value="inactive">Inactive (Hidden)</option>
            </Select>
          </div>

          {/* Live Preview Box */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Live Preview</span>
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#12132e] via-[#1a1b49] to-[#0d0e24] text-white border border-indigo-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold text-[10px] border border-rose-500/30">
                  {badgeText || 'LIVE NOW'}
                </span>
                <span className="text-xs text-indigo-200 font-medium flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-rose-400" />
                  {candidateCount.toLocaleString()} Aspirants
                </span>
              </div>

              <div>
                <h4 className="text-base font-black text-white">{title || 'Banner Title'}</h4>
                <p className="text-xs text-slate-300 mt-0.5">{subtitle || 'Banner subtitle will appear here'}</p>
              </div>

              <div className="pt-2 flex justify-end">
                <div className="py-2 px-5 rounded-xl bg-white text-slate-950 font-black text-xs flex items-center gap-1.5">
                  <PlayCircle className="h-3.5 w-3.5 text-brand-600 fill-brand-600" />
                  <span>{ctaText || 'Join Now'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editingBanner ? 'Update Banner' : 'Publish Banner'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
