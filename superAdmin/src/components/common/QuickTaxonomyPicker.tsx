import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Check, X } from 'lucide-react';
import { categoriesApi, examsApi, subjectsApi, hierarchyApi } from '../../lib/api';

export interface TaxonomySelection {
  categoryId: string;
  examId: string;
  subjectId: string;
  chapterId: string;
  topicId: string;
  topicName?: string;
}

interface QuickTaxonomyPickerProps {
  value: TaxonomySelection;
  onChange: (next: TaxonomySelection) => void;
  showChapterTopic?: boolean;
  compact?: boolean;
  subjectRequired?: boolean;
}

type AddMode = null | 'category' | 'exam' | 'subject' | 'chapter' | 'topic';

export const QuickTaxonomyPicker: React.FC<QuickTaxonomyPickerProps> = ({
  value,
  onChange,
  showChapterTopic = true,
  compact = false,
  subjectRequired = false,
}) => {
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState<AddMode>(null);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const { data: catData } = useQuery({ queryKey: ['admin-categories'], queryFn: () => categoriesApi.getAll() });
  const { data: examData } = useQuery({ queryKey: ['admin-exams'], queryFn: () => examsApi.getAll() });
  const { data: subData } = useQuery({ queryKey: ['admin-subjects'], queryFn: () => subjectsApi.getAll() });
  const { data: chData } = useQuery({
    queryKey: ['admin-chapters', value.subjectId],
    queryFn: () => hierarchyApi.getChapters(value.subjectId),
    enabled: showChapterTopic && Boolean(value.subjectId),
  });
  const { data: topData } = useQuery({
    queryKey: ['admin-topics', value.chapterId, value.subjectId],
    queryFn: () => hierarchyApi.getTopics(value.chapterId || undefined, value.subjectId || undefined),
    enabled: showChapterTopic && Boolean(value.chapterId),
  });

  const categories: any[] = catData?.categories || [];
  const allExams: any[] = examData?.exams || [];
  const subjects: any[] = subData?.subjects || [];
  const chapters: any[] = chData?.chapters || [];
  const topics: any[] = topData?.topics || [];

  const filteredExams = value.categoryId
    ? allExams.filter((ex) => {
        const ids = (ex.categoryIds || []).map((c: any) => String(c._id || c));
        return ids.length === 0 || ids.includes(String(value.categoryId));
      })
    : allExams;

  const openAdd = (mode: AddMode) => {
    setErrMsg(null);
    setNewName('');
    setAdding(adding === mode ? null : mode);
  };

  const handleQuickCreate = async () => {
    const clean = newName.trim();
    if (!clean) return;
    setSaving(true);
    setErrMsg(null);
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `item-${Date.now()}`;
    try {
      if (adding === 'category') {
        const res = await categoriesApi.create({ name: clean, slug, type: 'exam', isActive: true });
        await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
        const created = res?.category || res?.data || res;
        if (created?._id) onChange({ ...value, categoryId: created._id, examId: '' });
      } else if (adding === 'exam') {
        const res = await examsApi.create({
          name: clean,
          slug,
          categoryIds: value.categoryId ? [value.categoryId] : [],
          conductingBody: clean.split(' ')[0] || 'Board',
        });
        await queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
        const created = res?.exam || res?.data || res;
        if (created?._id) onChange({ ...value, examId: created._id });
      } else if (adding === 'subject') {
        const res = await subjectsApi.create({ name: clean, slug, isActive: true });
        await queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
        const created = res?.subject || res?.data || res;
        if (created?._id) onChange({ ...value, subjectId: created._id, chapterId: '', topicId: '', topicName: '' });
      } else if (adding === 'chapter') {
        if (!value.subjectId) throw new Error('Select a Subject first.');
        const res = await hierarchyApi.createChapter({
          subjectId: value.subjectId,
          examIds: value.examId ? [value.examId] : [],
          name: clean,
          slug,
        });
        await queryClient.invalidateQueries({ queryKey: ['admin-chapters', value.subjectId] });
        const created = res?.chapter || res?.data || res;
        if (created?._id) onChange({ ...value, chapterId: created._id, topicId: '', topicName: '' });
      } else if (adding === 'topic') {
        if (!value.chapterId || !value.subjectId) throw new Error('Select a Subject & Chapter first.');
        const res = await hierarchyApi.createTopic({
          subjectId: value.subjectId,
          chapterId: value.chapterId,
          name: clean,
          slug,
        });
        await queryClient.invalidateQueries({ queryKey: ['admin-topics', value.chapterId, value.subjectId] });
        const created = res?.topic || res?.data || res;
        if (created?._id) onChange({ ...value, topicId: created._id, topicName: created.name || clean });
      }
      setAdding(null);
      setNewName('');
    } catch (e: any) {
      setErrMsg(e?.response?.data?.error || e?.message || 'Could not add item.');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    label: string,
    mode: Exclude<AddMode, null>,
    selectedVal: string,
    onSelect: (val: string) => void,
    options: Array<{ id: string; name: string }>,
    placeholder: string,
    disabled = false,
    required = false
  ) => (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        <button
          type="button"
          disabled={disabled}
          onClick={() => openAdd(mode)}
          className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-700 dark:text-brand-400 hover:underline disabled:opacity-40 cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Add New
        </button>
      </div>
      <select
        value={selectedVal}
        disabled={disabled}
        required={required}
        onChange={(e) => onSelect(e.target.value)}
        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.name}</option>
        ))}
      </select>
      {adding === mode && (
        <div className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={`New ${label} name...`}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleQuickCreate();
              }
            }}
            className="flex-1 bg-white dark:bg-slate-950 border border-brand-500 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none"
          />
          <button
            type="button"
            disabled={saving || !newName.trim()}
            onClick={() => void handleQuickCreate()}
            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
            title="Save"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAdding(null)}
            className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
            title="Cancel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className={`space-y-2 ${compact ? '' : 'p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800'}`}>
      {!compact && (
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Target Hierarchy (Missing item? Click "+ Add New" right here!)
          </p>
        </div>
      )}

      {errMsg && (
        <div className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 px-2.5 py-1.5 rounded-lg">
          {errMsg}
        </div>
      )}

      <div className={`grid grid-cols-1 ${showChapterTopic ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-3'} gap-3`}>
        {renderField(
          'Category / Board',
          'category',
          value.categoryId,
          (categoryId) => onChange({ ...value, categoryId, examId: '' }),
          categories.map((c) => ({ id: c._id, name: c.name })),
          'Select Category / Board'
        )}
        {renderField(
          'Exam / Class',
          'exam',
          value.examId,
          (examId) => onChange({ ...value, examId }),
          filteredExams.map((e) => ({ id: e._id, name: e.name })),
          'Select Exam / Class'
        )}
        {renderField(
          'Subject',
          'subject',
          value.subjectId,
          (subjectId) => onChange({ ...value, subjectId, chapterId: '', topicId: '', topicName: '' }),
          subjects.map((s) => ({ id: s._id, name: s.name })),
          'Select Subject',
          false,
          subjectRequired
        )}
        {showChapterTopic && renderField(
          'Chapter',
          'chapter',
          value.chapterId,
          (chapterId) => onChange({ ...value, chapterId, topicId: '', topicName: '' }),
          chapters.map((ch) => ({ id: ch._id, name: ch.name })),
          value.subjectId ? 'Select Chapter' : 'Pick Subject first',
          !value.subjectId
        )}
        {showChapterTopic && renderField(
          'Topic',
          'topic',
          value.topicId,
          (topicId) => {
            const found = topics.find((t) => String(t._id) === String(topicId));
            onChange({ ...value, topicId, topicName: found?.name || '' });
          },
          topics.map((t) => ({ id: t._id, name: t.name })),
          value.chapterId ? 'Select Topic' : 'Pick Chapter first',
          !value.chapterId
        )}
      </div>
    </div>
  );
};
