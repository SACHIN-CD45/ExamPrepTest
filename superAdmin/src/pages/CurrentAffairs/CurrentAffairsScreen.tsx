import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Globe2,
  Plus,
  Trash2,
  Search,
  Calendar,
  Sparkles,
  ExternalLink,
  BookOpen,
  Tag,
  CheckCircle2,
  Award,
  Layers
} from 'lucide-react';
import { currentAffairsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

const CATEGORIES = [
  'National', 'International', 'Economy & Banking', 'Defense & Security',
  'Sports', 'Science & Tech', 'Awards & Appointments', 'State Current Affairs'
];

export const CurrentAffairsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryHi, setSummaryHi] = useState('');
  const [category, setCategory] = useState('National');
  const [keyTakeaways, setKeyTakeaways] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const { data: currentAffairs = [], isLoading } = useQuery({
    queryKey: ['admin-current-affairs', selectedCategory],
    queryFn: () => currentAffairsApi.getAll({ category: selectedCategory }),
  });

  const createMutation = useMutation({
    mutationFn: (caData: any) => currentAffairsApi.create(caData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-current-affairs'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to publish current affair'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => currentAffairsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-current-affairs'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete record'),
  });

  const resetForm = () => {
    setTitle('');
    setTitleHi('');
    setSummary('');
    setSummaryHi('');
    setCategory('National');
    setKeyTakeaways('');
    setPdfUrl('');
    setImageUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;

    createMutation.mutate({
      title,
      titleHi,
      summary,
      summaryHi,
      category,
      keyTakeaways: keyTakeaways.split('\n').filter(Boolean),
      pdfUrl,
      imageUrl
    });
  };

  const filteredItems = currentAffairs.filter((ca: any) => {
    const matchesSearch = ca.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          ca.summary?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const aiGenerateQuizMutation = useMutation({
    mutationFn: (data: any) => currentAffairsApi.aiGenerateQuiz(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-current-affairs'] });
      alert(data.message || 'Daily 10-Minute Quiz Generated & Published Live!');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'AI Quiz generation failed'),
  });

  const handleAiGenerateCapsule = async (presetCategory?: string) => {
    setIsAiLoading(true);
    try {
      const res = await currentAffairsApi.aiGenerateCapsule({
        topic: aiTopic,
        category: presetCategory || category
      });
      if (res.capsule) {
        setTitle(res.capsule.title);
        setTitleHi(res.capsule.titleHi);
        setSummary(res.capsule.summary);
        setSummaryHi(res.capsule.summaryHi);
        setCategory(res.capsule.category || 'National');
        setKeyTakeaways(res.capsule.keyTakeaways.join('\n'));
        setIsAiModalOpen(false);
        setIsModalOpen(true);
      }
    } catch (err: any) {
      alert('AI Generation error: ' + err.message);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-indigo-400" />
            Daily Current Affairs & AI Speed Quiz CMS
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Publish bilingual exam news capsules or generate daily 10-min speed quizzes with 1-click AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsAiModalOpen(true)}
            leftIcon={<Sparkles className="w-4 h-4 text-amber-400" />}
            className="font-bold border-amber-500/30 hover:bg-amber-500/10 text-amber-300"
          >
            ✨ AI 1-Click Generator
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              if (confirm("Generate and publish today's All India 10-Minute Speed Quiz with AI?")) {
                aiGenerateQuizMutation.mutate({
                  title: `Daily 10-Min Speed Drill (${new Date().toLocaleDateString()})`,
                  category: 'Daily Speed Drill'
                });
              }
            }}
            isLoading={aiGenerateQuizMutation.isPending}
            leftIcon={<Award className="w-4 h-4 text-emerald-400" />}
            className="font-bold"
          >
            ⚡ AI Publish Daily Quiz
          </Button>

          <Button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            leftIcon={<Plus className="w-4 h-4" />}
            className="font-bold"
          >
            Manual Capsule
          </Button>
        </div>
      </div>

      {/* ── CATEGORY PILLS & SEARCH ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-900/60 rounded-2xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            All Categories ({currentAffairs.length})
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search capsules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* ── CURRENT AFFAIRS LIST ── */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="No Current Affairs Published"
          description="Publish your first daily news capsule to keep candidates updated every morning."
          actionText="Publish Current Affair"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
          icon={<Globe2 className="w-12 h-12 text-slate-500" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item: any) => (
            <Card key={item._id} className="p-5 border border-slate-800 bg-slate-900/90 flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="brand" size="sm">
                    {item.category}
                  </Badge>
                  <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-indigo-400" />
                    {new Date(item.date || item.createdAt).toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-100 leading-snug">
                  {item.title}
                </h3>

                {item.titleHi && (
                  <p className="text-xs text-indigo-300 font-medium leading-relaxed">
                    {item.titleHi}
                  </p>
                )}

                <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                  {item.summary}
                </p>

                {item.keyTakeaways?.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
                    <p className="text-[10px] uppercase font-bold text-amber-400">Exam Highlights:</p>
                    <ul className="text-[11px] text-slate-300 space-y-0.5 list-disc pl-3">
                      {item.keyTakeaways.slice(0, 2).map((pt: string, idx: number) => (
                        <li key={idx} className="line-clamp-1">{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                {item.pdfUrl ? (
                  <a
                    href={item.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> PDF Attached
                  </a>
                ) : (
                  <span className="text-slate-500">Live on Student App</span>
                )}

                <button
                  onClick={() => deleteMutation.mutate(item._id)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                  title="Delete Capsule"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── CREATE MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Publish Daily Current Affair Capsule"
        subtitle="Provide bilingual title, exam-focused summary and bullet points."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="News Category *"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </Select>

            <Input
              label="PDF E-Book Link (Optional)"
              placeholder="https://..."
              value={pdfUrl}
              onChange={(e) => setPdfUrl(e.target.value)}
            />
          </div>

          <Input
            label="News Headline (English) *"
            placeholder="e.g. RBI Announces New Repo Rate Guidelines for 2026"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Input
            label="Headline in Hindi (Optional)"
            placeholder="e.g. आरबीआई ने 2026 के लिए नए रेपो रेट दिशानिर्देश जारी किए"
            value={titleHi}
            onChange={(e) => setTitleHi(e.target.value)}
          />

          <Textarea
            label="Detailed Summary / Explanation (English) *"
            placeholder="Summarize the event, background, and its significance for government exams..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            required
          />

          <Textarea
            label="Summary in Hindi (Optional)"
            placeholder="हिंदी में संक्षिप्त विवरण..."
            value={summaryHi}
            onChange={(e) => setSummaryHi(e.target.value)}
          />

          <Textarea
            label="Key Exam Takeaways / Bullet Points (1 per line)"
            placeholder="• Governor Name&#10;• Headquarters Location&#10;• Key Metric"
            value={keyTakeaways}
            onChange={(e) => setKeyTakeaways(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Publish Capsule
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── AI 1-CLICK GENERATOR MODAL ── */}
      {isAiModalOpen && (
        <Modal
          isOpen={isAiModalOpen}
          onClose={() => setIsAiModalOpen(false)}
          title="✨ AI Exam News & Capsule Generator"
          description="Select a trending exam-targeted category or type a custom topic to generate bilingual headline & takeaways instantly."
        >
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300">Custom Topic Prompt (Optional):</label>
              <Input
                placeholder="e.g. India-France Defense Deal or National Solar Mission 2026"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase text-slate-400">Or Pick 1-Click High-Yield Preset:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAiGenerateCapsule('National')}
                  disabled={isAiLoading}
                  className="p-3 rounded-xl border border-slate-700 bg-slate-850 hover:border-brand-500 hover:bg-slate-800 text-left text-xs transition-all space-y-1"
                >
                  <p className="font-bold text-white">🏛️ National Schemes</p>
                  <p className="text-[10px] text-slate-400">Clean Energy & Infrastructure 2026</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleAiGenerateCapsule('Economy')}
                  disabled={isAiLoading}
                  className="p-3 rounded-xl border border-slate-700 bg-slate-850 hover:border-brand-500 hover:bg-slate-800 text-left text-xs transition-all space-y-1"
                >
                  <p className="font-bold text-white">📈 Economy & Banking</p>
                  <p className="text-[10px] text-slate-400">RBI Repo Rate & GDP Outlook</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleAiGenerateCapsule('Sports')}
                  disabled={isAiLoading}
                  className="p-3 rounded-xl border border-slate-700 bg-slate-850 hover:border-brand-500 hover:bg-slate-800 text-left text-xs transition-all space-y-1"
                >
                  <p className="font-bold text-white">🏆 Sports & Athletics</p>
                  <p className="text-[10px] text-slate-400">Asian Athletics Gold Medal Record</p>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsAiModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => handleAiGenerateCapsule()}
                isLoading={isAiLoading}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Generate Bilingual Capsule
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
