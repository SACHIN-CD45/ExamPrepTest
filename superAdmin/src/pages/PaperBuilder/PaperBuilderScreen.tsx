import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit3,
  BookOpen
} from 'lucide-react';
import { testsApi, questionsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Card, Badge, Modal, EmptyState } from '../../components/ui';

interface EditableQuestion {
  id: string;
  questionId?: string;
  questionText: string;
  questionTextHi?: string;
  options: Array<{ id: string; text: string; textHi?: string }>;
  correctAnswer: string;
  explanation?: string;
  explanationHi?: string;
  subjectName?: string;
  difficulty?: string;
}

interface EditableSection {
  id: string;
  name: string;
  subjectId?: string | null;
  positiveMarks: number;
  negativeMarks: number;
  questions: EditableQuestion[];
}

export const PaperBuilderScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedTestId, setSelectedTestId] = useState('');
  const [paperTitle, setPaperTitle] = useState('');
  const [duration, setDuration] = useState(60);
  const [sections, setSections] = useState<EditableSection[]>([]);
  const [activeSecIdx, setActiveSecIdx] = useState(0);
  const [newSectionName, setNewSectionName] = useState('');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Edit question modal
  const [editing, setEditing] = useState<{ secIdx: number; qIdx: number; q: EditableQuestion } | null>(null);

  // Add from Question Bank modal
  const [bankOpen, setBankOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState('');

  const { data: testsData } = useQuery({
    queryKey: ['admin-tests'],
    queryFn: () => testsApi.getAll(),
  });
  const tests: any[] = testsData?.tests || [];

  const { isLoading: loadingStructure } = useQuery({
    queryKey: ['admin-test-structure', selectedTestId],
    queryFn: async () => {
      const res = await testsApi.getStructure(selectedTestId);
      const t = res?.test;
      if (t) {
        setPaperTitle(t.title || '');
        setDuration(t.duration || 60);
        setSections(Array.isArray(t.sections) ? t.sections : []);
        setActiveSecIdx(0);
      }
      return res;
    },
    enabled: Boolean(selectedTestId),
  });

  const { data: bankData } = useQuery({
    queryKey: ['admin-qb-search', bankSearch],
    queryFn: () => questionsApi.getPaginated({ search: bankSearch, limit: 30 }),
    enabled: bankOpen,
  });
  const bankQuestions: any[] = bankData?.questions || [];

  const notify = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const saveMutation = useMutation({
    mutationFn: () => testsApi.updateStructure(selectedTestId, {
      title: paperTitle,
      duration,
      sections
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-test-structure', selectedTestId] });
      notify('success', 'Paper sections & question order saved live to MongoDB!');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Failed to save structure.')
  });

  const addSection = () => {
    const clean = newSectionName.trim();
    if (!clean) return;
    setSections(prev => [
      ...prev,
      {
        id: `sec_${Date.now()}`,
        name: clean,
        positiveMarks: 2,
        negativeMarks: 0.5,
        questions: []
      }
    ]);
    setNewSectionName('');
    setActiveSecIdx(sections.length);
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setSections(copy);
    setActiveSecIdx(target);
  };

  const removeSection = (idx: number) => {
    if (sections.length <= 1) {
      notify('error', 'A paper must keep at least one section.');
      return;
    }
    const copy = sections.filter((_, i) => i !== idx);
    setSections(copy);
    setActiveSecIdx(Math.max(0, activeSecIdx - 1));
  };

  const moveQuestion = (secIdx: number, qIdx: number, dir: -1 | 1) => {
    const sec = sections[secIdx];
    const target = qIdx + dir;
    if (!sec || target < 0 || target >= sec.questions.length) return;
    const copy = [...sections];
    const qs = [...copy[secIdx].questions];
    [qs[qIdx], qs[target]] = [qs[target], qs[qIdx]];
    copy[secIdx] = { ...copy[secIdx], questions: qs };
    setSections(copy);
  };

  const moveQuestionToSection = (fromIdx: number, qIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const copy = [...sections];
    const q = copy[fromIdx].questions[qIdx];
    copy[fromIdx] = { ...copy[fromIdx], questions: copy[fromIdx].questions.filter((_, i) => i !== qIdx) };
    copy[toIdx] = { ...copy[toIdx], questions: [...copy[toIdx].questions, q] };
    setSections(copy);
  };

  const removeQuestion = (secIdx: number, qIdx: number) => {
    const copy = [...sections];
    copy[secIdx] = { ...copy[secIdx], questions: copy[secIdx].questions.filter((_, i) => i !== qIdx) };
    setSections(copy);
  };

  const addQuestionFromBank = (q: any) => {
    if (!sections[activeSecIdx]) return;
    const copy = [...sections];
    copy[activeSecIdx] = {
      ...copy[activeSecIdx],
      questions: [
        ...copy[activeSecIdx].questions,
        {
          id: String(q._id),
          questionId: String(q._id),
          questionText: q.questionText || '',
          questionTextHi: q.questionTextHi || '',
          options: Array.isArray(q.options) ? q.options : [],
          correctAnswer: String(q.correctAnswer || 'A'),
          explanation: q.explanation || '',
          explanationHi: q.explanationHi || '',
          subjectName: copy[activeSecIdx].name,
          difficulty: q.difficulty || 'medium'
        }
      ]
    };
    setSections(copy);
    notify('success', `Added question to "${copy[activeSecIdx].name}". Click Save to persist.`);
  };

  const activeSec = sections[activeSecIdx];
  const totalQuestions = sections.reduce((sum, s) => sum + s.questions.length, 0);
  const totalMarks = sections.reduce((sum, s) => sum + s.questions.length * Number(s.positiveMarks || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Paper Sections &amp; Question Arranger
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Add, rename, reorder sections, move questions between sections, pull from Question Bank, and edit bilingual EN/HI text inline.
          </p>
        </div>

        <Button
          disabled={!selectedTestId || sections.length === 0}
          isLoading={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
          leftIcon={<Save className="w-4 h-4" />}
        >
          Save Paper Structure
        </Button>
      </div>

      {banner && (
        <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
          banner.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-800 dark:text-emerald-200'
            : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 text-rose-700 dark:text-rose-300'
        }`}>
          {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {banner.text}
        </div>
      )}

      {/* Test Picker */}
      <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div className="md:col-span-2">
          <Select
            label="Select Question Paper / Mock Test"
            value={selectedTestId}
            onChange={(e) => setSelectedTestId(e.target.value)}
            options={[
              { value: '', label: '-- Choose a paper to manage sections --' },
              ...tests.map((t: any) => ({ value: t._id, label: `${t.title} (${t.totalQuestions || 0} Qs)` }))
            ]}
          />
        </div>
        <Input label="Paper Title" value={paperTitle} onChange={(e) => setPaperTitle(e.target.value)} disabled={!selectedTestId} />
        <Input label="Duration (min)" type="number" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value) || 60)} disabled={!selectedTestId} />
      </Card>

      {!selectedTestId ? (
        <EmptyState
          icon={<Layers className="w-8 h-8 text-brand-700" />}
          title="Select a test paper above"
          description="Pick any mock test or model paper to organize its sections, marking scheme, and question sequence."
        />
      ) : loadingStructure ? (
        <div className="p-10 text-center text-xs text-slate-500">Loading paper structure from MongoDB...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Sections Manager */}
          <Card className="lg:col-span-4 p-4 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 dark:text-white">Sections ({sections.length})</h2>
              <Badge variant="primary">{totalQuestions} Qs · {totalMarks.toFixed(1)} M</Badge>
            </div>

            <div className="space-y-2">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  onClick={() => setActiveSecIdx(idx)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all space-y-2 ${
                    activeSecIdx === idx
                      ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={sec.name}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const copy = [...sections];
                        copy[idx] = { ...copy[idx], name: e.target.value };
                        setSections(copy);
                      }}
                      className="flex-1 bg-transparent font-bold text-xs text-slate-900 dark:text-white focus:outline-none border-b border-transparent focus:border-brand-500"
                    />
                    <span className="text-[10px] font-mono text-slate-500">{sec.questions.length} Q</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px]" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <label className="text-slate-500">+</label>
                      <input
                        type="number"
                        step="0.25"
                        value={sec.positiveMarks}
                        onChange={(e) => {
                          const copy = [...sections];
                          copy[idx] = { ...copy[idx], positiveMarks: Number(e.target.value) || 0 };
                          setSections(copy);
                        }}
                        className="w-12 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-mono"
                      />
                      <label className="text-slate-500">-</label>
                      <input
                        type="number"
                        step="0.25"
                        value={sec.negativeMarks}
                        onChange={(e) => {
                          const copy = [...sections];
                          copy[idx] = { ...copy[idx], negativeMarks: Math.max(0, Number(e.target.value) || 0) };
                          setSections(copy);
                        }}
                        className="w-12 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-mono"
                      />
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={() => moveSection(idx, -1)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Move Up"><ArrowUp className="w-3 h-3" /></button>
                      <button type="button" onClick={() => moveSection(idx, 1)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Move Down"><ArrowDown className="w-3 h-3" /></button>
                      <button type="button" onClick={() => removeSection(idx)} className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30" title="Delete Section"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <input
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
                placeholder="New section name (e.g. Reasoning)"
                className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <Button size="sm" onClick={addSection} leftIcon={<Plus className="w-3.5 h-3.5" />}>Add</Button>
            </div>
          </Card>

          {/* Right: Questions inside Active Section */}
          <Card className="lg:col-span-8 p-4 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  {activeSec?.name || 'Section'} ({activeSec?.questions.length || 0} Questions)
                </h2>
                <p className="text-[11px] text-slate-500">Reorder, edit EN/HI text, or move questions to any other section.</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setBankOpen(true)} leftIcon={<BookOpen className="w-3.5 h-3.5" />}>
                Add from Question Bank
              </Button>
            </div>

            {!activeSec || activeSec.questions.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                No questions in this section yet. Click "Add from Question Bank" or move questions from another section.
              </div>
            ) : (
              <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                {activeSec.questions.map((q, qIdx) => (
                  <div key={q.id || qIdx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-slate-500">Q{qIdx + 1}</span>
                          <Badge variant="success">Ans: {q.correctAnswer || '-'}</Badge>
                          {q.questionTextHi ? <Badge variant="primary">EN+HI</Badge> : <Badge variant="secondary">EN</Badge>}
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">{q.questionText}</p>
                        {q.questionTextHi && <p className="text-[11px] text-slate-500 line-clamp-1">{q.questionTextHi}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => moveQuestion(activeSecIdx, qIdx, -1)} className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100" title="Move Up"><ArrowUp className="w-3 h-3" /></button>
                        <button type="button" onClick={() => moveQuestion(activeSecIdx, qIdx, 1)} className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100" title="Move Down"><ArrowDown className="w-3 h-3" /></button>
                        <button type="button" onClick={() => setEditing({ secIdx: activeSecIdx, qIdx, q: JSON.parse(JSON.stringify(q)) })} className="p-1 rounded border border-brand-200 text-brand-700 hover:bg-brand-50" title="Edit EN/HI"><Edit3 className="w-3 h-3" /></button>
                        <button type="button" onClick={() => removeQuestion(activeSecIdx, qIdx)} className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50" title="Remove"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    </div>

                    {sections.length > 1 && (
                      <div className="flex items-center gap-2 text-[10px] pt-1">
                        <span className="text-slate-400">Move to:</span>
                        <select
                          value={activeSecIdx}
                          onChange={(e) => moveQuestionToSection(activeSecIdx, qIdx, Number(e.target.value))}
                          className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold"
                        >
                          {sections.map((s, si) => <option key={s.id} value={si}>{s.name}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Inline Bilingual Question Editor Modal */}
      {editing && (
        <Modal isOpen={true} onClose={() => setEditing(null)} title={`Edit Question #${editing.qIdx + 1} (EN + HI)`} maxWidth="lg">
          <div className="space-y-3">
            <Textarea label="Question (English)" value={editing.q.questionText} onChange={(e) => setEditing({ ...editing, q: { ...editing.q, questionText: e.target.value } })} rows={2} />
            <Textarea label="Question (Hindi / हिन्दी)" value={editing.q.questionTextHi || ''} onChange={(e) => setEditing({ ...editing, q: { ...editing.q, questionTextHi: e.target.value } })} rows={2} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(editing.q.options || []).map((opt, oi) => (
                <div key={oi} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="text-[10px] font-bold text-slate-500">Option {opt.id}</div>
                  <input
                    value={opt.text}
                    placeholder="English option"
                    onChange={(e) => {
                      const opts = [...editing.q.options];
                      opts[oi] = { ...opts[oi], text: e.target.value };
                      setEditing({ ...editing, q: { ...editing.q, options: opts } });
                    }}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    value={opt.textHi || ''}
                    placeholder="हिन्दी विकल्प"
                    onChange={(e) => {
                      const opts = [...editing.q.options];
                      opts[oi] = { ...opts[oi], textHi: e.target.value };
                      setEditing({ ...editing, q: { ...editing.q, options: opts } });
                    }}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              ))}
            </div>
            <Input label="Correct Answer (A / B / C / D)" value={editing.q.correctAnswer} onChange={(e) => setEditing({ ...editing, q: { ...editing.q, correctAnswer: e.target.value.toUpperCase() } })} />
            <Textarea label="Explanation (English)" value={editing.q.explanation || ''} onChange={(e) => setEditing({ ...editing, q: { ...editing.q, explanation: e.target.value } })} rows={2} />
            <Textarea label="Explanation (Hindi)" value={editing.q.explanationHi || ''} onChange={(e) => setEditing({ ...editing, q: { ...editing.q, explanationHi: e.target.value } })} rows={2} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => {
                const copy = [...sections];
                const qs = [...copy[editing.secIdx].questions];
                qs[editing.qIdx] = editing.q;
                copy[editing.secIdx] = { ...copy[editing.secIdx], questions: qs };
                setSections(copy);
                setEditing(null);
              }}>Apply Change</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Question Bank Picker Modal */}
      {bankOpen && (
        <Modal isOpen={true} onClose={() => setBankOpen(false)} title={`Add Question to "${activeSec?.name || 'Section'}"`} maxWidth="lg">
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                placeholder="Search Question Bank..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {bankQuestions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No matching questions found in MongoDB.</div>
              ) : (
                bankQuestions.map((q) => (
                  <div key={q._id} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white line-clamp-2">{q.questionText}</p>
                      <span className="text-[10px] text-slate-500">Ans: {q.correctAnswer} {q.questionTextHi ? '· EN+HI' : '· EN'}</span>
                    </div>
                    <Button size="sm" onClick={() => addQuestionFromBank(q)}>Add</Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
