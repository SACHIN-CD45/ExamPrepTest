import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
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
  ShieldCheck,
  Plus,
  Search,
  School,
  Building2,
  Landmark,
  Target,
  FileText,
  Calendar,
  Zap,
  HelpCircle,
  Sliders,
  Check
} from 'lucide-react';
import { 
  hierarchyApi, 
  stagingApi, 
  examsApi, 
  subjectsApi, 
  categoriesApi, 
  statesApi, 
  notesApi,
  getStudentPortalUrl 
} from '../../lib/api';
import { Button, Card, Badge, Modal, Input } from '../../components/ui';
import { 
  normalizeJsonToCanonicalPackage, 
  detectAndNormalizeAnyContent,
  CanonicalTestPackage, 
  CanonicalQuestion 
} from '../../lib/universalJsonAdapter';
import { StudentExperiencePreviewModal } from './StudentExperiencePreviewModal';

export type ContentType = 'mock_test' | 'practice' | 'topic_drill' | 'pyq' | 'notes' | 'syllabus' | 'quiz' | 'live_test';
export type SubType = 'full_mock' | 'sectional' | 'mini_mock' | 'pyq_pattern' | 'topic_drill' | 'practice_set' | 'revision_notes' | 'formula_sheet';

export const UnifiedContentPublishingWizard: React.FC = () => {
  const queryClient = useQueryClient();
  const studentPortalUrl = getStudentPortalUrl();

  // ── 6-STEP WIZARD WORKFLOW ──
  // 1: Target Scope (Domain -> Category -> Subcategory -> State -> Exam)
  // 2: Select Content Type
  // 3: Dynamic Metadata
  // 4: Content Source (Manual Builder or Single/Bulk JSON Upload + Missing Entity Resolution)
  // 5: Student Preview & Lifecycle Actions (Draft, Schedule, Publish)
  // 6: Confirmation & Live Verification
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlCategoryId = searchParams.get('categoryId') || '';
  const urlExamId = searchParams.get('examId') || '';
  const urlDomain = searchParams.get('domain') || 'all';
  const urlType = (searchParams.get('type') as ContentType) || 'mock_test';

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  // ── 1. Target Scope State ──
  const [selectedDomain, setSelectedDomain] = useState<string>(urlDomain);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(urlCategoryId);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedStateId, setSelectedStateId] = useState<string>('');
  const [selectedExamId, setSelectedExamId] = useState<string>(urlExamId);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [examSearchFilter, setExamSearchFilter] = useState<string>('');

  // ── 2. Content Type State ──
  const [contentType, setContentType] = useState<ContentType>(urlType);
  const [subType, setSubType] = useState<SubType>('full_mock');

  useEffect(() => {
    if (urlCategoryId) setSelectedCategoryId(urlCategoryId);
    if (urlExamId) setSelectedExamId(urlExamId);
    if (urlDomain && urlDomain !== 'all') setSelectedDomain(urlDomain);
    if (urlType) setContentType(urlType);
  }, [urlCategoryId, urlExamId, urlDomain, urlType]);

  // ── 3. Dynamic Metadata State ──
  const [metaTitle, setMetaTitle] = useState<string>('');
  const [metaDescription, setMetaDescription] = useState<string>('');
  const [metaDuration, setMetaDuration] = useState<number>(60);
  const [metaTotalMarks, setMetaTotalMarks] = useState<number>(100);
  const [metaPositiveMarks, setMetaPositiveMarks] = useState<number>(2);
  const [metaNegativeMarks, setMetaNegativeMarks] = useState<number>(0.50);
  const [metaDifficulty, setMetaDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [metaMode, setMetaMode] = useState<'online_cbt' | 'offline_omr' | 'hybrid'>('online_cbt');
  const [metaProgressionLevel, setMetaProgressionLevel] = useState<'level1' | 'level2' | 'level3'>('level2');
  const [metaIsFree, setMetaIsFree] = useState<boolean>(true);
  const [metaYear, setMetaYear] = useState<number>(new Date().getFullYear());
  const [metaShift, setMetaShift] = useState<string>('Shift 1');
  const [noteMaterialType, setNoteMaterialType] = useState<string>('revision_notes');
  const [noteReadTime, setNoteReadTime] = useState<number>(8);
  const [notePdfUrl, setNotePdfUrl] = useState<string>('');
  const [noteContentMarkdown, setNoteContentMarkdown] = useState<string>('');
  const [syllabusOutline, setSyllabusOutline] = useState<string>('');
  const [examPatternText, setExamPatternText] = useState<string>('');
  const [liveStartAt, setLiveStartAt] = useState<string>('');
  const [liveEndAt, setLiveEndAt] = useState<string>('');

  // ── 4. Content Source State (Manual Builder vs JSON Ingest) ──
  const [contentSourceMode, setContentSourceMode] = useState<'upload_json' | 'manual_builder'>('upload_json');
  const [currentBatchId, setCurrentBatchId] = useState<string>(() => `batch_${Date.now()}`);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [pasteModalOpen, setPasteModalOpen] = useState<boolean>(false);
  const [pastedJsonText, setPastedJsonText] = useState<string>('');
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);
  const [missingEntities, setMissingEntities] = useState<{ type: string; name: string }[]>([]);

  // Manual Question Builder State
  const [manualQuestions, setManualQuestions] = useState<any[]>([
    {
      questionText: '',
      questionTextHi: '',
      options: [
        { id: 'A', text: '', textHi: '' },
        { id: 'B', text: '', textHi: '' },
        { id: 'C', text: '', textHi: '' },
        { id: 'D', text: '', textHi: '' }
      ],
      correctAnswer: 'A',
      explanation: '',
      difficulty: 'medium',
      marks: 2,
      negativeMarks: 0.50
    }
  ]);

  // ── 5. Preview & Lifecycle State ──
  const [previewPkg, setPreviewPkg] = useState<any | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [schedulePublishDate, setSchedulePublishDate] = useState<string>('');
  const [publishedResult, setPublishedResult] = useState<any | null>(null);

  // ── Inline Creation Modals State ──
  const [inlineModalType, setInlineModalType] = useState<string | null>(null);
  const [inlineName, setInlineName] = useState<string>('');
  const [inlineCode, setInlineCode] = useState<string>('');
  const [inlineType, setInlineType] = useState<string>('');
  const [inlineConductingBody, setInlineConductingBody] = useState<string>('');

  // ── LIVE QUERIES ──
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

  const { data: statesData } = useQuery({
    queryKey: ['admin-states'],
    queryFn: () => statesApi.getAll(),
  });

  const categories = useMemo(() => treeData?.tree || [], [treeData]);
  const states = useMemo(() => statesData?.states || [], [statesData]);

  // Filter categories by domain
  const filteredCategories = useMemo(() => {
    if (selectedDomain === 'all') return categories;
    return categories.filter((c: any) => c.type === selectedDomain || (selectedDomain === 'school' && c.type === 'schooling'));
  }, [categories, selectedDomain]);

  const activeCategory = useMemo(() => {
    return categories.find((c: any) => c._id === selectedCategoryId || c.id === selectedCategoryId);
  }, [categories, selectedCategoryId]);

  const availableGroups = useMemo(() => activeCategory?.groups || [], [activeCategory]);
  const activeGroup = useMemo(() => {
    return availableGroups.find((g: any) => g._id === selectedGroupId || g.id === selectedGroupId);
  }, [availableGroups, selectedGroupId]);

  // Build unified exams list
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

  // Filtered exams based on Category / State / Search
  const displayExams = useMemo(() => {
    return allExamsList.filter((ex: any) => {
      if (selectedCategoryId && ex.categoryId !== selectedCategoryId && !(ex.categoryIds || []).includes(selectedCategoryId)) {
        return false;
      }
      if (selectedStateId && ex.stateId && String(ex.stateId?._id || ex.stateId) !== String(selectedStateId)) {
        return false;
      }
      if (examSearchFilter) {
        const q = examSearchFilter.toLowerCase();
        return ex.name?.toLowerCase().includes(q) || ex.conductingBody?.toLowerCase().includes(q);
      }
      return true;
    });
  }, [allExamsList, selectedCategoryId, selectedStateId, examSearchFilter]);

  const activeExam = useMemo(() => {
    return allExamsList.find((e: any) => (e._id || e.id) === selectedExamId);
  }, [allExamsList, selectedExamId]);

  // Available subjects for the active exam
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

    if (allSubjectsData?.subjects && Array.isArray(allSubjectsData.subjects)) {
      allSubjectsData.subjects.forEach((s: any) => {
        const id = String(s._id || s.id);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          list.push(s);
        }
      });
    }

    return list;
  }, [activeExam, allSubjectsData]);

  // Chapters query for active subject
  const { data: chaptersData } = useQuery({
    queryKey: ['hierarchy-chapters', selectedSubjectId],
    queryFn: () => hierarchyApi.getChapters(selectedSubjectId),
    enabled: Boolean(selectedSubjectId),
  });
  const availableChapters = useMemo(() => chaptersData?.chapters || [], [chaptersData]);

  // Topics query for active chapter
  const { data: topicsData } = useQuery({
    queryKey: ['hierarchy-topics', selectedChapterId, selectedSubjectId],
    queryFn: () => hierarchyApi.getTopics(selectedChapterId, selectedSubjectId),
    enabled: Boolean(selectedChapterId),
  });
  const availableTopics = useMemo(() => topicsData?.topics || [], [topicsData]);

  // Active Batch Staged Packages Query
  const { 
    data: stagedData, 
    refetch: refetchStaged, 
    isLoading: isStagedLoading 
  } = useQuery({
    queryKey: ['staged-packages', currentBatchId],
    queryFn: () => stagingApi.getPackages(currentBatchId),
    enabled: Boolean(currentBatchId),
    refetchInterval: isUploading ? 2000 : false
  });
  const stagedPackages = useMemo(() => stagedData?.packages || [], [stagedData]);

  // ── INLINE ENTITY CREATION MUTATIONS ──
  const createStateMutation = useMutation({
    mutationFn: (data: any) => statesApi.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-states'] });
      if (res?.state?._id) setSelectedStateId(res.state._id);
      setInlineModalType(null);
      setInlineName('');
      setInlineCode('');
    },
    onError: (err: any) => alert(`Failed to create state: ${err.message}`)
  });

  const createCategoryMutation = useMutation({
    mutationFn: (data: any) => categoriesApi.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
      if (res?.category?._id) setSelectedCategoryId(res.category._id);
      setInlineModalType(null);
      setInlineName('');
    },
    onError: (err: any) => alert(`Failed to create category: ${err.message}`)
  });

  const createGroupMutation = useMutation({
    mutationFn: (data: any) => hierarchyApi.createGroup(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
      if (res?.group?._id) setSelectedGroupId(res.group._id);
      setInlineModalType(null);
      setInlineName('');
    },
    onError: (err: any) => alert(`Failed to create group: ${err.message}`)
  });

  const createExamMutation = useMutation({
    mutationFn: (data: any) => examsApi.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['all-db-exams'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
      if (res?.exam?._id) setSelectedExamId(res.exam._id);
      setInlineModalType(null);
      setInlineName('');
      setInlineConductingBody('');
    },
    onError: (err: any) => alert(`Failed to create exam: ${err.message}`)
  });

  const createSubjectMutation = useMutation({
    mutationFn: (data: any) => subjectsApi.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['all-db-subjects'] });
      if (res?.subject?._id) setSelectedSubjectId(res.subject._id);
      setInlineModalType(null);
      setInlineName('');
    },
    onError: (err: any) => alert(`Failed to create subject: ${err.message}`)
  });

  const createChapterMutation = useMutation({
    mutationFn: (data: any) => hierarchyApi.createChapter(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['hierarchy-chapters', selectedSubjectId] });
      if (res?.chapter?._id) setSelectedChapterId(res.chapter._id);
      setInlineModalType(null);
      setInlineName('');
    },
    onError: (err: any) => alert(`Failed to create chapter: ${err.message}`)
  });

  const createTopicMutation = useMutation({
    mutationFn: (data: any) => hierarchyApi.createTopic(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['hierarchy-topics', selectedChapterId, selectedSubjectId] });
      if (res?.topic?._id) setSelectedTopicId(res.topic._id);
      setInlineModalType(null);
      setInlineName('');
    },
    onError: (err: any) => alert(`Failed to create topic: ${err.message}`)
  });

  // Ingest Mutation
  const ingestMutation = useMutation({
    mutationFn: (packages: any[]) => stagingApi.ingest(currentBatchId, packages),
    onSuccess: (res: any) => {
      refetchStaged();
      setIsUploading(false);
      if (res?.packages?.length > 0) {
        // Detect any missing entities
        const missing: { type: string; name: string }[] = [];
        res.packages.forEach((pkg: any) => {
          if (pkg.hierarchy?.subjectName && !availableSubjects.some(s => s.name?.toLowerCase() === pkg.hierarchy.subjectName.toLowerCase())) {
            missing.push({ type: 'Subject', name: pkg.hierarchy.subjectName });
          }
          if (pkg.hierarchy?.chapterName && !availableChapters.some((c: any) => c.name?.toLowerCase() === pkg.hierarchy.chapterName.toLowerCase())) {
            missing.push({ type: 'Chapter', name: pkg.hierarchy.chapterName });
          }
        });
        setMissingEntities(missing);
        setCurrentStep(5); // Advance to Preview & Publish Queue
      }
    },
    onError: (err: any) => {
      alert(`Ingest failed: ${err?.response?.data?.error || err.message}`);
      setIsUploading(false);
    }
  });

  // Publish Single Mutation
  const publishSingleMutation = useMutation({
    mutationFn: (pkgId: string) => stagingApi.publish(pkgId),
    onSuccess: (res) => {
      refetchStaged();
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      setPublishedResult(res);
      setCurrentStep(6);
    },
    onError: (err: any) => alert(`Publish error: ${err?.response?.data?.error || err.message}`)
  });

  // Publish Batch Mutation
  const publishBatchMutation = useMutation({
    mutationFn: (pkgIds: string[]) => stagingApi.publishBatch(pkgIds),
    onSuccess: (res: any) => {
      refetchStaged();
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      setPublishedResult(res);
      setCurrentStep(6);
    },
    onError: (err: any) => alert(`Batch publish error: ${err?.response?.data?.error || err.message}`)
  });

  // Delete Staged Package Mutation
  const deleteStagedMutation = useMutation({
    mutationFn: (pkgId: string) => stagingApi.delete(pkgId),
    onSuccess: () => {
      refetchStaged();
    },
    onError: (err: any) => alert(`Delete error: ${err?.response?.data?.error || err.message}`)
  });

  // Manual Question Helpers
  const handleAddManualQuestion = () => {
    setManualQuestions(prev => [
      ...prev,
      {
        questionText: '',
        questionTextHi: '',
        options: [
          { id: 'A', text: '', textHi: '' },
          { id: 'B', text: '', textHi: '' },
          { id: 'C', text: '', textHi: '' },
          { id: 'D', text: '', textHi: '' }
        ],
        correctAnswer: 'A',
        explanation: '',
        difficulty: 'medium',
        marks: metaPositiveMarks,
        negativeMarks: metaNegativeMarks
      }
    ]);
  };

  const handleUpdateManualQuestion = (idx: number, field: string, value: any) => {
    setManualQuestions(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const handleUpdateOption = (qIdx: number, optId: string, text: string) => {
    setManualQuestions(prev => {
      const next = [...prev];
      const opts = next[qIdx].options.map((o: any) => o.id === optId ? { ...o, text } : o);
      next[qIdx] = { ...next[qIdx], options: opts };
      return next;
    });
  };

  const handleAutoGenerateInstructions = (presetType: 'standard' | 'bilingual' | 'sectional' | 'drill' = 'standard') => {
    const examName = activeExam?.name || 'Competitive Examination';
    const subName = selectedSubjectId ? availableSubjects.find(s => s._id === selectedSubjectId)?.name : '';
    const duration = metaDuration || 60;
    const totalQ = metaTotalMarks ? Math.round(metaTotalMarks / (metaPositiveMarks || 1)) : 50;
    const posMarks = metaPositiveMarks || 1;
    const negMarks = Number(metaNegativeMarks) || 0;
    const negText = negMarks === 0 ? 'कोई नकारात्मक अंकन नहीं (No Negative Marking)' : `-${negMarks} penalty per incorrect answer`;

    if (presetType === 'bilingual') {
      setMetaDescription(
        `आधिकारिक परीक्षा दिशानिर्देश एवं पैटर्न निर्देश (${examName}${subName ? ` - ${subName}` : ''}):\n` +
        `1. परीक्षा संरचना: यह प्रश्न पत्र सम्पूर्ण नवीनतम पाठ्यक्रम पर आधारित है। कुल ${totalQ} वस्तुनिष्ठ प्रश्न (MCQs) सम्मिलित हैं (कुल ${metaTotalMarks || (totalQ * posMarks)} अंक)।\n` +
        `2. परीक्षा समय: कुल अवधि ${duration} मिनट है।\n` +
        `3. अंक योजना: प्रत्येक सही उत्तर के लिए +${posMarks} अंक, ${negText}।\n` +
        `4. नेविगेशन एवं समीक्षा: उम्मीदवार किसी भी प्रश्न पर जा सकते हैं अथवा 'Mark for Review' कर सकते हैं।\n` +
        `5. परिणाम: परीक्षा समाप्त होने पर All-India Rank, पर्सेंटाइल और विस्तृत समाधान तुरंत उपलब्ध होंगे।`
      );
    } else if (presetType === 'sectional') {
      setMetaDescription(
        `Sectional Assessment Guidelines (${examName} - ${subName || 'Subject Paper'}):\n` +
        `1. In-depth subject syllabus coverage strictly aligned with official exam blueprints.\n` +
        `2. Contains ${totalQ} MCQs to be completed within ${duration} minutes.\n` +
        `3. Marking: +${posMarks} for correct answers, ${negMarks > 0 ? `-${negMarks}` : '0'} for incorrect answers.\n` +
        `4. Comprehensive conceptual explanations provided for all questions upon submission.`
      );
    } else if (presetType === 'drill') {
      setMetaDescription(
        `Speed & Accuracy Drill (${examName}):\n` +
        `1. Rapid-fire practice session covering high-weightage topics.\n` +
        `2. Target: Complete all ${totalQ} questions with maximum accuracy in ${duration} minutes.\n` +
        `3. Instant diagnostic breakdown of weak areas and solution walkthroughs.`
      );
    } else {
      setMetaDescription(
        `Official Examination Blueprint & Guidelines (${examName}${subName ? ` - ${subName}` : ''}):\n` +
        `1. Structure: Comprehensive ${totalQ}-question assessment covering official syllabus standards.\n` +
        `2. Duration: ${duration} minutes timer with automatic submission upon completion.\n` +
        `3. Marking Scheme: +${posMarks} marks for correct responses; ${negMarks > 0 ? `-${negMarks} penalty` : 'NO negative marking'}.\n` +
        `4. Real-time CBT interface with Question Palette, Review Flagging, and All-India Percentile analysis.`
      );
    }
  };

  // Submit Manual Content
  const handleSubmitManualContent = () => {
    if (!metaTitle.trim()) {
      alert('Please enter a title for your content.');
      return;
    }

    const targetSubject = availableSubjects.find(s => s._id === selectedSubjectId);
    const targetChapter = availableChapters.find((c: any) => c._id === selectedChapterId);
    const targetTopic = availableTopics.find((t: any) => t._id === selectedTopicId);

    const effectiveDesc = metaDescription.trim() || `Official Examination Paper & Instructions (${activeExam?.name || 'Competitive Examination'}${targetSubject ? ` - ${targetSubject.name}` : ''}): Strictly adheres to latest exam syllabus with step-by-step solutions and All-India percentile rank.`;

    const manualPackage: any = {
      batchId: currentBatchId,
      fileName: 'manual_created_content.json',
      contentType,
      subType,
      hierarchy: {
        categoryId: selectedCategoryId,
        categoryName: activeCategory?.name || '',
        groupId: selectedGroupId,
        groupName: activeGroup?.name || '',
        examId: selectedExamId,
        examName: activeExam?.name || '',
        subjectId: selectedSubjectId,
        subjectName: targetSubject?.name || '',
        chapterId: selectedChapterId,
        chapterName: targetChapter?.name || '',
        topicId: selectedTopicId,
        topicName: targetTopic?.name || ''
      },
      testMeta: {
        title: metaTitle,
        description: effectiveDesc,
        durationMinutes: metaDuration,
        totalMarks: metaTotalMarks,
        positiveMarks: metaPositiveMarks,
        negativeMarks: metaNegativeMarks,
        difficulty: metaDifficulty,
        mode: metaMode,
        isFree: metaIsFree,
        year: metaYear,
        shift: metaShift
      },
      mode: metaMode,
      year: metaYear,
      shift: metaShift,
      notesContent: noteContentMarkdown,
      pdfUrl: notePdfUrl,
      examPattern: examPatternText,
      sections: [
        {
          id: 'sec_main',
          name: targetSubject?.name || 'Section 1',
          subjectId: selectedSubjectId,
          positiveMarks: metaPositiveMarks,
          negativeMarks: metaNegativeMarks,
          questions: manualQuestions.map((q, qIdx) => ({
            ...q,
            clientTempId: `q_manual_${qIdx}`,
            isValid: Boolean(q.questionText.trim()),
            subjectName: targetSubject?.name || 'General'
          }))
        }
      ]
    };

    ingestMutation.mutate([manualPackage]);
  };

  // JSON File Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const parsedPackages: any[] = [];
    let filesProcessed = 0;

    const targetExam = activeExam || allExamsList.find((e: any) => e._id === selectedExamId);
    const targetCategory = activeCategory || categories.find((c: any) => c._id === selectedCategoryId);
    const targetSubject = availableSubjects.find(s => s._id === selectedSubjectId);
    const targetChapter = availableChapters.find((c: any) => c._id === selectedChapterId);
    const targetTopic = availableTopics.find((t: any) => t._id === selectedTopicId);

    const manualContext = {
      categoryId: selectedCategoryId || targetExam?.categoryId || '',
      categoryName: targetCategory?.name || '',
      groupId: selectedGroupId || targetExam?.groupId || '',
      groupName: activeGroup?.name || '',
      examId: selectedExamId || targetExam?._id || '',
      examName: targetExam?.name || '',
      subjectId: selectedSubjectId || '',
      subjectName: targetSubject?.name || '',
      chapterId: selectedChapterId || '',
      chapterName: targetChapter?.name || '',
      topicId: selectedTopicId || '',
      topicName: targetTopic?.name || '',
      contentType,
      subType,
      title: metaTitle,
      description: metaDescription.trim() || `Official Examination Paper & Instructions (${targetExam?.name || activeExam?.name || 'Competitive Examination'}${targetSubject ? ` - ${targetSubject.name}` : ''}): Strictly adheres to latest exam syllabus with step-by-step solutions and All-India percentile rank.`,
      durationMinutes: metaDuration,
      totalMarks: metaTotalMarks,
      positiveMarks: metaPositiveMarks,
      negativeMarks: metaNegativeMarks,
      difficulty: metaDifficulty,
      mode: metaMode,
      isFree: metaIsFree,
      year: metaYear,
      shift: metaShift
    };

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const canonical = detectAndNormalizeAnyContent(content, file.name, manualContext, allExamsList);
          canonical.contentType = contentType;
          canonical.subType = subType;
          (canonical as any).mode = metaMode;
          if (canonical.testMeta) {
            (canonical.testMeta as any).mode = metaMode;
            if (metaDuration) canonical.testMeta.durationMinutes = metaDuration;
            if (metaTotalMarks) canonical.testMeta.totalMarks = metaTotalMarks;
            if (metaPositiveMarks !== undefined) canonical.testMeta.positiveMarks = metaPositiveMarks;
            if (metaNegativeMarks !== undefined) canonical.testMeta.negativeMarks = metaNegativeMarks;
          }
          if (metaDuration) canonical.durationMinutes = metaDuration;
          if (metaTotalMarks) canonical.totalMarks = metaTotalMarks;
          if (metaPositiveMarks !== undefined) canonical.positiveMarks = metaPositiveMarks;
          if (metaNegativeMarks !== undefined) canonical.negativeMarks = metaNegativeMarks;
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
              alert('Could not parse any valid questions from the uploaded file(s). Please verify the format (JSON, CSV, or Text Paper).');
              setIsUploading(false);
            }
          }
        }
      };
      reader.readAsText(file);
    });
  };

  // Paste Content Ingest Handler (Auto-detects JSON, CSV, or Raw Text Exam Paper)
  const handlePasteIngest = () => {
    if (!pastedJsonText.trim()) {
      alert('Please paste questions in JSON, CSV, or Text format.');
      return;
    }

    try {
      const targetExam = activeExam || allExamsList.find((e: any) => e._id === selectedExamId);
      const targetCategory = activeCategory || categories.find((c: any) => c._id === selectedCategoryId);
      const targetSubject = availableSubjects.find(s => s._id === selectedSubjectId);
      const targetChapter = availableChapters.find((c: any) => c._id === selectedChapterId);
      const targetTopic = availableTopics.find((t: any) => t._id === selectedTopicId);

      const manualContext = {
        categoryId: selectedCategoryId || targetExam?.categoryId || '',
        categoryName: targetCategory?.name || '',
        groupId: selectedGroupId || targetExam?.groupId || '',
        groupName: activeGroup?.name || '',
        examId: selectedExamId || targetExam?._id || '',
        examName: targetExam?.name || '',
        subjectId: selectedSubjectId || '',
        subjectName: targetSubject?.name || '',
        chapterId: selectedChapterId || '',
        chapterName: targetChapter?.name || '',
        topicId: selectedTopicId || '',
        topicName: targetTopic?.name || '',
        contentType,
        subType,
        title: metaTitle,
        description: metaDescription.trim() || `Official Examination Paper & Instructions (${targetExam?.name || activeExam?.name || 'Competitive Examination'}${targetSubject ? ` - ${targetSubject.name}` : ''}): Strictly adheres to latest exam syllabus with step-by-step solutions and All-India percentile rank.`,
        durationMinutes: metaDuration,
        totalMarks: metaTotalMarks,
        positiveMarks: metaPositiveMarks,
        negativeMarks: metaNegativeMarks,
        difficulty: metaDifficulty,
        mode: metaMode,
        isFree: metaIsFree,
        year: metaYear,
        shift: metaShift
      };

      const canonical = detectAndNormalizeAnyContent(pastedJsonText, 'pasted_exam_content.txt', manualContext, allExamsList);
      canonical.contentType = contentType;
      canonical.subType = subType;
      (canonical as any).mode = metaMode;
      if (canonical.testMeta) {
        (canonical.testMeta as any).mode = metaMode;
        if (metaDuration) canonical.testMeta.durationMinutes = metaDuration;
        if (metaTotalMarks) canonical.testMeta.totalMarks = metaTotalMarks;
        if (metaPositiveMarks !== undefined) canonical.testMeta.positiveMarks = metaPositiveMarks;
        if (metaNegativeMarks !== undefined) canonical.testMeta.negativeMarks = metaNegativeMarks;
      }
      if (metaDuration) canonical.durationMinutes = metaDuration;
      if (metaTotalMarks) canonical.totalMarks = metaTotalMarks;
      if (metaPositiveMarks !== undefined) canonical.positiveMarks = metaPositiveMarks;
      if (metaNegativeMarks !== undefined) canonical.negativeMarks = metaNegativeMarks;
      if (manualContext.examId) {
        canonical.hierarchy.examId = manualContext.examId;
        canonical.hierarchyContext.examId = manualContext.examId;
      }
      if (manualContext.categoryId) {
        canonical.hierarchy.categoryId = manualContext.categoryId;
        canonical.hierarchyContext.categoryId = manualContext.categoryId;
      }

      setIsUploading(true);
      ingestMutation.mutate([canonical]);
      setPasteModalOpen(false);
      setPastedJsonText('');
    } catch (err: any) {
      alert(`Parsing failed: ${err.message}. Please check your question format.`);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      
      {/* ── HEADER & STEPPER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            ENTERPRISE CONTENT PUBLISHING PIPELINE
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            Central Content Publisher Wizard
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            100% Dynamic Publishing Pipeline: Target Scope ➔ Content Type ➔ Metadata ➔ Ingestion & Validation ➔ Student Preview ➔ Instant Release.
          </p>
        </div>

        {/* 6-Step Stepper Navigation */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 text-[11px] overflow-x-auto no-scrollbar">
          {[
            { step: 1, label: '1. Target Scope' },
            { step: 2, label: '2. Content Type' },
            { step: 3, label: '3. Metadata' },
            { step: 4, label: '4. Source' },
            { step: 5, label: '5. Preview' },
            { step: 6, label: '6. Release' },
          ].map(s => (
            <button
              key={s.step}
              onClick={() => setCurrentStep(s.step as any)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                currentStep === s.step
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
                  : currentStep > s.step
                    ? 'text-emerald-400 hover:text-emerald-300'
                    : 'text-slate-400 hover:text-white'
              }`}
            >
              {currentStep > s.step && <Check className="w-3 h-3 text-emerald-400" />}
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STEP 1: TARGET SCOPE (Domain ➔ Category ➔ Group ➔ State ➔ Exam)
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 1 && (
        <Card className="p-6 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-brand-400" />
                Step 1: Select Target Academic / Recruitment Scope
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Target entities are stored in MongoDB. If any Category, State, Exam, or Subject does not exist, create it inline without leaving!
              </p>
            </div>
            <Button
              onClick={() => setCurrentStep(2)}
              disabled={!selectedExamId && !selectedCategoryId}
              className="px-5 py-2 text-xs font-bold"
            >
              <span>Next: Content Type</span>
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          {/* Domain Tabs Filter */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300">Filter By Academic Domain:</label>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: 'all', label: 'All Domains' },
                { id: 'school', label: 'School (9th-12th & Boards)' },
                { id: 'college', label: 'College & Degrees' },
                { id: 'central', label: 'Central Govt (SSC & Railways)' },
                { id: 'banking', label: 'Banking & Insurance' },
                { id: 'police', label: 'Police & Defence' },
                { id: 'state', label: 'State PSC & Govt' },
                { id: 'teaching', label: 'Teacher Eligibility (TET)' },
              ].map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDomain(d.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all border cursor-pointer ${
                    selectedDomain === d.id
                      ? 'bg-brand-600/20 text-brand-400 border-brand-500 font-black'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-800/80">
            {/* 1. Category Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300">Category *</label>
                <button
                  type="button"
                  onClick={() => { setInlineModalType('category'); setInlineType('central'); }}
                  className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> + New Category
                </button>
              </div>
              <select
                value={selectedCategoryId}
                onChange={(e) => {
                  setSelectedCategoryId(e.target.value);
                  setSelectedGroupId('');
                  setSelectedExamId('');
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
              >
                <option value="">-- Choose Category --</option>
                {filteredCategories.map((c: any) => (
                  <option key={c._id || c.id} value={c._id || c.id}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. State Selector (Optional) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300">State / Region (Optional)</label>
                <button
                  type="button"
                  onClick={() => setInlineModalType('state')}
                  className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> + New State
                </button>
              </div>
              <select
                value={selectedStateId}
                onChange={(e) => setSelectedStateId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
              >
                <option value="">-- National / All India --</option>
                {states.map((st: any) => (
                  <option key={st._id} value={st._id}>
                    {st.name} ({st.code})
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Subcategory / Group Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300">Subcategory / Group</label>
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedCategoryId) { alert('Select a category first.'); return; }
                    setInlineModalType('group');
                  }}
                  className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> + New Group
                </button>
              </div>
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                disabled={!selectedCategoryId}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none disabled:opacity-50"
              >
                <option value="">-- General Group --</option>
                {availableGroups.map((g: any) => (
                  <option key={g._id || g.id} value={g._id || g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Target Exam Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300">Target Examination *</label>
                <button
                  type="button"
                  onClick={() => setInlineModalType('exam')}
                  className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> + New Exam
                </button>
              </div>
              <select
                value={selectedExamId}
                onChange={(e) => {
                  setSelectedExamId(e.target.value);
                  const found = allExamsList.find(ex => (ex._id || ex.id) === e.target.value);
                  if (found) {
                    if (found.categoryId) setSelectedCategoryId(found.categoryId);
                    if (found.groupId) setSelectedGroupId(found.groupId);
                    if (found.stateId) setSelectedStateId(found.stateId?._id || found.stateId);
                    if (found.subjectIds?.length) setSelectedSubjectId(found.subjectIds[0]);
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
              >
                <option value="">-- Select Examination --</option>
                {displayExams.map((ex: any) => (
                  <option key={ex._id || ex.id} value={ex._id || ex.id}>
                    {ex.name} ({ex.conductingBody || 'Board'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Active Summary Card */}
          {activeExam && (
            <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-brand-500 text-white font-black">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-white text-sm">{activeExam.name}</h3>
                  <p className="text-slate-400 text-[11px]">
                    Board: <strong className="text-slate-300">{activeExam.conductingBody}</strong> • Duration: {activeExam.duration || 60} mins • Max Marks: {activeExam.totalMarks || 200}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success">Active Target</Badge>
                <Button onClick={() => setCurrentStep(2)} className="px-4 py-1.5 text-xs font-bold">
                  Continue to Content Type ➔
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 2: CONTENT TYPE (Mock Test, Practice, Notes, Syllabus, etc.)
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 2 && (
        <Card className="p-6 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-400" />
                Step 2: Select Content Type to Publish
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select the format of the assessment or learning material for <strong className="text-white">{activeExam?.name || 'Selected Goal'}</strong>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setCurrentStep(1)} className="px-3 py-1.5 text-xs">
                Back
              </Button>
              <Button onClick={() => setCurrentStep(3)} className="px-5 py-1.5 text-xs font-bold">
                Next: Metadata ➔
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'mock_test', title: 'Full Mock Test', desc: 'Full length timed CBT model exam strictly as per official notification pattern.', icon: <FileText className="w-5 h-5 text-blue-400" /> },
              { id: 'practice', title: 'Practice Set', desc: 'Chapter or multi-subject drills with instant explanations and self-paced navigation.', icon: <Target className="w-5 h-5 text-emerald-400" /> },
              { id: 'topic_drill', title: 'Topic Drill', desc: 'Laser-focused micro-test targeted to a specific concept or chapter topic.', icon: <Zap className="w-5 h-5 text-amber-400" /> },
              { id: 'pyq', title: 'Previous Year (PYQ)', desc: 'Official real exam papers from 2020-2025 with answer keys and solutions.', icon: <Clock className="w-5 h-5 text-purple-400" /> },
              { id: 'notes', title: 'Study Notes & Capsules', desc: 'High-yield revision notes, formula sheets, PDF capsules, and summaries.', icon: <BookOpen className="w-5 h-5 text-rose-400" /> },
              { id: 'syllabus', title: 'Official Syllabus', desc: 'Comprehensive CBT syllabus breakdown, chapter weightage, and marking blueprint.', icon: <FolderTree className="w-5 h-5 text-indigo-400" /> },
              { id: 'quiz', title: 'Daily Speed Quiz', desc: '10-question timed speed challenge published daily for continuous ranking.', icon: <Sparkles className="w-5 h-5 text-cyan-400" /> },
              { id: 'live_test', title: 'Live Arena Test', desc: 'All-India/State live scheduled test window with real-time rank leaderboard.', icon: <ShieldCheck className="w-5 h-5 text-orange-400" /> },
            ].map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setContentType(item.id as ContentType);
                  if (item.id === 'mock_test') setSubType('full_mock');
                  else if (item.id === 'practice') setSubType('practice_set');
                  else if (item.id === 'topic_drill') setSubType('topic_drill');
                  else if (item.id === 'notes') setSubType('revision_notes');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                  contentType === item.id
                    ? 'bg-brand-600/20 border-brand-500 ring-2 ring-brand-500/40 shadow-xl'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    {item.icon}
                  </div>
                  {contentType === item.id && (
                    <Badge variant="brand">Selected</Badge>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">{item.title}</h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 3: DYNAMIC METADATA (Conditionally Adapts per Content Type)
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 3 && (
        <Card className="p-6 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-brand-400" />
                Step 3: Dynamic Metadata ({contentType.replace('_', ' ').toUpperCase()})
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Parameters dynamically tailor CBT execution, scoring models, and user display based on content type.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setCurrentStep(2)} className="px-3 py-1.5 text-xs">
                Back
              </Button>
              <Button onClick={() => setCurrentStep(4)} className="px-5 py-1.5 text-xs font-bold">
                Next: Content Source ➔
              </Button>
            </div>
          </div>

          {/* Common Title & Instructions */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Title *</label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder={
                  contentType === 'notes' ? 'e.g. Real Numbers & Polynomials Formula Capsule' :
                  contentType === 'pyq' ? `e.g. ${activeExam?.name || 'Official Exam'} ${metaYear} Previous Year Paper (${metaShift})` :
                  contentType === 'mock_test' && selectedSubjectId ? `e.g. ${availableSubjects.find(s => s._id === selectedSubjectId)?.name || 'Subject'} Sectional Mock Test 01` :
                  'e.g. Full Mock Test 01 (Official 2026 Blueprint)'
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
              />
            </div>
            
            <div className="space-y-2 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-brand-400" />
                  Description / Candidate Instructions (Optional — Auto-Generates if left empty)
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerateInstructions('standard')}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-brand-500/20 text-brand-300 hover:bg-brand-500/30 rounded-lg border border-brand-500/30 transition-colors flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-brand-400" /> Auto-Blueprint
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerateInstructions('bilingual')}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 rounded-lg border border-emerald-500/30 transition-colors"
                  >
                    🇮🇳 Bilingual (Hindi+Eng)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerateInstructions('sectional')}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 rounded-lg border border-indigo-500/30 transition-colors"
                  >
                    Sectional
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerateInstructions('drill')}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 rounded-lg border border-amber-500/30 transition-colors"
                  >
                    Speed Drill
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Candidate instructions shown before exam starts... Click any preset above or leave empty for auto-generation."
                className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none resize-y leading-relaxed font-mono"
              />
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-brand-400" />
                Leaving this empty will automatically bind the verified examination rules and marking criteria upon upload.
              </p>
            </div>
          </div>

          {/* Subject / Chapter / Topic Selector (Dynamic per Content Type) */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-brand-400" />
                <span className="text-xs font-black text-white uppercase tracking-wider">
                  {contentType === 'mock_test'
                    ? 'Target Subject Scope (Full Mock vs Sectional)'
                    : contentType === 'pyq'
                    ? 'Target Subject & Paper Details'
                    : contentType === 'notes'
                    ? 'Subject & Chapter Context (Notes)'
                    : contentType === 'syllabus'
                    ? 'Subject Scope (Optional)'
                    : 'Subject, Chapter & Topic Drill Mapping *'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">
                {contentType === 'mock_test'
                  ? 'Leave Subject blank for Full Mock across all subjects, or select for Sectional Mock'
                  : contentType === 'pyq'
                  ? 'Select subject for sectional PYQ or leave blank for full official paper'
                  : 'Hierarchy automatically binds to student practice drills & progress analytics'}
              </span>
            </div>

            <div className={`grid grid-cols-1 ${['practice', 'topic_drill', 'notes'].includes(contentType) ? 'sm:grid-cols-3' : contentType === 'pyq' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
              {/* Subject Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300">
                    Subject {['practice', 'topic_drill', 'notes'].includes(contentType) ? '*' : '(Optional)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setInlineModalType('subject')}
                    className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> + New Subject
                  </button>
                </div>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    setSelectedSubjectId(e.target.value);
                    setSelectedChapterId('');
                    setSelectedTopicId('');
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="">
                    {contentType === 'mock_test'
                      ? '-- All Subjects / Full Syllabus Mock (All Sections) --'
                      : contentType === 'pyq'
                      ? '-- All Subjects / Full Paper Simulation --'
                      : contentType === 'syllabus'
                      ? '-- All Subjects (Comprehensive CBT Blueprint) --'
                      : '-- Choose Subject * --'}
                  </option>
                  {availableSubjects.map((s: any) => (
                    <option key={s._id || s.id} value={s._id || s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {contentType === 'mock_test' && (
                  <p className="text-[10px] text-slate-400">
                    {selectedSubjectId
                      ? `Targeting sectional mock specifically for ${availableSubjects.find(s => s._id === selectedSubjectId)?.name || 'selected subject'}`
                      : 'Default: Candidates test across all exam subjects with full sectional blueprints'}
                  </p>
                )}
              </div>

              {/* PYQ Year and Shift */}
              {contentType === 'pyq' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Exam Year *</label>
                    <select
                      value={metaYear}
                      onChange={(e) => setMetaYear(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                    >
                      {[2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015].map(yr => (
                        <option key={yr} value={yr}>{yr} Official Paper</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Shift / Session</label>
                    <input
                      type="text"
                      value={metaShift}
                      onChange={(e) => setMetaShift(e.target.value)}
                      placeholder="e.g. Shift 1, Morning Shift, 12 Sept Shift 2"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {/* Chapter Selector (For Practice, Topic Drill, Notes) */}
              {['practice', 'topic_drill', 'notes'].includes(contentType) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300">
                      Chapter {contentType === 'topic_drill' ? '*' : '(Optional)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedSubjectId) { alert('Choose a subject first.'); return; }
                        setInlineModalType('chapter');
                      }}
                      className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> + New Chapter
                    </button>
                  </div>
                  <select
                    value={selectedChapterId}
                    onChange={(e) => {
                      setSelectedChapterId(e.target.value);
                      setSelectedTopicId('');
                    }}
                    disabled={!selectedSubjectId}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none disabled:opacity-50"
                  >
                    <option value="">-- Choose Chapter --</option>
                    {availableChapters.map((c: any) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Topic Selector (For Practice, Topic Drill, Notes) */}
              {['practice', 'topic_drill', 'notes'].includes(contentType) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300">
                      Topic {contentType === 'topic_drill' ? '*' : '(Optional)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedChapterId) { alert('Choose a chapter first.'); return; }
                        setInlineModalType('topic');
                      }}
                      className="text-[11px] text-brand-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> + New Topic
                    </button>
                  </div>
                  <select
                    value={selectedTopicId}
                    onChange={(e) => setSelectedTopicId(e.target.value)}
                    disabled={!selectedChapterId}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none disabled:opacity-50"
                  >
                    <option value="">-- Choose Topic --</option>
                    {availableTopics.map((t: any) => (
                      <option key={t._id} value={t._id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Test Specific Fields (Mock Tests, PYQ, Quiz, Live Arena) */}
          {['mock_test', 'pyq', 'quiz', 'live_test', 'practice', 'topic_drill'].includes(contentType) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Duration (Minutes)</label>
                <input
                  type="number"
                  value={metaDuration}
                  onChange={(e) => setMetaDuration(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Total Marks</label>
                <input
                  type="number"
                  value={metaTotalMarks}
                  onChange={(e) => setMetaTotalMarks(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Positive Marks (+ve)</label>
                <input
                  type="number"
                  step="0.25"
                  value={metaPositiveMarks}
                  onChange={(e) => setMetaPositiveMarks(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300">Negative Marks (-ve)</label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setMetaNegativeMarks(0)}
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold transition-colors ${metaNegativeMarks === 0 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                      title="Zero negative marking (Class 9/10/11/12 Board Exams)"
                    >
                      0 (Boards)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetaNegativeMarks(0.25)}
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold transition-colors ${metaNegativeMarks === 0.25 ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                    >
                      0.25
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetaNegativeMarks(0.50)}
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold transition-colors ${metaNegativeMarks === 0.50 ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                    >
                      0.50
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  step="0.05"
                  value={metaNegativeMarks}
                  onChange={(e) => setMetaNegativeMarks(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Difficulty</label>
                <select
                  value={metaDifficulty}
                  onChange={(e) => setMetaDifficulty(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="easy">Easy (Foundational)</option>
                  <option value="medium">Medium (Standard Exam)</option>
                  <option value="hard">Hard (Challenger)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Progression Level</label>
                <select
                  value={metaProgressionLevel}
                  onChange={(e) => setMetaProgressionLevel(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="level1">Level 1 (Direct Speed)</option>
                  <option value="level2">Level 2 (Moderate Analytical)</option>
                  <option value="level3">Level 3 (Advanced Tough)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Delivery Format</label>
                <select
                  value={metaMode}
                  onChange={(e) => setMetaMode(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="online_cbt">💻 Online CBT (Computer Based Test)</option>
                  <option value="offline_omr">📝 Offline OMR (Pen & Paper Practice)</option>
                  <option value="hybrid">🔄 Hybrid (CBT + Printable OMR)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Access Type</label>
                <select
                  value={metaIsFree ? 'free' : 'pass'}
                  onChange={(e) => setMetaIsFree(e.target.value === 'free')}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="free">Free for All Candidates</option>
                  <option value="pass">Examlyn Pass Required</option>
                </select>
              </div>

              {contentType === 'live_test' && (
                <div className="space-y-1 col-span-2">
                  <label className="text-xs font-bold text-slate-300">Live Window (Start ➔ End)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="datetime-local"
                      value={liveStartAt}
                      onChange={(e) => setLiveStartAt(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-2 py-1.5 text-xs text-white"
                    />
                    <input
                      type="datetime-local"
                      value={liveEndAt}
                      onChange={(e) => setLiveEndAt(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Notes Specific Fields */}
          {contentType === 'notes' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Material Type</label>
                <select
                  value={noteMaterialType}
                  onChange={(e) => setNoteMaterialType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="revision_notes">Revision Notes</option>
                  <option value="formula_sheet">Formula Sheet</option>
                  <option value="pdf_capsule">PDF Capsule</option>
                  <option value="summary">Chapter Summary</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Read Time (Minutes)</label>
                <input
                  type="number"
                  value={noteReadTime}
                  onChange={(e) => setNoteReadTime(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">PDF Download URL (Optional)</label>
                <input
                  type="url"
                  value={notePdfUrl}
                  onChange={(e) => setNotePdfUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          )}

          {/* Syllabus Specific Fields */}
          {contentType === 'syllabus' && (
            <div className="space-y-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">CBT Exam Pattern & Scoring Scheme</label>
                <textarea
                  rows={3}
                  value={examPatternText}
                  onChange={(e) => setExamPatternText(e.target.value)}
                  placeholder="e.g. 100 Objective questions (1 mark each). No negative marking. 3 Hours duration."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Official Curriculum & Weightage Outline (Markdown)</label>
                <textarea
                  rows={5}
                  value={syllabusOutline}
                  onChange={(e) => setSyllabusOutline(e.target.value)}
                  placeholder="# Official Syllabus&#10;## Section 1: Mathematics..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white font-mono"
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 4: CONTENT SOURCE (Manual Question/Note Builder OR JSON Ingest)
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 4 && (
        <Card className="p-6 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-brand-400" />
                Step 4: Ingest Content Source
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Support Single JSON upload, Bulk JSON upload, or Manual question builder.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setCurrentStep(3)} className="px-3 py-1.5 text-xs">
                Back
              </Button>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
            <button
              type="button"
              onClick={() => setContentSourceMode('upload_json')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                contentSourceMode === 'upload_json'
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'bg-slate-950/60 text-slate-400 hover:text-white'
              }`}
            >
              Upload Any Format (JSON, CSV, Raw Text/Paper)
            </button>
            <button
              type="button"
              onClick={() => setContentSourceMode('manual_builder')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                contentSourceMode === 'manual_builder'
                  ? 'bg-brand-600 text-white shadow-md'
                  : 'bg-slate-950/60 text-slate-400 hover:text-white'
              }`}
            >
              Manual Content Builder ({contentType === 'notes' ? 'Markdown Editor' : 'Question by Question'})
            </button>
          </div>

          {/* MODE A: UNIVERSAL FILE UPLOAD */}
          {contentSourceMode === 'upload_json' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-700 hover:border-brand-500 rounded-3xl p-8 text-center transition-all bg-slate-950/40">
                <UploadCloud className="w-10 h-10 text-brand-400 mx-auto mb-3 animate-bounce" />
                <h3 className="font-bold text-white text-sm">Upload Questions & Papers (Universal Format)</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                  Drag and drop <strong className="text-white">.json</strong>, <strong className="text-white">.csv</strong>, <strong className="text-white">.txt</strong>, or raw paper files. Our Universal Engine auto-detects questions, bilingual text, options (A-E), and solutions.
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <label className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold cursor-pointer transition-colors shadow-sm">
                    Browse File (.json, .csv, .txt)
                    <input
                      type="file"
                      accept=".json,.csv,.txt,.text,.doc,.docx"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <Button
                    variant="secondary"
                    onClick={() => setPasteModalOpen(true)}
                    className="text-xs"
                  >
                    Paste Questions (JSON, CSV, or Text Paper)
                  </Button>
                </div>
              </div>

              {/* Missing Entity Resolution Warning (If detected) */}
              {missingEntities.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                    <AlertCircle className="w-4 h-4" />
                    <span>Missing Hierarchy Entities Detected in JSON</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    The uploaded JSON references entities that do not exist yet in MongoDB. You can create them inline or map them to existing entities:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {missingEntities.map((ent, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
                        <span className="text-slate-400">{ent.type}:</span>
                        <strong className="text-white">{ent.name}</strong>
                        <button
                          type="button"
                          onClick={() => {
                            if (ent.type === 'Subject') {
                              setInlineModalType('subject');
                              setInlineName(ent.name);
                            } else if (ent.type === 'Chapter') {
                              setInlineModalType('chapter');
                              setInlineName(ent.name);
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-brand-600 hover:bg-brand-500 text-white text-[10px] font-bold cursor-pointer"
                        >
                          + Create Inline
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE B: MANUAL BUILDER */}
          {contentSourceMode === 'manual_builder' && (
            <div className="space-y-4">
              {contentType === 'notes' ? (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-300">Study Note Markdown Content *</label>
                  <textarea
                    rows={12}
                    value={noteContentMarkdown}
                    onChange={(e) => setNoteContentMarkdown(e.target.value)}
                    placeholder="# Real Numbers & Polynomials&#10;## Key Theorems&#10;..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-white font-mono leading-relaxed"
                  />
                  <div className="flex justify-end">
                    <Button onClick={handleSubmitManualContent} className="px-5 py-2 text-xs font-bold">
                      Save Note & Proceed to Preview ➔
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">
                      Total Questions in Builder: <strong className="text-white">{manualQuestions.length}</strong>
                    </span>
                    <Button onClick={handleAddManualQuestion} className="px-3 py-1.5 text-xs">
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Question
                    </Button>
                  </div>

                  {manualQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-400">Question #{qIdx + 1}</span>
                        {manualQuestions.length > 1 && (
                          <button
                            onClick={() => setManualQuestions(prev => prev.filter((_, idx) => idx !== qIdx))}
                            className="text-rose-400 hover:text-rose-300 text-xs font-bold"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <textarea
                          rows={2}
                          value={q.questionText}
                          onChange={(e) => handleUpdateManualQuestion(qIdx, 'questionText', e.target.value)}
                          placeholder="Question prompt in English *"
                          className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                        <textarea
                          rows={2}
                          value={q.questionTextHi}
                          onChange={(e) => handleUpdateManualQuestion(qIdx, 'questionTextHi', e.target.value)}
                          placeholder="प्रश्न हिंदी में (वैकल्पिक)"
                          className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                        />
                      </div>

                      {/* Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt: any) => (
                          <div key={opt.id} className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
                            <span className="text-xs font-bold text-slate-400 w-4">{opt.id}.</span>
                            <input
                              type="text"
                              value={opt.text}
                              onChange={(e) => handleUpdateOption(qIdx, opt.id, e.target.value)}
                              placeholder={`Option ${opt.id} text`}
                              className="bg-transparent border-none text-xs text-white focus:outline-none flex-1"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-400 font-bold">Correct Option:</span>
                          <select
                            value={q.correctAnswer}
                            onChange={(e) => handleUpdateManualQuestion(qIdx, 'correctAnswer', e.target.value)}
                            className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white"
                          >
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={q.explanation}
                          onChange={(e) => handleUpdateManualQuestion(qIdx, 'explanation', e.target.value)}
                          placeholder="Explanation / Solution details"
                          className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-end pt-2">
                    <Button onClick={handleSubmitManualContent} className="px-6 py-2 text-xs font-bold">
                      Save Test & Advance to Preview ➔
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 5: PREVIEW & PUBLISH QUEUE (Exact Student Simulation)
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 5 && (
        <Card className="p-6 border border-slate-800 bg-slate-900/70 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-brand-400" />
                Step 5: Preview & Publishing Queue ({stagedPackages.length} Item(s))
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Inspect questions and verify student-facing simulation before pushing to production.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setCurrentStep(4)} className="px-3 py-1.5 text-xs">
                Back to Ingestion
              </Button>
              {stagedPackages.length > 1 && (
                <Button
                  onClick={() => publishBatchMutation.mutate(stagedPackages.map((p: any) => p._id))}
                  disabled={publishBatchMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-lg shadow-emerald-900/30"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Publish All ({stagedPackages.length} Packages)</span>
                </Button>
              )}
            </div>
          </div>

          {stagedPackages.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs">No staged packages in this batch. Upload or create content first.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stagedPackages.map((pkg: any) => {
                const totalQs = pkg.validationSummary?.totalQuestions || (pkg.sections || []).flatMap((s: any) => s.questions || []).length || 0;
                const validQs = pkg.validationSummary?.validQuestions || 0;
                const invalidQs = pkg.validationSummary?.invalidQuestions || 0;
                const isAllValid = totalQs > 0 && invalidQs === 0;

                return (
                  <div key={pkg._id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="brand">{pkg.contentType?.toUpperCase()}</Badge>
                          <h3 className="font-bold text-white text-sm">{pkg.testMeta?.title}</h3>
                          {isAllValid ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                              ✓ {totalQs} Qs Ready
                            </span>
                          ) : invalidQs > 0 ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-bold border border-rose-500/30">
                              ⚠ {invalidQs} Issue(s)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold">
                              {totalQs} Qs
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Exam: <strong className="text-slate-300">{pkg.hierarchy?.examName || 'Assigned'}</strong> • 
                          Subject: <strong className="text-slate-300">{pkg.hierarchy?.subjectName || 'General'}</strong> • 
                          Duration: {pkg.testMeta?.durationMinutes ?? 60}m • Marks: {pkg.testMeta?.totalMarks ?? 100} • 
                          Scoring: <span className="text-emerald-400">+{pkg.testMeta?.positiveMarks ?? 2}</span> / <span className="text-rose-400">{Number(pkg.testMeta?.negativeMarks) === 0 ? '0 (No Negative)' : `-${pkg.testMeta?.negativeMarks ?? 0.50}`}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setPreviewPkg(pkg);
                            setIsPreviewOpen(true);
                          }}
                          className="px-3 py-1.5 text-xs flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Student Preview</span>
                        </Button>

                        <Button
                          onClick={() => publishSingleMutation.mutate(pkg._id)}
                          disabled={publishSingleMutation.isPending}
                          className="px-4 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1"
                        >
                          <Rocket className="w-3.5 h-3.5" />
                          <span>Publish Now</span>
                        </Button>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Delete this staged package from batch?')) {
                              deleteStagedMutation.mutate(pkg._id);
                            }
                          }}
                          className="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Remove package"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 6: CONFIRMATION & LIVE VERIFICATION
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 6 && (
        <Card className="p-8 border border-slate-800 bg-slate-900/90 rounded-3xl text-center space-y-6 max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto animate-pulse">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <h2 className="text-xl font-black text-white">Content Published Successfully!</h2>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Your content has been committed to MongoDB Atlas and published to public APIs. All cache tags have been purged immediately.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Target Exam:</span>
              <strong className="text-white">{activeExam?.name || 'Selected Examination'}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Content Type:</span>
              <Badge variant="brand">{contentType.toUpperCase()}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Status:</span>
              <Badge variant="success">LIVE ON PUBLIC PLATFORM</Badge>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => navigate('/mock-tests')}
              className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>Manage / Delete in Mock Tests</span>
            </button>

            <a
              href={`${studentPortalUrl}/user/tests?exam=${selectedExamId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <span>Verify in Student Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <Button
              variant="secondary"
              onClick={() => {
                setCurrentStep(1);
                setMetaTitle('');
                setMetaDescription('');
                setCurrentBatchId(`batch_${Date.now()}`);
                setPublishedResult(null);
              }}
              className="px-5 py-2 text-xs"
            >
              Publish Another Content Item
            </Button>
          </div>
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          INLINE ENTITY CREATION MODALS
      ───────────────────────────────────────────────────────────── */}
      {/* 1. Create State Modal */}
      <Modal
        isOpen={inlineModalType === 'state'}
        onClose={() => setInlineModalType(null)}
        title="Create New State / Region"
      >
        <div className="space-y-4">
          <Input
            label="State / Region Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. Rajasthan, Haryana, Maharashtra"
          />
          <Input
            label="State Code (2 Letters) *"
            value={inlineCode}
            onChange={(e) => setInlineCode(e.target.value.toUpperCase())}
            placeholder="e.g. RJ, HR, MH"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createStateMutation.mutate({ name: inlineName, code: inlineCode, type: 'State' })}
              disabled={!inlineName.trim() || !inlineCode.trim()}
            >
              Save State
            </Button>
          </div>
        </div>
      </Modal>

      {/* 2. Create Category Modal */}
      <Modal
        isOpen={inlineModalType === 'category'}
        onClose={() => setInlineModalType(null)}
        title="Create New Academic Category"
      >
        <div className="space-y-4">
          <Input
            label="Category Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. State Police Exams, Technical Diplomas"
          />
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Category Type</label>
            <select
              value={inlineType}
              onChange={(e) => setInlineType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="central">Central Govt</option>
              <option value="state">State PSC / Govt</option>
              <option value="police">Police & Defence</option>
              <option value="banking">Banking & Insurance</option>
              <option value="schooling">School Education</option>
              <option value="college">College & Degrees</option>
              <option value="teaching">Teaching / TET</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createCategoryMutation.mutate({ name: inlineName, type: inlineType, icon: 'Folder' })}
              disabled={!inlineName.trim()}
            >
              Save Category
            </Button>
          </div>
        </div>
      </Modal>

      {/* 3. Create Group Modal */}
      <Modal
        isOpen={inlineModalType === 'group'}
        onClose={() => setInlineModalType(null)}
        title="Create New Preparation Group"
      >
        <div className="space-y-4">
          <Input
            label="Group / Subcategory Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. Rajasthan Police Department, SSC Graduate Level"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createGroupMutation.mutate({ name: inlineName, categoryId: selectedCategoryId })}
              disabled={!inlineName.trim()}
            >
              Save Group
            </Button>
          </div>
        </div>
      </Modal>

      {/* 4. Create Exam Modal */}
      <Modal
        isOpen={inlineModalType === 'exam'}
        onClose={() => setInlineModalType(null)}
        title="Create New Target Examination"
      >
        <div className="space-y-4">
          <Input
            label="Examination Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. Rajasthan Police Constable 2026, BSEB 10th Matric"
          />
          <Input
            label="Conducting Body / Board *"
            value={inlineConductingBody}
            onChange={(e) => setInlineConductingBody(e.target.value)}
            placeholder="e.g. Rajasthan Police Recruitment Board, CBSE"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createExamMutation.mutate({
                name: inlineName,
                conductingBody: inlineConductingBody,
                categoryIds: selectedCategoryId ? [selectedCategoryId] : [],
                stateId: selectedStateId || null,
                groupId: selectedGroupId || null,
                duration: metaDuration || 60,
                totalMarks: metaTotalMarks || 100,
                positiveMarks: metaPositiveMarks !== undefined ? metaPositiveMarks : 2,
                negativeMarks: metaNegativeMarks !== undefined ? metaNegativeMarks : 0.50
              })}
              disabled={!inlineName.trim() || !inlineConductingBody.trim()}
            >
              Save & Select Exam
            </Button>
          </div>
        </div>
      </Modal>

      {/* 5. Create Subject Modal */}
      <Modal
        isOpen={inlineModalType === 'subject'}
        onClose={() => setInlineModalType(null)}
        title="Create New Subject"
      >
        <div className="space-y-4">
          <Input
            label="Subject Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. Rajasthan General Knowledge, Mathematics"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createSubjectMutation.mutate({ name: inlineName, icon: 'BookOpen' })}
              disabled={!inlineName.trim()}
            >
              Save Subject
            </Button>
          </div>
        </div>
      </Modal>

      {/* 6. Create Chapter Modal */}
      <Modal
        isOpen={inlineModalType === 'chapter'}
        onClose={() => setInlineModalType(null)}
        title="Create New Chapter"
      >
        <div className="space-y-4">
          <Input
            label="Chapter Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. Historical Heritage of Rajasthan, Real Numbers"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createChapterMutation.mutate({ name: inlineName, subjectId: selectedSubjectId })}
              disabled={!inlineName.trim()}
            >
              Save Chapter
            </Button>
          </div>
        </div>
      </Modal>

      {/* 7. Create Topic Modal */}
      <Modal
        isOpen={inlineModalType === 'topic'}
        onClose={() => setInlineModalType(null)}
        title="Create New Topic"
      >
        <div className="space-y-4">
          <Input
            label="Topic Name *"
            value={inlineName}
            onChange={(e) => setInlineName(e.target.value)}
            placeholder="e.g. Forts & Palaces, Euclid Division Lemma"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInlineModalType(null)}>Cancel</Button>
            <Button
              onClick={() => createTopicMutation.mutate({ name: inlineName, chapterId: selectedChapterId, subjectId: selectedSubjectId })}
              disabled={!inlineName.trim()}
            >
              Save Topic
            </Button>
          </div>
        </div>
      </Modal>

      {/* 8. Universal Paste Questions Modal */}
      <Modal
        isOpen={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        title="Paste Questions / Exam Paper (JSON, CSV, or Raw Text)"
      >
        <div className="space-y-4 max-w-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-400">
              Paste questions in any format. Our engine auto-detects JSON, CSV spreadsheet, or text question papers (e.g. Q1, options A-D, Answer).
            </p>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPastedJsonText(JSON.stringify([
                    {
                      "question": "What is the capital of Rajasthan?",
                      "question_hi": "राजस्थान की राजधानी क्या है?",
                      "options": [
                        { "id": "A", "text": "Jaipur", "text_hi": "जयपुर" },
                        { "id": "B", "text": "Jodhpur", "text_hi": "जोधपुर" },
                        { "id": "C", "text": "Udaipur", "text_hi": "उदयपुर" },
                        { "id": "D", "text": "Kota", "text_hi": "कोटा" }
                      ],
                      "correct_option": "A",
                      "explanation": "Jaipur is the state capital and known as the Pink City.",
                      "explanation_hi": "जयपुर राजस्थान की राजधानी है और इसे गुलाबी नगरी भी कहा जाता है।"
                    }
                  ], null, 2));
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-brand-400 text-[11px] font-bold transition-colors cursor-pointer"
              >
                + JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setPastedJsonText(`Question,Option A,Option B,Option C,Option D,Correct Answer,Explanation\n"Which river flows through Kota, Rajasthan?","Banas","Chambal","Luni","Mahi","B","Chambal river flows through Kota city."\n"What is the capital of Bihar?","Patna","Gaya","Muzaffarpur","Bhagalpur","A","Patna is the capital of Bihar state."`);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[11px] font-bold transition-colors cursor-pointer"
              >
                + CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setPastedJsonText(`1. What is the real number representation of Pi?\nA) Rational\nB) Irrational\nC) Whole Number\nD) Negative Integer\nAnswer: B\nExplanation: Pi is an irrational number because it cannot be written as a simple fraction.\n\n2. Solve the quadratic equation x^2 - 5x + 6 = 0:\nA) x = 2, 3\nB) x = -2, -3\nC) x = 1, 6\nD) x = 0, 5\nAnswer: A\nExplanation: Factoring gives (x-2)(x-3) = 0, hence x = 2 and 3.`);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-[11px] font-bold transition-colors cursor-pointer"
              >
                + Text Paper
              </button>
              {pastedJsonText && (
                <button
                  type="button"
                  onClick={() => setPastedJsonText('')}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <textarea
              rows={14}
              value={pastedJsonText}
              onChange={(e) => setPastedJsonText(e.target.value)}
              placeholder={`Paste any format:\n\n• JSON Array: [{ "question": "...", "options": [...] }]\n• CSV: Question,Option A,Option B,Option C,Option D,Correct Answer\n• Raw Paper:\n1. Question prompt...\nA) Option A\nB) Option B\nC) Option C\nD) Option D\nAnswer: B\nExplanation: Detailed solution...`}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-mono leading-relaxed focus:border-brand-500 focus:outline-none scrollbar-thin"
            />
            {pastedJsonText && (
              <div className="absolute bottom-3 right-3 text-[10px] text-slate-500 font-mono pointer-events-none">
                {pastedJsonText.length} chars
              </div>
            )}
          </div>

          {/* Real-time Format Detection Helper */}
          {pastedJsonText.trim() && (() => {
            const trimmed = pastedJsonText.trim();
            const isJson = trimmed.startsWith('[') || trimmed.startsWith('{');
            const isCsv = !isJson && trimmed.includes(',') && /question|option/i.test(trimmed.split('\n')[0]);
            const formatName = isJson ? 'JSON' : (isCsv ? 'CSV Spreadsheet' : 'Raw Text Exam Paper');

            return (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-400">
                <span className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Detected Format: {formatName}
                </span>
                <span className="text-[11px] text-emerald-300">Ready to normalize & ingest</span>
              </div>
            );
          })()}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <Button variant="secondary" onClick={() => setPasteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handlePasteIngest}
              disabled={!pastedJsonText.trim() || isUploading}
              className="bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs"
            >
              {isUploading ? 'Ingesting...' : 'Ingest & Validate Content ➔'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Student Experience Preview Modal */}
      <StudentExperiencePreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        pkg={previewPkg}
      />
    </div>
  );
};
