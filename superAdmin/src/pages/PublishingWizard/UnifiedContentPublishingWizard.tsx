import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  UploadCloud,
  FileCheck2,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Eye,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderTree,
  BookOpen,
  GraduationCap,
  Save,
  Rocket,
  CheckSquare,
  Square,
  RefreshCw,
  Edit3,
  Copy,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { hierarchyApi, stagingApi, examsApi, subjectsApi, getStudentPortalUrl } from '../../lib/api';
import { Button, Card, BentoCard, Badge, Modal, Input, Textarea } from '../../components/ui';
import { 
  normalizeJsonToCanonicalPackage, 
  CanonicalTestPackage, 
  CanonicalQuestion 
} from '../../lib/universalJsonAdapter';
import { StudentExperiencePreviewModal } from './StudentExperiencePreviewModal';

type ContentType = 'test' | 'practice' | 'notes' | 'syllabus' | 'pyq' | 'live_test';
type SubType = 'full_mock' | 'practice_test' | 'subject_test' | 'topic_test' | 'chapter_test' | 'mini_mock';

export const UnifiedContentPublishingWizard: React.FC = () => {
  const queryClient = useQueryClient();
  const studentPortalUrl = getStudentPortalUrl();

  // Wizard Steps:
  // 1 = Context & Content Type Selection
  // 2 = Upload JSON & Ingest to Staging
  // 3 = Publishing Queue, Validation & Preview
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // ── 1. Content Context State ──
  const [contentType, setContentType] = useState<ContentType>('test');
  const [subType, setSubType] = useState<SubType>('full_mock');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [isCustomSubject, setIsCustomSubject] = useState<boolean>(false);
  const [customSubjectName, setCustomSubjectName] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [isCustomChapter, setIsCustomChapter] = useState<boolean>(false);
  const [customChapterName, setCustomChapterName] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [customTopicName, setCustomTopicName] = useState<string>('');

  // ── 2. Staging Queue & Multi-File State ──
  const [currentBatchId, setCurrentBatchId] = useState<string>(() => `batch_${Date.now()}`);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [pasteModalOpen, setPasteModalOpen] = useState<boolean>(false);
  const [pastedJsonText, setPastedJsonText] = useState<string>('');

  // Selected packages for batch publishing
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);

  // Preview Modal State
  const [previewPkg, setPreviewPkg] = useState<any | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);

  // Question Inspector & Editor Modal State
  const [inspectingPkg, setInspectingPkg] = useState<any | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<CanonicalQuestion | null>(null);

  // ── Queries: Master Hierarchy Tree ──
  const { data: treeData, isLoading: isTreeLoading } = useQuery({
    queryKey: ['hierarchy-tree'],
    queryFn: () => hierarchyApi.getTree(),
  });

  const { data: dbExamsData } = useQuery({
    queryKey: ['all-db-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: allSubjectsData } = useQuery({
    queryKey: ['all-db-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const categories = useMemo(() => treeData?.tree || [], [treeData]);

  const activeCategory = useMemo(() => {
    return categories.find((c: any) => c._id === selectedCategoryId || c.id === selectedCategoryId);
  }, [categories, selectedCategoryId]);

  const availableGroups = useMemo(() => activeCategory?.groups || [], [activeCategory]);
  const activeGroup = useMemo(() => {
    return availableGroups.find((g: any) => g._id === selectedGroupId || g.id === selectedGroupId);
  }, [availableGroups, selectedGroupId]);

  const availableExams = useMemo(() => {
    if (activeGroup?.exams?.length) return activeGroup.exams;
    if (activeCategory?.exams?.length) return activeCategory.exams;
    return categories.flatMap((c: any) => c.groups?.flatMap((g: any) => g.exams || []) || []);
  }, [activeCategory, activeGroup, categories]);

  // Comprehensive master exams list across all categories & DB
  const allExamsList = useMemo(() => {
    const map = new Map<string, any>();
    categories.forEach((cat: any) => {
      const catId = cat._id || cat.id;
      (cat.exams || []).forEach((ex: any) => {
        const id = ex._id || ex.id;
        if (id) {
          map.set(id, { ...ex, _id: id, categoryId: catId, categoryName: cat.name });
        }
      });
      (cat.groups || []).forEach((grp: any) => {
        const grpId = grp._id || grp.id;
        (grp.exams || []).forEach((ex: any) => {
          const id = ex._id || ex.id;
          if (id) {
            map.set(id, { ...ex, _id: id, categoryId: catId, categoryName: cat.name, groupId: grpId, groupName: grp.name });
          }
        });
      });
    });
    if (Array.isArray(dbExamsData?.exams)) {
      dbExamsData.exams.forEach((ex: any) => {
        const id = ex._id || ex.id;
        if (id) {
          const existing = map.get(id) || {};
          const catId = ex.categoryIds?.[0] || ex.categoryId || existing.categoryId;
          const catObjId = typeof catId === 'object' ? catId?._id : catId;
          map.set(id, { ...existing, ...ex, _id: id, categoryId: catObjId || existing.categoryId });
        }
      });
    }
    return Array.from(map.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [categories, dbExamsData]);

  const activeExam = useMemo(() => {
    return allExamsList.find((e: any) => (e._id || e.id) === selectedExamId) ||
           availableExams.find((e: any) => (e._id || e.id) === selectedExamId);
  }, [allExamsList, availableExams, selectedExamId]);

  const handleSelectTargetExam = (examId: string) => {
    setSelectedExamId(examId);
    if (!examId) return;
    const foundExam = allExamsList.find((e: any) => (e._id || e.id) === examId);
    if (foundExam) {
      const catId = foundExam.categoryId || (foundExam.categoryIds && foundExam.categoryIds[0]) || '';
      const catObjId = typeof catId === 'object' ? catId?._id : catId;
      if (catObjId) setSelectedCategoryId(catObjId);
      if (foundExam.groupId) setSelectedGroupId(foundExam.groupId);
      if (foundExam.subjectIds?.length) setSelectedSubjectId(foundExam.subjectIds[0]);
    }
  };

  const availableSubjects = useMemo(() => {
    const list: any[] = [];
    const seenIds = new Set<string>();

    if (activeExam?.subjectIds && Array.isArray(activeExam.subjectIds)) {
      activeExam.subjectIds.forEach((s: any) => {
        const id = s?._id || s?.id || (typeof s === 'string' ? s : '');
        if (id) {
          seenIds.add(String(id));
          list.push(typeof s === 'object' ? s : { _id: s, name: s });
        }
      });
    }

    if (allSubjectsData && Array.isArray(allSubjectsData)) {
      allSubjectsData.forEach((s: any) => {
        const id = String(s._id || s.id);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          list.push(s);
        }
      });
    }

    return list;
  }, [activeExam, allSubjectsData]);

  const { data: chaptersData } = useQuery({
    queryKey: ['hierarchy-chapters', selectedSubjectId],
    queryFn: () => hierarchyApi.getChapters(selectedSubjectId),
    enabled: Boolean(selectedSubjectId),
  });
  const availableChapters = useMemo(() => chaptersData?.chapters || [], [chaptersData]);

  const { data: topicsData } = useQuery({
    queryKey: ['hierarchy-topics', selectedChapterId],
    queryFn: () => hierarchyApi.getTopics(selectedChapterId, selectedSubjectId),
    enabled: Boolean(selectedChapterId),
  });
  const availableTopics = useMemo(() => topicsData?.topics || [], [topicsData]);

  // Set default category when tree loads
  useEffect(() => {
    if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0]._id || categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // ── Staged Packages Query for Active Batch ──
  const { 
    data: stagedData, 
    isLoading: isStagedLoading, 
    refetch: refetchStaged 
  } = useQuery({
    queryKey: ['staged-packages', currentBatchId],
    queryFn: () => stagingApi.getAll({ batchId: currentBatchId }),
    refetchInterval: 10000
  });

  const stagedPackages = stagedData?.packages || [];

  // ── Staging Mutations ──
  const ingestMutation = useMutation({
    mutationFn: (packages: any[]) => stagingApi.createPackages({ packages, batchId: currentBatchId }),
    onSuccess: (res) => {
      refetchStaged();
      setIsUploading(false);
      setCurrentStep(3);
    },
    onError: (err: any) => {
      alert(`Upload failed: ${err?.response?.data?.error || err.message}`);
      setIsUploading(false);
    }
  });

  const publishSingleMutation = useMutation({
    mutationFn: (pkgId: string) => stagingApi.publish(pkgId),
    onSuccess: (res) => {
      refetchStaged();
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      alert(res.message || '🎉 Package Published Successfully!');
    },
    onError: (err: any) => {
      alert(`Publish aborted: ${err?.response?.data?.error || err.message}`);
    }
  });

  const publishBatchMutation = useMutation({
    mutationFn: (packageIds: string[]) => stagingApi.publishBatch(packageIds),
    onSuccess: (res) => {
      refetchStaged();
      setSelectedPackageIds([]);
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      alert(`🎉 Batch Publish Completed! Published: ${res.publishedCount}, Failed: ${res.failedCount}`);
    },
    onError: (err: any) => {
      alert(`Batch publish failed: ${err?.response?.data?.error || err.message}`);
    }
  });

  const deletePackageMutation = useMutation({
    mutationFn: (pkgId: string) => stagingApi.delete(pkgId),
    onSuccess: () => refetchStaged()
  });

  const updatePackageMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => stagingApi.update(id, data),
    onSuccess: () => {
      refetchStaged();
      setInspectingPkg(null);
      setEditingQuestion(null);
    }
  });

  // ── Hierarchy Requirements Logic (Content-Type Driven) ──
  const requiresSubject = useMemo(() => {
    return subType === 'subject_test' || subType === 'topic_test' || subType === 'chapter_test';
  }, [subType]);

  const requiresChapter = useMemo(() => {
    return subType === 'topic_test' || subType === 'chapter_test';
  }, [subType]);

  const requiresTopic = useMemo(() => {
    return subType === 'topic_test';
  }, [subType]);

  const isContextValid = useMemo(() => {
    if (!selectedCategoryId || !selectedExamId) return false;
    if (requiresSubject && !selectedSubjectId && !customSubjectName.trim()) return false;
    if (requiresTopic && !selectedTopicId && !customTopicName.trim()) return false;
    return true;
  }, [selectedCategoryId, selectedExamId, requiresSubject, selectedSubjectId, customSubjectName, requiresTopic, selectedTopicId, customTopicName]);

  // ── JSON Ingestion Handlers ──
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const parsedPackages: any[] = [];
    let filesProcessed = 0;

    const targetExam = allExamsList.find((e: any) => (e._id || e.id) === selectedExamId) || activeExam;
    const targetCategory = categories.find((c: any) => (c._id || c.id) === (selectedCategoryId || targetExam?.categoryId)) || activeCategory;

    const effectiveSubjectName = isCustomSubject 
      ? customSubjectName.trim() 
      : (availableSubjects.find((s: any) => (s._id || s.id) === selectedSubjectId)?.name || customSubjectName.trim());

    const effectiveChapterName = isCustomChapter
      ? customChapterName.trim()
      : (availableChapters.find((c: any) => c._id === selectedChapterId)?.name || customChapterName.trim());

    const manualContext = {
      categoryId: selectedCategoryId || targetCategory?._id || targetCategory?.id || targetExam?.categoryId || '',
      categoryName: targetCategory?.name,
      groupId: selectedGroupId || targetExam?.groupId || '',
      groupName: activeGroup?.name || targetExam?.groupName || '',
      examId: selectedExamId || targetExam?._id || '',
      examName: targetExam?.name,
      subjectId: isCustomSubject ? '' : selectedSubjectId,
      subjectName: effectiveSubjectName,
      chapterId: isCustomChapter ? '' : selectedChapterId,
      chapterName: effectiveChapterName,
      topicId: selectedTopicId,
      topicName: customTopicName.trim() || availableTopics.find((t: any) => t._id === selectedTopicId)?.name || '',
      contentType,
      subType
    };

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const parsed = JSON.parse(content);
          const canonical = normalizeJsonToCanonicalPackage(parsed, file.name, manualContext, allExamsList);
          canonical.contentType = contentType;
          canonical.subType = subType;
          if (manualContext.examId) {
            canonical.hierarchy.examId = manualContext.examId;
            canonical.hierarchyContext.examId = manualContext.examId;
          }
          if (manualContext.categoryId) {
            canonical.hierarchy.categoryId = manualContext.categoryId;
            canonical.hierarchyContext.categoryId = manualContext.categoryId;
          }
          parsedPackages.push(canonical);
        } catch (err: any) {
          console.error(`Failed to parse ${file.name}:`, err);
        } finally {
          filesProcessed++;
          if (filesProcessed === files.length) {
            if (parsedPackages.length > 0) {
              ingestMutation.mutate(parsedPackages);
            } else {
              alert('Could not parse any valid JSON files.');
              setIsUploading(false);
            }
          }
        }
      };
      reader.readAsText(file);
    });
  };

  const handlePastedJsonSubmit = () => {
    if (!pastedJsonText.trim()) return;
    try {
      const parsed = JSON.parse(pastedJsonText);
      const targetExam = allExamsList.find((e: any) => (e._id || e.id) === selectedExamId) || activeExam;
      const targetCategory = categories.find((c: any) => (c._id || c.id) === (selectedCategoryId || targetExam?.categoryId)) || activeCategory;

      const effectiveSubjectName = isCustomSubject 
        ? customSubjectName.trim() 
        : (availableSubjects.find((s: any) => (s._id || s.id) === selectedSubjectId)?.name || customSubjectName.trim());

      const effectiveChapterName = isCustomChapter
        ? customChapterName.trim()
        : (availableChapters.find((c: any) => c._id === selectedChapterId)?.name || customChapterName.trim());

      const manualContext = {
        categoryId: selectedCategoryId || targetCategory?._id || targetCategory?.id || targetExam?.categoryId || '',
        categoryName: targetCategory?.name,
        groupId: selectedGroupId || targetExam?.groupId || '',
        groupName: activeGroup?.name || targetExam?.groupName || '',
        examId: selectedExamId || targetExam?._id || '',
        examName: targetExam?.name,
        subjectId: isCustomSubject ? '' : selectedSubjectId,
        subjectName: effectiveSubjectName,
        chapterId: isCustomChapter ? '' : selectedChapterId,
        chapterName: effectiveChapterName,
        topicId: selectedTopicId,
        topicName: customTopicName.trim() || availableTopics.find((t: any) => t._id === selectedTopicId)?.name || '',
        contentType,
        subType
      };
      const canonical = normalizeJsonToCanonicalPackage(parsed, 'pasted_test_paper.json', manualContext, allExamsList);
      canonical.contentType = contentType;
      canonical.subType = subType;
      if (manualContext.examId) {
        canonical.hierarchy.examId = manualContext.examId;
        canonical.hierarchyContext.examId = manualContext.examId;
      }
      if (manualContext.categoryId) {
        canonical.hierarchy.categoryId = manualContext.categoryId;
        canonical.hierarchyContext.categoryId = manualContext.categoryId;
      }
      ingestMutation.mutate([canonical]);
      setPasteModalOpen(false);
      setPastedJsonText('');
    } catch (err: any) {
      alert(`Invalid JSON format: ${err.message}`);
    }
  };

  // ── Batch Selection Helpers ──
  const toggleSelectPackage = (pkgId: string) => {
    setSelectedPackageIds(prev => 
      prev.includes(pkgId) ? prev.filter(id => id !== pkgId) : [...prev, pkgId]
    );
  };

  const selectAllValid = () => {
    const validIds = stagedPackages
      .filter((p: any) => p.status === 'READY_FOR_PREVIEW' || p.status === 'DRAFT')
      .map((p: any) => p._id);
    setSelectedPackageIds(validIds);
  };

  const clearSelection = () => setSelectedPackageIds([]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── HEADER & PROGRESS STEPS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            ENTERPRISE PUBLISHING PIPELINE
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Dynamic Content Publishing Wizard
          </h1>
          <p className="text-xs text-slate-400">
            Guided 3-step publishing pipeline with universal JSON adaptation, staging lifecycle, student preview, and transactional multi-file release.
          </p>
        </div>

        {/* Wizard Steps Stepper */}
        <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800 text-xs">
          <button
            onClick={() => setCurrentStep(1)}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
              currentStep === 1
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            1. Context & Hierarchy
          </button>
          <button
            onClick={() => setCurrentStep(2)}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
              currentStep === 2
                ? 'bg-brand-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            2. Upload & Ingest
          </button>
          <button
            onClick={() => stagedPackages.length > 0 && setCurrentStep(3)}
            disabled={stagedPackages.length === 0}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
              currentStep === 3
                ? 'bg-brand-600 text-white shadow-md'
                : stagedPackages.length === 0 ? 'opacity-40 cursor-not-allowed text-slate-500' : 'text-slate-400 hover:text-white'
            }`}
          >
            3. Queue & Publish ({stagedPackages.length})
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STEP 1: SELECT CONTENT CONTEXT (CONTENT-TYPE DRIVEN HIERARCHY)
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 1 && (
        <div className="space-y-6">
          <Card className="p-6 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
            <div>
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-brand-400" />
                Step 1: Select Content Type & Hierarchy Scope
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hierarchical fields dynamically adjust based on content type. Full Mocks require only Category & Exam, while Topic Tests unlock Chapter and Topic nodes.
              </p>
            </div>

            {/* Content Type Selector Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">Content Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                {[
                  { id: 'test', label: 'Mock Test', desc: 'Full/Sectional/Topic Papers' },
                  { id: 'practice', label: 'Practice Quiz', desc: 'Ungraded Drill Mode' },
                  { id: 'pyq', label: 'Previous Year (PYQ)', desc: 'Official Past Papers' },
                  { id: 'live_test', label: 'Live Test Arena', desc: 'Scheduled Window' },
                  { id: 'notes', label: 'Study Notes', desc: 'Formulas & Concepts' },
                  { id: 'syllabus', label: 'Syllabus & Blueprint', desc: 'Official Pattern' },
                ].map(ct => (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setContentType(ct.id as ContentType)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      contentType === ct.id
                        ? 'bg-brand-600/20 border-brand-500 text-white ring-1 ring-brand-500 shadow-md'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{ct.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{ct.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Test Sub-type Selector (When content is 'test') */}
            {contentType === 'test' && (
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <label className="block text-xs font-bold text-slate-300">Test Subtype</label>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {[
                    { id: 'full_mock', label: 'Full Mock Test', scope: 'Category ➔ Exam' },
                    { id: 'subject_test', label: 'Subject Test', scope: 'Category ➔ Exam ➔ Subject' },
                    { id: 'topic_test', label: 'Topic Test', scope: 'Category ➔ Exam ➔ Subject ➔ Topic' },
                    { id: 'chapter_test', label: 'Chapter Test', scope: 'Category ➔ Exam ➔ Subject ➔ Chapter' },
                    { id: 'mini_mock', label: 'Mini Mock', scope: 'Category ➔ Exam' },
                    { id: 'practice_test', label: 'Practice Test', scope: 'Flexible Scope' },
                  ].map(st => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSubType(st.id as SubType)}
                      className={`p-2.5 rounded-2xl border text-left transition-all ${
                        subType === st.id
                          ? 'bg-emerald-600/20 border-emerald-500 text-white ring-1 ring-emerald-500'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{st.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{st.scope}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Cascading Hierarchy Selectors (Single Source of Truth) */}
            <div className="pt-2 border-t border-slate-800/80 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Cascading Hierarchy Selection
                </h3>
                {isContextValid && (
                  <Badge variant="success" size="sm" className="font-mono text-[10px]">
                    Context Verified: {activeExam?.name || 'Selected'}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* 1. Category */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    1. Target Category / Domain *
                  </label>
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => {
                      setSelectedCategoryId(e.target.value);
                      setSelectedGroupId('');
                      setSelectedExamId('');
                      setSelectedSubjectId('');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="">-- Choose Category (e.g. Banking, Police) --</option>
                    {categories.map((c: any) => (
                      <option key={c._id || c.id} value={c._id || c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Optional Group (e.g. State Police) */}
                {availableGroups.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      2. Sub-Category / Group (Optional)
                    </label>
                    <select
                      value={selectedGroupId}
                      onChange={(e) => {
                        setSelectedGroupId(e.target.value);
                        setSelectedExamId('');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="">-- All Groups in {activeCategory?.name} --</option>
                      {availableGroups.map((g: any) => (
                        <option key={g._id || g.id} value={g._id || g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 3. Target Exam */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {availableGroups.length > 0 ? '3.' : '2.'} Target Exam / Board *
                  </label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => setSelectedExamId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="">-- Select Exam (e.g. SBI Clerk) --</option>
                    {availableExams.map((e: any) => (
                      <option key={e._id || e.id} value={e._id || e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Domain, Subject & Topic Classification */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-800/60">
                {/* Subject */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Target Subject {requiresSubject ? '*' : '(Optional)'}</span>
                    {isCustomSubject ? (
                      <button
                        type="button"
                        onClick={() => { setIsCustomSubject(false); setCustomSubjectName(''); }}
                        className="text-[10px] text-brand-400 hover:underline cursor-pointer"
                      >
                        Choose existing
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setIsCustomSubject(true); setSelectedSubjectId(''); }}
                        className="text-[10px] text-amber-400 hover:underline cursor-pointer font-bold"
                      >
                        + Type Custom
                      </button>
                    )}
                  </label>
                  {!isCustomSubject ? (
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setIsCustomSubject(true);
                          setSelectedSubjectId('');
                        } else {
                          setSelectedSubjectId(e.target.value);
                          setIsCustomSubject(false);
                          setCustomSubjectName('');
                        }
                        setSelectedChapterId('');
                        setSelectedTopicId('');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="">-- Select Subject (e.g. Quantitative Aptitude) --</option>
                      {availableSubjects.map((s: any) => (
                        <option key={s._id || s.id} value={s._id || s.id}>
                          {s.name}
                        </option>
                      ))}
                      <option value="__custom__" className="text-amber-400 font-bold">✨ + Enter Custom Subject Name...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customSubjectName}
                      onChange={(e) => setCustomSubjectName(e.target.value)}
                      placeholder="Type custom subject (e.g. General English, General Science)"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-brand-500 text-xs text-white focus:ring-1 focus:ring-brand-500"
                      autoFocus
                    />
                  )}
                </div>

                {/* Chapter */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Target Chapter (Optional)</span>
                    {isCustomChapter ? (
                      <button
                        type="button"
                        onClick={() => { setIsCustomChapter(false); setCustomChapterName(''); }}
                        className="text-[10px] text-brand-400 hover:underline cursor-pointer"
                      >
                        Choose existing
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setIsCustomChapter(true); setSelectedChapterId(''); }}
                        className="text-[10px] text-amber-400 hover:underline cursor-pointer font-bold"
                      >
                        + Type Custom
                      </button>
                    )}
                  </label>
                  {!isCustomChapter ? (
                    <select
                      value={selectedChapterId}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setIsCustomChapter(true);
                          setSelectedChapterId('');
                        } else {
                          setSelectedChapterId(e.target.value);
                          setIsCustomChapter(false);
                          setCustomChapterName('');
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="">-- Select Chapter (Optional) --</option>
                      {availableChapters.map((c: any) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                      <option value="__custom__" className="text-amber-400 font-bold">✨ + Enter Custom Chapter Name...</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customChapterName}
                      onChange={(e) => setCustomChapterName(e.target.value)}
                      placeholder="Type custom chapter (e.g. Number System, Tenses)"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-brand-500 text-xs text-white focus:ring-1 focus:ring-brand-500"
                    />
                  )}
                </div>

                {/* Topic */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Target Topic {requiresTopic ? '*' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    value={customTopicName}
                    onChange={(e) => setCustomTopicName(e.target.value)}
                    placeholder="e.g. Algebra, Direct & Indirect Speech, Percentage"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

            {/* Step 1 Action Next Button */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <span className="text-xs text-slate-400">
                {!isContextValid ? '💡 You can also choose or change Target Exam & Content Type directly on Step 2.' : '✅ Context configured! Ready to upload files.'}
              </span>

              <Button
                onClick={() => setCurrentStep(2)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="bg-brand-600 hover:bg-brand-500 text-xs font-bold px-6 py-2.5 shadow-lg shadow-brand-600/30"
              >
                Proceed to Upload JSON ➔
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 2: JSON UPLOAD & MULTI-FILE DRAG & DROP
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 2 && (
        <div className="space-y-6">
          <Card className="p-8 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-emerald-400" />
                  Step 2: Upload Single or Multiple Test JSON Files
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Universal adapter normalizes multi-section mock tests, question bank arrays, or topic tests into staging automatically with no character limits.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPasteModalOpen(true)}
                  leftIcon={<Copy className="w-3.5 h-3.5 text-brand-400" />}
                >
                  Paste Raw JSON
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentStep(1)}
                  leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Back to Context
                </Button>
              </div>
            </div>

            {/* Interactive Target Exam & Content Format Controls (Instant 1-Click Access) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/90 border border-slate-800">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-brand-400" />
                    Target Exam (e.g. Bihar Police, SSC CGL)
                  </label>
                  {selectedExamId && (
                    <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Linked
                    </span>
                  )}
                </div>
                <select
                  value={selectedExamId}
                  onChange={(e) => handleSelectTargetExam(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-brand-500 font-medium"
                >
                  <option value="">-- Auto-detect from JSON or Select Target Exam --</option>
                  {allExamsList.map((ex: any) => (
                    <option key={ex._id || ex.id} value={ex._id || ex.id}>
                      {ex.name} {ex.categoryName ? `• ${ex.categoryName}` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400">
                  {selectedExamId 
                    ? `Active Exam: ${activeExam?.name || selectedExamId}` 
                    : 'Choose your exam or let auto-detection match it by filename/JSON title.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  Select Content Type (Mock Test vs Practice Test)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setContentType('test'); setSubType('full_mock'); }}
                    className={`p-2.5 rounded-xl text-left border text-xs font-bold transition-all flex flex-col justify-between ${
                      contentType === 'test' && subType === 'full_mock'
                        ? 'bg-brand-600/30 border-brand-500 text-white ring-1 ring-brand-500 shadow'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                      <span>Full Mock Test</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-400 mt-1">Timed paper, rank & percentiles</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setContentType('practice'); setSubType('practice_test'); }}
                    className={`p-2.5 rounded-xl text-left border text-xs font-bold transition-all flex flex-col justify-between ${
                      contentType === 'practice' || subType === 'practice_test'
                        ? 'bg-emerald-600/30 border-emerald-500 text-white ring-1 ring-emerald-500 shadow'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Practice Drill / Bank</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-400 mt-1">Untimed quiz, instant solutions</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Multi-File Upload Dropzone */}
            <div className="p-12 border-2 border-dashed border-slate-700/80 hover:border-emerald-500/60 bg-slate-950/40 rounded-3xl text-center space-y-4 transition-all">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <UploadCloud className="w-8 h-8 animate-pulse" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-white">
                  Drop One or Multiple JSON Files Here
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Upload multiple test papers at once (e.g. Mock 01, Mock 02, Mock 03). Each file becomes an independent staging package in your publishing queue.
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <label className="cursor-pointer">
                  <span className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4" /> Browse JSON File(s)
                  </span>
                  <input
                    type="file"
                    accept=".json"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {isUploading && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400 animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Normalizing & Ingesting Packages to Staging...
                </div>
              )}
            </div>

            {/* Jump to Queue if packages exist */}
            {stagedPackages.length > 0 && (
              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <span className="text-xs text-slate-400 font-mono">
                  Current Batch Queue contains {stagedPackages.length} package(s).
                </span>
                <Button
                  onClick={() => setCurrentStep(3)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  className="bg-brand-600 hover:bg-brand-500 text-xs font-bold"
                >
                  View Publishing Queue ({stagedPackages.length}) ➔
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 3: STAGING QUEUE, VALIDATION & TRANSACTIONAL PUBLISH
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 3 && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-3xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Publishing Queue ({stagedPackages.length} Packages)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Review validation scores, test student preview, fix invalid questions, and publish safely with atomic database transactions.
                </p>
              </div>
            </div>

            {/* Batch Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={selectedPackageIds.length === stagedPackages.length ? clearSelection : selectAllValid}
                className="text-xs"
              >
                {selectedPackageIds.length > 0 ? `Deselect All (${selectedPackageIds.length})` : 'Select All Valid'}
              </Button>

              <Button
                disabled={selectedPackageIds.length === 0 || publishBatchMutation.isPending}
                isLoading={publishBatchMutation.isPending}
                onClick={() => publishBatchMutation.mutate(selectedPackageIds)}
                leftIcon={<Rocket className="w-3.5 h-3.5 text-amber-300" />}
                className="bg-brand-600 hover:bg-brand-500 text-xs font-bold shadow-md shadow-brand-600/30"
              >
                Publish Selected ({selectedPackageIds.length})
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(2)}
                leftIcon={<UploadCloud className="w-3.5 h-3.5" />}
              >
                + Add More Files
              </Button>
            </div>
          </div>

          {/* Staged Packages Table */}
          {stagedPackages.length === 0 ? (
            <Card className="p-12 text-center rounded-3xl border border-slate-800 bg-slate-950/40 space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-slate-400">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">No Packages in Queue</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Your publishing queue is empty. Upload test JSON files to inspect and preview them before publishing.
              </p>
              <Button size="sm" onClick={() => setCurrentStep(2)}>
                Upload Test JSON Files
              </Button>
            </Card>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/90 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-4 w-10 text-center">
                      <span className="sr-only">Select</span>
                    </th>
                    <th className="p-4">Package & Test Title</th>
                    <th className="p-4">Target Context</th>
                    <th className="p-4">Questions & Marks</th>
                    <th className="p-4">Validation Status</th>
                    <th className="p-4">State</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {stagedPackages.map((pkg: any) => {
                    const isSelected = selectedPackageIds.includes(pkg._id);
                    const isPublished = pkg.status === 'PUBLISHED';
                    const isValid = pkg.validationSummary?.invalidQuestions === 0 && pkg.validationSummary?.validQuestions > 0;

                    return (
                      <tr key={pkg._id} className="hover:bg-slate-850/40 transition-colors">
                        {/* Checkbox */}
                        <td className="p-4 text-center">
                          {!isPublished ? (
                            <button
                              type="button"
                              onClick={() => toggleSelectPackage(pkg._id)}
                              className="text-slate-400 hover:text-white"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-brand-400" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-600" />
                              )}
                            </button>
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                          )}
                        </td>

                        {/* Title & File */}
                        <td className="p-4 max-w-xs">
                          <div className="font-extrabold text-white text-xs truncate">
                            {pkg.testMeta?.title}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                            📄 {pkg.fileName}
                          </div>
                        </td>

                        {/* Hierarchy Context */}
                        <td className="p-4">
                          <div className="text-slate-200 font-medium truncate">
                            {pkg.hierarchy?.examId?.name || activeExam?.name || 'Assigned Exam'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {pkg.subType?.toUpperCase() || 'FULL_MOCK'} • {pkg.testMeta?.durationMinutes || 60}m
                          </div>
                        </td>

                        {/* Questions count */}
                        <td className="p-4 font-mono">
                          <div className="text-slate-200 font-bold">
                            {pkg.validationSummary?.totalQuestions || 0} Questions
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {pkg.sections?.length || 1} Section(s) • {pkg.testMeta?.totalMarks} Marks
                          </div>
                        </td>

                        {/* Validation Status */}
                        <td className="p-4">
                          {isValid ? (
                            <Badge variant="success" size="sm" className="font-mono">
                              ✅ {pkg.validationSummary?.validQuestions} Valid (100%)
                            </Badge>
                          ) : (
                            <div className="space-y-1">
                              <Badge variant="danger" size="sm" className="font-mono">
                                ⚠️ {pkg.validationSummary?.invalidQuestions || 0} Error(s)
                              </Badge>
                              {pkg.validationSummary?.duplicateQuestions > 0 && (
                                <Badge variant="warning" size="sm" className="font-mono ml-1">
                                  {pkg.validationSummary?.duplicateQuestions} Dup
                                </Badge>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Lifecycle Status */}
                        <td className="p-4">
                          <Badge
                            variant={
                              isPublished ? 'success' : pkg.status === 'DRAFT' ? 'warning' : 'brand'
                            }
                            size="sm"
                          >
                            {pkg.status}
                          </Badge>
                        </td>

                        {/* Action Buttons */}
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Preview as Student */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setPreviewPkg(pkg);
                                setIsPreviewOpen(true);
                              }}
                              leftIcon={<Eye className="w-3.5 h-3.5 text-brand-400" />}
                              className="text-[11px] h-7 px-2.5"
                            >
                              Preview
                            </Button>

                            {/* Edit / Inspect */}
                            {!isPublished && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setInspectingPkg(pkg)}
                                leftIcon={<Edit3 className="w-3.5 h-3.5 text-amber-400" />}
                                className="text-[11px] h-7 px-2.5"
                              >
                                Edit
                              </Button>
                            )}

                            {/* Publish Single */}
                            {!isPublished ? (
                              <Button
                                size="sm"
                                disabled={publishSingleMutation.isPending}
                                onClick={() => publishSingleMutation.mutate(pkg._id)}
                                leftIcon={<Rocket className="w-3.5 h-3.5" />}
                                className="bg-emerald-600 hover:bg-emerald-500 text-[11px] h-7 px-3 font-bold shadow-md shadow-emerald-600/30"
                              >
                                Publish
                              </Button>
                            ) : (
                              <a
                                href={`${studentPortalUrl}/tests/${pkg.publishedTestId}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-brand-400 hover:text-brand-300 font-bold px-2 py-1"
                              >
                                Student View <ExternalLink className="w-3 h-3" />
                              </a>
                            )}

                            {/* Delete */}
                            {!isPublished && (
                              <button
                                onClick={() => deletePackageMutation.mutate(pkg._id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 transition-all"
                                title="Remove from queue"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── PASTE RAW JSON MODAL ── */}
      {pasteModalOpen && (
        <Modal
          isOpen={pasteModalOpen}
          onClose={() => setPasteModalOpen(false)}
          title="Paste Full Test / Questions JSON"
          maxWidth="xl"
        >
          <div className="space-y-4 p-2">
            <p className="text-xs text-slate-400">
              Paste your raw JSON content below. The universal adapter will automatically extract title, duration, negative marking, sections, passages, and options.
            </p>

            <Textarea
              value={pastedJsonText}
              onChange={(e) => setPastedJsonText(e.target.value)}
              placeholder="Paste JSON here: { test_title: '...', sections: [...] } or [ { question: '...', options: {...} } ]"
              className="h-80 font-mono text-xs bg-slate-950"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setPasteModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handlePastedJsonSubmit}
                disabled={!pastedJsonText.trim()}
                className="bg-emerald-600 hover:bg-emerald-500 font-bold text-xs"
              >
                Parse & Ingest to Staging ➔
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── QUESTION INSPECTOR & EDITOR MODAL ── */}
      {inspectingPkg && (
        <Modal
          isOpen={Boolean(inspectingPkg)}
          onClose={() => setInspectingPkg(null)}
          title={`Inspect & Edit: ${inspectingPkg.testMeta?.title}`}
          maxWidth="4xl"
        >
          <div className="space-y-4 p-2 max-h-[75vh] overflow-y-auto">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
              <span className="text-slate-400">
                Total Questions: {inspectingPkg.validationSummary?.totalQuestions} ({inspectingPkg.validationSummary?.validQuestions} Valid, {inspectingPkg.validationSummary?.invalidQuestions} Errors)
              </span>
              <Badge variant={inspectingPkg.status === 'DRAFT' ? 'warning' : 'brand'}>
                Status: {inspectingPkg.status}
              </Badge>
            </div>

            {/* Sections & Questions List */}
            {(inspectingPkg.sections || []).map((sec: any, sIdx: number) => (
              <div key={sec.id || sIdx} className="space-y-3">
                <h4 className="font-bold text-white text-xs bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
                  Section: {sec.name} ({sec.questions?.length || 0} Questions)
                </h4>

                <div className="space-y-2">
                  {(sec.questions || []).map((q: any, qIdx: number) => {
                    const isDup = q.duplicateStatus === 'EXACT_DUPLICATE';

                    return (
                      <div
                        key={q.clientTempId || qIdx}
                        className={`p-3.5 rounded-2xl border text-xs space-y-2 transition-all ${
                          !q.isValid
                            ? 'bg-rose-950/20 border-rose-500/40'
                            : isDup
                            ? 'bg-amber-950/20 border-amber-500/30'
                            : 'bg-slate-950 border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-medium text-slate-200 line-clamp-2">
                            <span className="font-bold text-slate-400 mr-1.5">Q{qIdx + 1}.</span>
                            {q.questionText}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isDup && (
                              <Badge variant="warning" size="sm">
                                Exact Duplicate
                              </Badge>
                            )}
                            <Badge variant={q.isValid ? 'success' : 'danger'} size="sm">
                              {q.isValid ? 'Valid' : 'Error'}
                            </Badge>
                          </div>
                        </div>

                        {/* Error Messages */}
                        {q.errors && q.errors.length > 0 && (
                          <div className="text-[11px] text-rose-400 font-medium">
                            ⚠️ {q.errors.join(', ')}
                          </div>
                        )}

                        {/* Options Strip */}
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-bold text-white">Options:</span>
                          {(q.options || []).map((opt: any) => (
                            <span
                              key={opt.id}
                              className={`px-2 py-0.5 rounded-lg border ${
                                opt.id === q.correctAnswer
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                                  : 'bg-slate-900 border-slate-800 text-slate-300'
                              }`}
                            >
                              {opt.id}: {opt.text}
                            </span>
                          ))}
                        </div>

                        {/* Duplicate Toggle */}
                        {isDup && (
                          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                            <span className="text-amber-400">
                              Question matches master Question Bank.
                            </span>
                            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-300">
                              <input
                                type="checkbox"
                                checked={q.useExisting !== false}
                                onChange={(e) => {
                                  const updatedSections = [...inspectingPkg.sections];
                                  updatedSections[sIdx].questions[qIdx].useExisting = e.target.checked;
                                  setInspectingPkg({ ...inspectingPkg, sections: updatedSections });
                                }}
                                className="rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-0"
                              />
                              Use Existing Question (Prevent Duplication)
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  updatePackageMutation.mutate({
                    id: inspectingPkg._id,
                    data: { status: 'DRAFT', sections: inspectingPkg.sections }
                  });
                }}
                leftIcon={<Save className="w-3.5 h-3.5 text-amber-400" />}
              >
                Save as Draft
              </Button>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setInspectingPkg(null)}>
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    updatePackageMutation.mutate({
                      id: inspectingPkg._id,
                      data: { sections: inspectingPkg.sections, status: 'READY_FOR_PREVIEW' }
                    });
                  }}
                  className="bg-brand-600 hover:bg-brand-500 text-xs font-bold"
                >
                  Save & Validate ➔
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ── TRUE STUDENT EXPERIENCE PREVIEW MODAL ── */}
      {isPreviewOpen && previewPkg && (
        <StudentExperiencePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          pkg={previewPkg}
        />
      )}
    </div>
  );
};
