import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileSpreadsheet,
  FileCode,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Radio,
  Calendar,
  ShieldCheck,
  Send,
  Layers,
  Clock,
  Sparkles,
  Trash2
} from 'lucide-react';
import { examsApi, testsApi, dailyLiveSeriesApi } from '../../lib/api';
import {
  parseModelPaperFile,
  downloadSampleExcelTemplate,
  downloadSampleJsonTemplate,
  openPrintableModelPaper,
  ModelPaperParseResult
} from '../../lib/spreadsheetParser';
import { Button, Input, Select, Card, Badge, Modal } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export const ModelPaperEngineScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [parsed, setParsed] = useState<ModelPaperParseResult | null>(null);
  const [parseError, setParseError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Blueprint Settings
  const [title, setTitle] = useState('');
  const [examId, setExamId] = useState('');
  const [seriesName, setSeriesName] = useState('');
  const [board, setBoard] = useState('');
  const [classLevel, setClassLevel] = useState('');
  const [duration, setDuration] = useState(60);
  const [positiveMarks, setPositiveMarks] = useState(2);
  const [negativeMarks, setNegativeMarks] = useState(0.5);
  const [mode, setMode] = useState<'hybrid' | 'online_cbt' | 'offline_omr'>('hybrid');
  const [paperType, setPaperType] = useState<'model_paper' | 'full_mock' | 'live' | 'pyq' | 'sample_paper'>('model_paper');
  const [targetAudience, setTargetAudience] = useState<'all' | 'students_only' | 'coaching_teachers_only'>('all');
  const [isFree, setIsFree] = useState(false);

  // Publish Action
  const [launchMode, setLaunchMode] = useState<'published' | 'live' | 'daily_live' | 'review' | 'draft'>('published');
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotStartTime, setSlotStartTime] = useState('10:00');
  const [slotDurationHours, setSlotDurationHours] = useState(12);

  // Success state
  const [createdTest, setCreatedTest] = useState<any | null>(null);

  // Bulk schedule modal (for existing tests into Daily Live Series)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [bulkSeriesName, setBulkSeriesName] = useState('Daily Live Test Series');
  const [bulkStartDate, setBulkStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bulkStartTime, setBulkStartTime] = useState('10:00');
  const [bulkWindowHours, setBulkWindowHours] = useState(12);

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });
  const { data: testsData } = useQuery({
    queryKey: ['admin-tests'],
    queryFn: () => testsApi.getAll(),
  });
  const { data: dailySeriesData, refetch: refetchDailySeries } = useQuery({
    queryKey: ['admin-daily-live-series'],
    queryFn: () => dailyLiveSeriesApi.getAll(),
  });

  const exams = examsData?.exams || [];
  const allTests = testsData?.tests || [];
  const scheduledSeries = dailySeriesData?.series || [];

  const handleFile = async (file: File) => {
    setParseError('');
    setCreatedTest(null);
    try {
      const result = await parseModelPaperFile(file);
      if (result.questions.length === 0) {
        setParseError('No questions found in this file. Check the column names using our sample template.');
        return;
      }
      setParsed(result);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.(xlsx|xls|csv|json)$/i, '').replace(/[_-]+/g, ' ').trim());
      }
    } catch (err: any) {
      setParseError(err?.message || 'Failed to parse file. Please upload a valid .xlsx, .xls, .csv, or .json file.');
    }
  };

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!parsed || !examId || !title.trim()) {
        throw new Error('Select an Exam, enter a Paper Title, and upload a question file first.');
      }

      const validSections = parsed.sections
        .map(s => ({
          id: s.id,
          name: s.name,
          positiveMarks,
          negativeMarks,
          questions: s.questions.filter(q => q.isValid)
        }))
        .filter(s => s.questions.length > 0);

      if (validSections.length === 0) {
        throw new Error('No valid questions remain after validation. Please fix flagged rows in your file.');
      }

      const isDaily = launchMode === 'daily_live';
      const isLiveNow = launchMode === 'live' || isDaily;
      let liveStartDate: string | undefined;
      let liveEndDate: string | undefined;

      if (isDaily) {
        const start = new Date(`${slotDate}T${slotStartTime}:00+05:30`);
        const end = new Date(start.getTime() + Math.max(1, slotDurationHours) * 3600000);
        liveStartDate = start.toISOString();
        liveEndDate = end.toISOString();
      } else if (launchMode === 'live') {
        liveStartDate = new Date().toISOString();
        liveEndDate = new Date(Date.now() + Math.max(1, slotDurationHours) * 3600000).toISOString();
      }

      const resolvedStatus = isDaily
        ? (liveStartDate && new Date(liveStartDate).getTime() <= Date.now() ? 'live' : 'scheduled')
        : launchMode;

      return testsApi.createWithQuestions({
        title: title.trim(),
        examId,
        type: isLiveNow ? 'live' : paperType,
        mode,
        board,
        classLevel,
        duration,
        positiveMarks,
        negativeMarks,
        isLive: isLiveNow,
        liveStartDate,
        liveEndDate,
        isDailyLiveSeries: isDaily,
        dailySlotDate: isDaily ? slotDate : '',
        seriesName: seriesName.trim() || (isDaily ? 'Daily Live Test Series' : ''),
        isFree,
        requiresPass: !isFree,
        targetAudience,
        status: resolvedStatus,
        sections: validSections
      });
    },
    onSuccess: (res: any) => {
      setCreatedTest(res?.test || null);
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-daily-live-series'] });
      queryClient.invalidateQueries({ queryKey: ['admin-live-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-review-queue'] });
    },
    onError: (err: any) => {
      setParseError(err?.response?.data?.error || err?.message || 'Failed to publish model paper.');
    }
  });

  const bulkScheduleMutation = useMutation({
    mutationFn: () => dailyLiveSeriesApi.schedule({
      testIds: selectedTestIds,
      seriesName: bulkSeriesName,
      startDate: bulkStartDate,
      startTime: bulkStartTime,
      durationHours: bulkWindowHours
    }),
    onSuccess: () => {
      setScheduleModalOpen(false);
      setSelectedTestIds([]);
      refetchDailySeries();
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
    }
  });

  const selectedExam = exams.find((e: any) => e._id === examId);

  const handlePrintPreview = (includeAnswerKey: boolean) => {
    if (!parsed) return;
    openPrintableModelPaper({
      title: title || 'Model Question Paper',
      examName: selectedExam?.name || 'Competitive Examination',
      paperCode: createdTest?.paperCode,
      duration,
      positiveMarks,
      negativeMarks,
      sections: parsed.sections,
      includeAnswerKey
    });
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-brand-700 dark:text-brand-400" />
            Model Paper &amp; Daily Live Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Upload Excel (<code>.xlsx</code>, <code>.xls</code>, <code>.csv</code>) or <code>.json</code> with questions &amp; answers to build an official printable Model Paper, assign a QR Paper Code, send to Staff Review, or launch a Daily Live Test Series.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={downloadSampleExcelTemplate} leftIcon={<Download className="w-3.5 h-3.5" />}>
            Excel Template
          </Button>
          <Button variant="outline" size="sm" onClick={downloadSampleJsonTemplate} leftIcon={<FileCode className="w-3.5 h-3.5" />}>
            JSON Template
          </Button>
          <Button size="sm" onClick={() => setScheduleModalOpen(true)} leftIcon={<Calendar className="w-3.5 h-3.5" />}>
            Schedule Daily Series
          </Button>
        </div>
      </div>

      {/* Created Paper Banner */}
      {createdTest && (
        <Card className="p-5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="font-black text-emerald-900 dark:text-emerald-200 text-sm">
                Model Paper Created Successfully!
              </span>
              {createdTest.paperCode && (
                <Badge variant="success">QR Code: {createdTest.paperCode}</Badge>
              )}
            </div>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              {createdTest.title} • {createdTest.totalQuestions} Questions • {createdTest.totalMarks} Marks • Status: <strong className="uppercase">{createdTest.status}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="outline" onClick={() => handlePrintPreview(false)} leftIcon={<Printer className="w-3.5 h-3.5" />}>
              Print Paper
            </Button>
            <Button size="sm" onClick={() => handlePrintPreview(true)} leftIcon={<Printer className="w-3.5 h-3.5" />}>
              Print Paper + Answer Key
            </Button>
          </div>
        </Card>
      )}

      {parseError && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        onClick={() => fileRef.current?.click()}
        className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-brand-500'
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
        <UploadCloud className="w-10 h-10 text-brand-700 dark:text-brand-400 mx-auto mb-2" />
        <p className="text-sm font-black text-slate-900 dark:text-white">
          {parsed ? `Loaded: ${parsed.fileName} (${parsed.validCount} valid / ${parsed.questions.length} total)` : 'Drop Excel (.xlsx / .xls / .csv) or JSON file here'}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Client-side fast parsing supports bilingual EN/HI columns, sections, explanations, and answer keys.
        </p>
      </div>

      {/* Blueprint Configuration */}
      <Card className="p-5 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-700" />
            Model Paper Blueprint &amp; Launch Settings
          </h2>
          {user?.role && <Badge variant="secondary">Signed in as {user.role}</Badge>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input label="Paper Title *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. BPSC Model Paper 2026 Set A" />
          <Select
            label="Target Exam *"
            value={examId}
            onChange={(e) => {
              const id = e.target.value;
              setExamId(id);
              const ex = exams.find((x: any) => x._id === id);
              if (ex) {
                if (ex.duration) setDuration(ex.duration);
                if (ex.positiveMarks !== undefined) setPositiveMarks(ex.positiveMarks);
                if (ex.negativeMarks !== undefined) setNegativeMarks(ex.negativeMarks);
              }
            }}
            options={[
              { value: '', label: '-- Select Exam --' },
              ...exams.map((ex: any) => ({ value: ex._id, label: ex.name }))
            ]}
          />
          <Input label="Series Name (Optional)" value={seriesName} onChange={(e) => setSeriesName(e.target.value)} placeholder="e.g. 30-Day Daily Live Series" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <Input label="Duration (min)" type="number" value={String(duration)} onChange={(e) => setDuration(Number(e.target.value) || 60)} />
          <Input label="+ Marks" type="number" step="0.25" value={String(positiveMarks)} onChange={(e) => setPositiveMarks(Number(e.target.value) || 1)} />
          <Input label="- Negative" type="number" step="0.25" value={String(negativeMarks)} onChange={(e) => setNegativeMarks(Math.max(0, Number(e.target.value) || 0))} />
          <Select
            label="Paper Type"
            value={paperType}
            onChange={(e) => setPaperType(e.target.value as any)}
            options={[
              { value: 'model_paper', label: 'Model Paper' },
              { value: 'full_mock', label: 'Full Mock' },
              { value: 'sample_paper', label: 'Board Sample' },
              { value: 'pyq', label: 'PYQ Paper' },
              { value: 'live', label: 'Live Test' }
            ]}
          />
          <Select
            label="Mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as any)}
            options={[
              { value: 'hybrid', label: 'Online + OMR' },
              { value: 'online_cbt', label: 'CBT Only' },
              { value: 'offline_omr', label: 'OMR Print Only' }
            ]}
          />
          <Select
            label="Audience"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value as any)}
            options={[
              { value: 'all', label: 'All Students' },
              { value: 'students_only', label: 'Students Only' },
              { value: 'coaching_teachers_only', label: 'Teachers Only' }
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <Input label="Board (Optional)" value={board} onChange={(e) => setBoard(e.target.value)} placeholder="BSEB / CBSE / UPMSP" />
          <Input label="Class Level (Optional)" value={classLevel} onChange={(e) => setClassLevel(e.target.value)} placeholder="Class 10 / Class 12" />
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
            <input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} className="w-4 h-4 accent-brand-700" />
            <span>Make Free for All Students (No Pass Needed)</span>
          </label>
        </div>

        {/* Launch Mode Selector */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: 'published', label: 'Publish Now', icon: Sparkles },
              { id: 'live', label: 'Go Live Now', icon: Radio },
              { id: 'daily_live', label: 'Daily Live Slot', icon: Calendar },
              { id: 'review', label: 'Send to Review', icon: ShieldCheck },
              { id: 'draft', label: 'Save Draft', icon: Clock }
            ].map((opt) => {
              const Icon = opt.icon;
              const active = launchMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLaunchMode(opt.id as any)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                    active
                      ? 'bg-brand-700 text-white border-brand-700'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-brand-500'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {(launchMode === 'daily_live' || launchMode === 'live') && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
              {launchMode === 'daily_live' && (
                <Input label="Daily Live Date (IST)" type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} />
              )}
              {launchMode === 'daily_live' && (
                <Input label="Start Time (IST)" type="time" value={slotStartTime} onChange={(e) => setSlotStartTime(e.target.value)} />
              )}
              <Input label="Open Window (Hours)" type="number" value={String(slotDurationHours)} onChange={(e) => setSlotDurationHours(Math.max(1, Number(e.target.value) || 12))} />
            </div>
          )}

          <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
            <div className="flex items-center gap-2">
              {parsed && (
                <Button variant="outline" size="sm" onClick={() => handlePrintPreview(true)} leftIcon={<Printer className="w-3.5 h-3.5" />}>
                  Preview Printable Paper + Key
                </Button>
              )}
              {parsed && (
                <Button variant="outline" size="sm" onClick={() => setParsed(null)} leftIcon={<Trash2 className="w-3.5 h-3.5" />}>
                  Clear File
                </Button>
              )}
            </div>
            <Button
              size="md"
              isLoading={publishMutation.isPending}
              disabled={!parsed || !examId || !title.trim()}
              onClick={() => publishMutation.mutate()}
              leftIcon={<Send className="w-4 h-4" />}
            >
              {launchMode === 'review' ? 'Submit to Checker Queue' : launchMode === 'daily_live' ? 'Build & Schedule Daily Live' : launchMode === 'live' ? 'Build & Launch Live Now' : 'Build & Publish Model Paper'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Parsed Questions Preview */}
      {parsed && (
        <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Parsed Preview ({parsed.sections.length} sections • {parsed.validCount} valid • {parsed.invalidCount} invalid)
            </h3>
            <div className="flex items-center gap-2">
              <Badge variant="success">Valid: {parsed.validCount}</Badge>
              {parsed.invalidCount > 0 && <Badge variant="danger">Errors: {parsed.invalidCount}</Badge>}
            </div>
          </div>

          {parsed.warnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300 space-y-1 max-h-32 overflow-y-auto">
              {parsed.warnings.slice(0, 15).map((w, i) => <div key={i}>• {w}</div>)}
            </div>
          )}

          <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="p-2.5">#</th>
                  <th className="p-2.5">Section</th>
                  <th className="p-2.5">Question</th>
                  <th className="p-2.5">Options</th>
                  <th className="p-2.5">Key</th>
                  <th className="p-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {parsed.sections.flatMap(s => s.questions.map(q => ({ sec: s.name, q }))).slice(0, 100).map((row, idx) => (
                  <tr key={idx} className={row.q.isValid ? '' : 'bg-rose-50/70 dark:bg-rose-950/20'}>
                    <td className="p-2.5 font-mono">{idx + 1}</td>
                    <td className="p-2.5 font-semibold whitespace-nowrap">{row.sec}</td>
                    <td className="p-2.5 max-w-md truncate">{row.q.questionText}</td>
                    <td className="p-2.5 font-mono">{row.q.options?.length || 0}</td>
                    <td className="p-2.5 font-black text-brand-700 dark:text-brand-400">{row.q.correctAnswer || '-'}</td>
                    <td className="p-2.5">
                      {row.q.isValid ? <Badge variant="success">OK</Badge> : <Badge variant="danger">{row.q.error || 'Err'}</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Scheduled Daily Live Test Series Calendar */}
      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-brand-700" />
          Scheduled Daily Live Test Series ({scheduledSeries.length})
        </h3>
        {scheduledSeries.length === 0 ? (
          <p className="text-xs text-slate-500">No daily live series scheduled yet. Upload a paper with "Daily Live Slot" or click "Schedule Daily Series".</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {scheduledSeries.map((s: any) => (
              <div key={s._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{s.title}</div>
                  <div className="text-slate-500">
                    {s.seriesName || 'Daily Series'} • Slot: <strong>{s.dailySlotDate || '-'}</strong> • {s.examId?.name || ''} • Code: <code>{s.paperCode || '-'}</code>
                  </div>
                </div>
                <Badge variant={s.status === 'live' ? 'danger' : 'secondary'}>{String(s.status).toUpperCase()}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Bulk Schedule Modal */}
      {scheduleModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setScheduleModalOpen(false)}
          title="Schedule Existing Papers as Daily Live Series"
          subtitle="Selected papers are automatically assigned one-per-day starting from your chosen date (IST)."
        >
          <div className="space-y-4">
            <Input label="Series Name" value={bulkSeriesName} onChange={(e) => setBulkSeriesName(e.target.value)} />
            <div className="grid grid-cols-3 gap-3">
              <Input label="Start Date" type="date" value={bulkStartDate} onChange={(e) => setBulkStartDate(e.target.value)} />
              <Input label="Start Time (IST)" type="time" value={bulkStartTime} onChange={(e) => setBulkStartTime(e.target.value)} />
              <Input label="Window (Hrs)" type="number" value={String(bulkWindowHours)} onChange={(e) => setBulkWindowHours(Math.max(1, Number(e.target.value) || 12))} />
            </div>
            <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {allTests.map((t: any) => {
                const checked = selectedTestIds.includes(t._id);
                return (
                  <label key={t._id} className="flex items-center gap-2.5 p-2.5 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setSelectedTestIds(prev => checked ? prev.filter(id => id !== t._id) : [...prev, t._id]);
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold truncate">{t.title}</div>
                      <div className="text-[10px] text-slate-500">{t.totalQuestions || t.questionIds?.length || 0} Qs • {t.examId?.name || ''}</div>
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setScheduleModalOpen(false)}>Cancel</Button>
              <Button
                isLoading={bulkScheduleMutation.isPending}
                disabled={selectedTestIds.length === 0}
                onClick={() => bulkScheduleMutation.mutate()}
              >
                Schedule {selectedTestIds.length} Day(s)
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
