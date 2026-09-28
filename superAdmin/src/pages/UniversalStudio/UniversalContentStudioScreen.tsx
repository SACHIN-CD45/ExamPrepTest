import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Sparkles,
  Layers,
  FolderTree,
  BookOpen,
  GraduationCap,
  Award,
  FileCheck2,
  FileText,
  Plus,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  Upload,
  RefreshCw,
  HelpCircle,
  ListOrdered,
  BookMarked,
  Cpu,
  Eye,
  Trash2,
  ChevronRight
} from 'lucide-react';
import { hierarchyApi, categoriesApi, examsApi, subjectsApi, getStudentPortalUrl } from '../../lib/api';
import { Button, Input, Select, Textarea, Card, Badge } from '../../components/ui';

type ContentType = 'questions' | 'mock_test' | 'sample_paper' | 'notes' | 'syllabus' | 'chapter' | 'topic';
type IngestionMode = 'visual' | 'bulk_json';

interface OptionItem {
  id: string;
  text: string;
  textHi: string;
}

const SAMPLE_QUESTION_JSON = JSON.stringify([
  {
    "questionText": "What is the primary unit of data storage in computer memory?",
    "questionTextHi": "कंप्यूटर मेमोरी में डेटा भंडारण की प्राथमिक इकाई क्या है?",
    "options": [
      { "id": "A", "text": "Byte", "textHi": "बाइट" },
      { "id": "B", "text": "Bit", "textHi": "बिट" },
      { "id": "C", "text": "Nibble", "textHi": "निबल" },
      { "id": "D", "text": "Word", "textHi": "वर्ड" }
    ],
    "correctAnswer": "A",
    "difficulty": "easy",
    "explanation": "A byte consists of 8 bits and is the fundamental addressable storage unit in modern computers.",
    "explanationHi": "एक बाइट में 8 बिट्स होते हैं और यह आधुनिक कंप्यूटरों में प्राथमिक पता योग्य भंडारण इकाई है।",
    "marks": 2,
    "negativeMarks": 0.5
  }
], null, 2);

const SAMPLE_MOCK_TEST_JSON = JSON.stringify({
  "title": "All India Full Mock Test 01",
  "description": "Comprehensive full-length assessment strictly based on the latest exam blueprint.",
  "type": "full_mock",
  "duration": 60,
  "totalMarks": 200,
  "positiveMarks": 2,
  "negativeMarks": 0.5,
  "isFree": true,
  "questions": [
    {
      "questionText": "Which of the following is an example of an input device?",
      "questionTextHi": "निम्नलिखित में से कौन सा इनपुट डिवाइस का एक उदाहरण है?",
      "options": [
        { "id": "A", "text": "Monitor", "textHi": "मॉनिटर" },
        { "id": "B", "text": "Keyboard", "textHi": "कीबोर्ड" },
        { "id": "C", "text": "Printer", "textHi": "प्रिंटर" },
        { "id": "D", "text": "Speaker", "textHi": "स्पीकर" }
      ],
      "correctAnswer": "B",
      "explanation": "Keyboards allow users to input alphanumeric commands directly to the CPU.",
      "explanationHi": "कीबोर्ड उपयोगकर्ताओं को सीपीयू में सीधे अल्फ़ान्यूमेरिक कमांड इनपुट करने की अनुमति देता है।",
      "marks": 2,
      "negativeMarks": 0.5
    }
  ]
}, null, 2);

const SAMPLE_SAMPLE_PAPER_JSON = JSON.stringify({
  "title": "बिहार बोर्ड 10वीं विज्ञान वार्षिक मॉडल पेपर 2026 - सेट 01",
  "description": "नवीनतम 100 अंक बोर्ड परीक्षा पैटर्न: 80 वस्तुनिष्ठ (किन्हीं 40 के उत्तर दें) + 24 लघु उत्तरीय + 6 दीर्घ उत्तरीय प्रश्न।",
  "type": "sample_paper",
  "isSamplePaper": true,
  "board": "BSEB",
  "classLevel": "Class 10",
  "duration": 165,
  "totalMarks": 80,
  "positiveMarks": 1,
  "negativeMarks": 0,
  "isFree": true,
  "sections": [
    {
      "name": "खण्ड 'अ' : वस्तुनिष्ठ प्रश्न (40 अंक)",
      "positiveMarks": 1,
      "negativeMarks": 0,
      "questions": [
        {
          "questionText": "प्रकाश के परावर्तन के कितने नियम हैं?",
          "questionTextHi": "प्रकाश के परावर्तन के कितने नियम हैं?",
          "options": [
            { "id": "A", "text": "1", "textHi": "1" },
            { "id": "B", "text": "2", "textHi": "2" },
            { "id": "C", "text": "3", "textHi": "3" },
            { "id": "D", "text": "4", "textHi": "4" }
          ],
          "correctAnswer": "B",
          "explanation": "प्रकाश के परावर्तन के दो मुख्य नियम हैं।"
        }
      ]
    },
    {
      "name": "खण्ड 'ब' : भौतिकी लघु उत्तरीय प्रश्न (2 अंक प्रति प्रश्न)",
      "positiveMarks": 2,
      "negativeMarks": 0,
      "questions": [
        {
          "questionText": "अवतल दर्पण के दो मुख्य उपयोग लिखिए।",
          "questionTextHi": "अवतल दर्पण के दो मुख्य उपयोग लिखिए।",
          "questionType": "subjective",
          "correctAnswer": "1. वाहनों के हेडलाइट एवं सर्चलाइट में समानांतर किरण पुंज प्राप्त करने हेतु।\n2. दंत चिकित्सकों द्वारा मरीजों के दांतों का बड़ा प्रतिबिंब देखने हेतु।",
          "explanation": "अंक विभाजन: प्रत्येक उपयोग के लिए 1 अंक निर्धारित है (1+1=2 अंक)।"
        }
      ]
    },
    {
      "name": "खण्ड 'स' : भौतिकी दीर्घ उत्तरीय प्रश्न (5 अंक प्रति प्रश्न)",
      "positiveMarks": 5,
      "negativeMarks": 0,
      "questions": [
        {
          "questionText": "ओम का नियम क्या है? इसे सत्यापित करने के लिए प्रयोग का वर्णन करें।",
          "questionTextHi": "ओम का नियम क्या है? इसे सत्यापित करने के लिए प्रयोग का वर्णन करें।",
          "questionType": "subjective",
          "correctAnswer": "ओम का नियम: यदि किसी चालक की भौतिक अवस्था (जैसे ताप) में परिवर्तन न हो, तो चालक के सिरों पर लगाया गया विभवांतर उसमें प्रवाहित धारा के समानुपाती होता है (V = IR)।",
          "explanation": "अंक योजना: नियम कथन - 2 अंक, परिपथ आरेख - 1 अंक, सत्यापन विधि - 2 अंक (कुल 5 अंक)।"
        }
      ]
    }
  ]
}, null, 2);

export const UniversalContentStudioScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const studentPortalUrl = getStudentPortalUrl();

  const urlCatId = searchParams.get('categoryId');
  const urlExamId = searchParams.get('examId');

  // ── Cascading 5-Tier Hierarchy State ──
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(urlCatId || '');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedExamId, setSelectedExamId] = useState<string>(urlExamId || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');

  // ── Content Configuration State ──
  const [contentType, setContentType] = useState<ContentType>('questions');
  const [ingestionMode, setIngestionMode] = useState<IngestionMode>('visual');

  // Feedback State
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastPublishedInfo, setLastPublishedInfo] = useState<{ type: string; id?: string; title?: string } | null>(null);

  // ── VISUAL FORM: Question State ──
  const [qText, setQText] = useState('');
  const [qTextHi, setQTextHi] = useState('');
  const [qOptions, setQOptions] = useState<OptionItem[]>([
    { id: 'A', text: '', textHi: '' },
    { id: 'B', text: '', textHi: '' },
    { id: 'C', text: '', textHi: '' },
    { id: 'D', text: '', textHi: '' }
  ]);
  const [qCorrectAnswer, setQCorrectAnswer] = useState('A');
  const [qDifficulty, setQDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [qMarks, setQMarks] = useState<number>(2);
  const [qNegativeMarks, setQNegativeMarks] = useState<number>(0.5);
  const [qExplanation, setQExplanation] = useState('');
  const [qExplanationHi, setQExplanationHi] = useState('');

  // ── VISUAL FORM: Mock Test State ──
  const [testTitle, setTestTitle] = useState('');
  const [testDesc, setTestDesc] = useState('');
  const [testType, setTestType] = useState<string>('full_mock');
  const [testDuration, setTestDuration] = useState<number>(60);
  const [testTotalMarks, setTestTotalMarks] = useState<number>(200);
  const [testPositiveMarks, setTestPositiveMarks] = useState<number>(2);
  const [testNegativeMarks, setTestNegativeMarks] = useState<number>(0.5);
  const [testIsFree, setTestIsFree] = useState<boolean>(true);
  const [testTopic, setTestTopic] = useState<string>('');
  const [testStartAt, setTestStartAt] = useState<string>('');
  const [testEndAt, setTestEndAt] = useState<string>('');
  const [testBoard, setTestBoard] = useState<string>('BSEB');
  const [testClassLevel, setTestClassLevel] = useState<string>('Class 10');

  // ── VISUAL FORM: Notes State ──
  const [noteTitle, setNoteTitle] = useState('');
  const [noteMaterialType, setNoteMaterialType] = useState<string>('revision_notes');
  const [noteReadTime, setNoteReadTime] = useState<number>(5);
  const [noteContent, setNoteContent] = useState('');
  const [noteIsFree, setNoteIsFree] = useState<boolean>(true);
  const [noteRequiresPass, setNoteRequiresPass] = useState<boolean>(false);

  // ── VISUAL FORM: Chapter State ──
  const [chapterName, setChapterName] = useState('');
  const [chapterSortOrder, setChapterSortOrder] = useState<number>(1);
  const [chapterDesc, setChapterDesc] = useState('');

  // ── VISUAL FORM: Topic State ──
  const [topicName, setTopicName] = useState('');
  const [topicSortOrder, setTopicSortOrder] = useState<number>(1);
  const [topicDesc, setTopicDesc] = useState('');

  // ── VISUAL FORM: Syllabus State ──
  const [syllabusContent, setSyllabusContent] = useState('');
  const [examPatternContent, setExamPatternContent] = useState('');
  const [eligibilityContent, setEligibilityContent] = useState('');

  // ── BULK JSON State ──
  const [rawJsonPayload, setRawJsonPayload] = useState<string>(SAMPLE_QUESTION_JSON);
  const [jsonError, setJsonError] = useState<string | null>(null);

  // ── Fetch Hierarchy Data ──
  const { data: treeData, isLoading: isTreeLoading, refetch: refetchTree } = useQuery({
    queryKey: ['hierarchy-tree'],
    queryFn: () => hierarchyApi.getTree(),
  });

  const { data: allExamsData } = useQuery({
    queryKey: ['admin-exams-all'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: allSubjectsData } = useQuery({
    queryKey: ['admin-subjects-all'],
    queryFn: () => subjectsApi.getAll(),
  });

  const { data: chaptersData, refetch: refetchChapters } = useQuery({
    queryKey: ['hierarchy-chapters', selectedSubjectId],
    queryFn: () => hierarchyApi.getChapters(selectedSubjectId),
    enabled: Boolean(selectedSubjectId),
  });

  // Extract Categories, Groups, Exams from tree
  const categories = useMemo(() => treeData?.tree || [], [treeData]);

  const activeCategory = useMemo(() => {
    return categories.find((c: any) => c._id === selectedCategoryId || c.id === selectedCategoryId);
  }, [categories, selectedCategoryId]);

  const availableGroups = useMemo(() => {
    return activeCategory?.groups || [];
  }, [activeCategory]);

  const activeGroup = useMemo(() => {
    return availableGroups.find((g: any) => g._id === selectedGroupId || g.id === selectedGroupId);
  }, [availableGroups, selectedGroupId]);

  // Robust available exams: Group exams -> Category direct exams -> MongoDB Master Exams
  const availableExams = useMemo(() => {
    if (activeGroup?.exams && activeGroup.exams.length > 0) {
      return activeGroup.exams;
    }
    if (activeCategory?.exams && activeCategory.exams.length > 0) {
      return activeCategory.exams;
    }
    if (allExamsData?.exams && Array.isArray(allExamsData.exams) && allExamsData.exams.length > 0) {
      if (selectedCategoryId) {
        const catExams = allExamsData.exams.filter((e: any) => {
          const cIds = (e.categoryIds || []).map((c: any) => typeof c === 'object' ? String(c._id) : String(c));
          return cIds.includes(String(selectedCategoryId));
        });
        if (catExams.length > 0) return catExams;
      }
      return allExamsData.exams;
    }
    return [];
  }, [activeGroup, activeCategory, allExamsData, selectedCategoryId]);

  const activeExam = useMemo(() => {
    return availableExams.find((e: any) => e._id === selectedExamId || e.id === selectedExamId);
  }, [availableExams, selectedExamId]);

  const availableSubjects = useMemo(() => {
    if (allSubjectsData && Array.isArray(allSubjectsData)) {
      return allSubjectsData;
    }
    return [];
  }, [allSubjectsData]);

  const activeSubject = useMemo(() => {
    return availableSubjects.find((s: any) => s._id === selectedSubjectId || s.id === selectedSubjectId);
  }, [availableSubjects, selectedSubjectId]);

  const availableChapters = useMemo(() => {
    return chaptersData?.chapters || [];
  }, [chaptersData]);

  const activeChapter = useMemo(() => {
    return availableChapters.find((c: any) => c._id === selectedChapterId || c.id === selectedChapterId);
  }, [availableChapters, selectedChapterId]);

  // Set default category when tree loads if none selected
  useEffect(() => {
    if (urlCatId) {
      setSelectedCategoryId(urlCatId);
    } else if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0]._id || categories[0].id);
    }
  }, [categories, selectedCategoryId, urlCatId]);

  // Set exam from URL if provided, and auto-sync category/group
  useEffect(() => {
    if (urlExamId) {
      setSelectedExamId(urlExamId);
      if (allExamsData?.exams) {
        const found = allExamsData.exams.find((e: any) => String(e._id || e.id) === String(urlExamId));
        if (found) {
          if (found.categoryIds && found.categoryIds.length > 0) {
            const c0 = found.categoryIds[0];
            const c0Id = typeof c0 === 'object' ? c0._id : c0;
            if (c0Id && !selectedCategoryId) setSelectedCategoryId(String(c0Id));
          }
          if (found.groupId && !selectedGroupId) {
            setSelectedGroupId(String(found.groupId));
          }
        }
      }
    }
  }, [urlExamId, allExamsData, selectedCategoryId, selectedGroupId]);

  // Auto-cascade reset when category changes
  const handleCategoryChange = (catId: string) => {
    setSelectedCategoryId(catId);
    setSelectedGroupId('');
    setSelectedExamId('');
  };

  // Auto-cascade reset when group changes
  const handleGroupChange = (grpId: string) => {
    setSelectedGroupId(grpId);
    setSelectedExamId('');
  };

  // Auto-cascade reset when exam changes
  const handleExamChange = (exId: string) => {
    setSelectedExamId(exId);
    const chosen = availableExams.find((e: any) => String(e._id || e.id) === String(exId));
    if (chosen?.groupId && (!selectedGroupId || selectedGroupId !== chosen.groupId)) {
      setSelectedGroupId(String(chosen.groupId));
    }
  };

  // Change JSON template when contentType changes
  useEffect(() => {
    if (contentType === 'questions') {
      setRawJsonPayload(SAMPLE_QUESTION_JSON);
    } else if (contentType === 'mock_test') {
      setRawJsonPayload(SAMPLE_MOCK_TEST_JSON);
    } else if (contentType === 'sample_paper') {
      setRawJsonPayload(SAMPLE_SAMPLE_PAPER_JSON);
    }
    setJsonError(null);
  }, [contentType]);

  // ── Publication Mutation ──
  const publishMutation = useMutation({
    mutationFn: (data: any) => hierarchyApi.publishContent(data),
    onSuccess: (res) => {
      setStatusMessage({ type: 'success', text: res.message || 'Content published successfully!' });
      setLastPublishedInfo({
        type: contentType,
        title: res.test?.title || res.note?.title || res.chapter?.name || `${res.count || 1} Question(s)`
      });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-context'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-chapters'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });

      // Reset visual question inputs
      if (contentType === 'questions' && ingestionMode === 'visual') {
        setQText('');
        setQTextHi('');
        setQExplanation('');
        setQExplanationHi('');
        setQOptions([
          { id: 'A', text: '', textHi: '' },
          { id: 'B', text: '', textHi: '' },
          { id: 'C', text: '', textHi: '' },
          { id: 'D', text: '', textHi: '' }
        ]);
      } else if (contentType === 'chapter') {
        setChapterName('');
        setChapterDesc('');
        refetchChapters();
      }
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.error || err.message || 'Publication failed.';
      setStatusMessage({ type: 'error', text: msg });
    }
  });

  // Handle Publish Dispatcher
  const handlePublish = () => {
    setStatusMessage(null);

    // Validation
    if (!selectedCategoryId) {
      setStatusMessage({ type: 'error', text: 'Please select a Category from the hierarchy.' });
      return;
    }
    if ((contentType === 'questions' || contentType === 'mock_test' || contentType === 'sample_paper' || contentType === 'syllabus') && !selectedExamId) {
      setStatusMessage({ type: 'error', text: 'Please select a Target Exam from the hierarchy.' });
      return;
    }
    if ((contentType === 'questions' || contentType === 'chapter') && !selectedSubjectId) {
      setStatusMessage({ type: 'error', text: 'Please select a Subject from the hierarchy.' });
      return;
    }

    let payload: any = {};

    if (ingestionMode === 'bulk_json' && (contentType === 'questions' || contentType === 'mock_test' || contentType === 'sample_paper')) {
      try {
        payload = JSON.parse(rawJsonPayload);
        setJsonError(null);
      } catch (e: any) {
        setJsonError(`JSON Syntax Error: ${e.message}`);
        setStatusMessage({ type: 'error', text: 'Invalid JSON payload. Please fix syntax errors.' });
        return;
      }
    } else {
      // Visual Form Processing
      if (contentType === 'questions') {
        if (!qText.trim()) {
          setStatusMessage({ type: 'error', text: 'Question text cannot be empty.' });
          return;
        }
        payload = {
          questionText: qText,
          questionTextHi: qTextHi,
          options: qOptions,
          correctAnswer: qCorrectAnswer,
          difficulty: qDifficulty,
          marks: qMarks,
          negativeMarks: qNegativeMarks,
          explanation: qExplanation,
          explanationHi: qExplanationHi,
          topic: activeChapter?.name || ''
        };
      } else if (contentType === 'mock_test') {
        if (!testTitle.trim()) {
          setStatusMessage({ type: 'error', text: 'Mock test title is required.' });
          return;
        }
        payload = {
          title: testTitle,
          description: testDesc,
          type: testType,
          topic: testTopic.trim(),
          startAt: testStartAt ? new Date(testStartAt).toISOString() : null,
          endAt: testEndAt ? new Date(testEndAt).toISOString() : null,
          liveStartDate: testStartAt ? new Date(testStartAt).toISOString() : null,
          liveEndDate: testEndAt ? new Date(testEndAt).toISOString() : null,
          isLive: testType === 'live',
          duration: testDuration,
          totalMarks: testTotalMarks,
          positiveMarks: testPositiveMarks,
          negativeMarks: testNegativeMarks,
          isFree: testIsFree,
          questions: []
        };
      } else if (contentType === 'sample_paper') {
        if (!testTitle.trim()) {
          setStatusMessage({ type: 'error', text: 'Board sample paper title is required.' });
          return;
        }
        payload = {
          title: testTitle,
          description: testDesc,
          type: 'sample_paper',
          isSamplePaper: true,
          board: testBoard,
          classLevel: testClassLevel,
          topic: testTopic.trim(),
          duration: testDuration || 195,
          totalMarks: testTotalMarks || 100,
          positiveMarks: testPositiveMarks !== undefined ? testPositiveMarks : 1,
          negativeMarks: testNegativeMarks !== undefined ? testNegativeMarks : 0,
          isFree: testIsFree,
          questions: []
        };
      } else if (contentType === 'notes') {
        if (!noteTitle.trim()) {
          setStatusMessage({ type: 'error', text: 'Note title is required.' });
          return;
        }
        payload = {
          title: noteTitle,
          materialType: noteMaterialType,
          readTimeMinutes: noteReadTime,
          content: noteContent,
          contentMarkdown: noteContent,
          isFree: noteIsFree,
          requiresPass: noteRequiresPass
        };
      } else if (contentType === 'chapter') {
        if (!chapterName.trim()) {
          setStatusMessage({ type: 'error', text: 'Chapter name is required.' });
          return;
        }
        payload = {
          name: chapterName,
          sortOrder: chapterSortOrder,
          description: chapterDesc
        };
      } else if (contentType === 'topic') {
        if (!topicName.trim()) {
          setStatusMessage({ type: 'error', text: 'Topic name is required.' });
          return;
        }
        payload = {
          name: topicName,
          sortOrder: topicSortOrder,
          description: topicDesc
        };
      } else if (contentType === 'syllabus') {
        payload = {
          syllabus: syllabusContent,
          examPattern: examPatternContent,
          eligibility: eligibilityContent
        };
      }
    }

    publishMutation.mutate({
      contentType,
      categoryId: selectedCategoryId,
      groupId: selectedGroupId || undefined,
      examId: selectedExamId || undefined,
      subjectId: selectedSubjectId || undefined,
      chapterId: selectedChapterId || undefined,
      payload
    });
  };

  const copyTemplate = () => {
    const textToCopy = contentType === 'questions' ? SAMPLE_QUESTION_JSON : SAMPLE_MOCK_TEST_JSON;
    navigator.clipboard.writeText(textToCopy);
    setStatusMessage({ type: 'success', text: 'Sample JSON template copied to clipboard!' });
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-400" /> Universal Content Ingestion Engine
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Atlas MongoDB Live
            </span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            Universal Content Studio
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Target any branch of the 5-tier educational hierarchy (<span className="text-indigo-300 font-semibold">Category → Preparation Group → Exam → Subject → Chapter</span>) and ingest practice questions, mock papers, revision capsules, or syllabus with instant student portal sync.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchTree()}
            className="bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1 text-slate-400" /> Refresh Tree
          </Button>
          <a
            href={`${studentPortalUrl}/explore`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all"
          >
            <Eye className="w-3.5 h-3.5" /> Live Student Portal <ExternalLink className="w-3 h-3 opacity-70" />
          </a>
        </div>
      </div>

      {/* Status Messages */}
      {statusMessage && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm animate-in fade-in duration-200 ${
          statusMessage.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/50'
            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/50'
        }`}>
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-[11px] opacity-70 hover:opacity-100 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* STEP 1: 5-TIER CASCADING HIERARCHY SELECTOR */}
      <Card className="p-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-black text-xs">
              1
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FolderTree className="w-4 h-4 text-indigo-500" /> Target Educational Hierarchy
              </h2>
              <p className="text-[11px] text-slate-500">
                Select where this content should be placed. Zero code required — dynamically loaded.
              </p>
            </div>
          </div>

          {/* Breadcrumb Path Preview */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            <span className="font-bold text-slate-900 dark:text-white">Path:</span>
            <span>{activeCategory?.name || 'Category'}</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span>{activeGroup?.name || 'Group'}</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">{activeExam?.name || 'Exam'}</span>
            {activeSubject && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-400" />
                <span>{activeSubject.name}</span>
              </>
            )}
            {activeChapter && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-400" />
                <span className="text-emerald-600 dark:text-emerald-400">{activeChapter.name}</span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Tier 1: Category */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Layers className="w-3 h-3 text-indigo-500" /> 1. Category *
            </label>
            <select
              value={selectedCategoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
            >
              <option value="">-- Select Category --</option>
              {categories.map((c: any) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tier 2: Preparation Group */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <FolderTree className="w-3 h-3 text-indigo-500" /> 2. Preparation Group (Optional)
            </label>
            <select
              value={selectedGroupId}
              onChange={(e) => handleGroupChange(e.target.value)}
              disabled={!selectedCategoryId || availableGroups.length === 0}
              className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer disabled:opacity-50"
            >
              <option value="">{availableGroups.length === 0 ? 'Direct Category (No Groups)' : '-- All Groups / Direct Exam --'}</option>
              {availableGroups.map((g: any) => (
                <option key={g._id || g.id} value={g._id || g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tier 3: Exam / Course */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Award className="w-3 h-3 text-indigo-500" /> 3. Target Exam *
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => handleExamChange(e.target.value)}
              disabled={availableExams.length === 0}
              className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer disabled:opacity-50"
            >
              <option value="">{availableExams.length === 0 ? 'No exams available' : '-- Select Exam / Course --'}</option>
              {availableExams.map((ex: any) => (
                <option key={ex._id || ex.id} value={ex._id || ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tier 4: Subject */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-indigo-500" /> 4. Subject Master
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setSelectedChapterId('');
              }}
              className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
            >
              <option value="">-- Select Subject --</option>
              {availableSubjects.map((s: any) => (
                <option key={s._id || s.id} value={s._id || s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tier 5: Chapter / Unit */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <BookMarked className="w-3 h-3 text-indigo-500" /> 5. Chapter / Unit
            </label>
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              disabled={!selectedSubjectId || availableChapters.length === 0}
              className="w-full text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer disabled:opacity-50"
            >
              <option value="">{availableChapters.length === 0 ? 'No chapters found' : '-- Select Chapter --'}</option>
              {availableChapters.map((c: any) => (
                <option key={c._id} value={c._id}>
                  {c.sortOrder ? `${c.sortOrder}. ` : ''}{c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* STEP 2: MODULE SELECTION TABS */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          {[
            { id: 'questions', label: 'Practice Questions', icon: HelpCircle, desc: 'Question bank entry' },
            { id: 'mock_test', label: 'Mock Test Paper', icon: FileCheck2, desc: 'Full/sectional assessment' },
            { id: 'sample_paper', label: 'Board Sample Paper', icon: BookOpen, desc: 'CBSE/BSEB Model Paper' },
            { id: 'notes', label: 'Revision Notes & Formula', icon: FileText, desc: 'High-yield capsules' },
            { id: 'chapter', label: 'Create Chapter', icon: Plus, desc: 'Add curriculum unit' },
            { id: 'topic', label: 'Create Topic', icon: FolderTree, desc: 'Add topic under chapter' },
            { id: 'syllabus', label: 'Syllabus & Pattern', icon: ListOrdered, desc: 'Exam roadmap' }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = contentType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setContentType(tab.id as ContentType)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 scale-[1.02]'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dual Mode Switch for Questions, Mock Tests and Board Sample Papers */}
        {(contentType === 'questions' || contentType === 'mock_test' || contentType === 'sample_paper') && (
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800/60 p-1.5 rounded-xl max-w-md">
            <button
              onClick={() => setIngestionMode('visual')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                ingestionMode === 'visual'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" /> Interactive Form
            </button>
            <button
              onClick={() => setIngestionMode('bulk_json')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                ingestionMode === 'bulk_json'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> Bulk JSON Upload / Paste
            </button>
          </div>
        )}
      </div>

      {/* STEP 3: CONTENT INGESTION FORM / BULK JSON CONTAINER */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6">

        {/* ── 3A. PRACTICE QUESTIONS (VISUAL MODE) ── */}
        {contentType === 'questions' && ingestionMode === 'visual' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Add Single Practice Question
                </h3>
                <p className="text-[11px] text-slate-500">
                  Fill in the question, 4 options, solution explanation, and scoring rules.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Difficulty:</span>
                {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setQDifficulty(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase transition-all ${
                      qDifficulty === lvl
                        ? lvl === 'easy'
                          ? 'bg-emerald-600 text-white'
                          : lvl === 'medium'
                          ? 'bg-amber-600 text-white'
                          : 'bg-rose-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Question English & Hindi */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea
                label="Question Text (English) *"
                placeholder="Type question in English..."
                rows={3}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
              />
              <Textarea
                label="Question Text (Hindi Translation) [Optional]"
                placeholder="हिंदी में प्रश्न दर्ज करें..."
                rows={3}
                value={qTextHi}
                onChange={(e) => setQTextHi(e.target.value)}
              />
            </div>

            {/* 4 Options Grid */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Answer Options & Correct Choice
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {qOptions.map((opt, idx) => {
                  const isCorrect = qCorrectAnswer === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className={`p-3 rounded-xl border transition-all space-y-2 ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}>
                          {opt.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQCorrectAnswer(opt.id)}
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${
                            isCorrect
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-300 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          {isCorrect ? '✓ Correct Answer' : 'Mark as Correct'}
                        </button>
                      </div>

                      <Input
                        placeholder={`Option ${opt.id} text (English)...`}
                        value={opt.text}
                        onChange={(e) => {
                          const updated = [...qOptions];
                          updated[idx].text = e.target.value;
                          setQOptions(updated);
                        }}
                      />
                      <Input
                        placeholder={`विकल्प ${opt.id} (हिंदी)...`}
                        value={opt.textHi}
                        onChange={(e) => {
                          const updated = [...qOptions];
                          updated[idx].textHi = e.target.value;
                          setQOptions(updated);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Explanation & Scoring */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea
                label="Detailed Explanation / Solution (English)"
                placeholder="Explain the step-by-step reasoning or formula..."
                rows={3}
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
              />
              <Textarea
                label="Solution Explanation (Hindi)"
                placeholder="विस्तृत हल हिंदी में..."
                rows={3}
                value={qExplanationHi}
                onChange={(e) => setQExplanationHi(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Input
                type="number"
                label="Positive Marks"
                value={qMarks}
                onChange={(e) => setQMarks(Number(e.target.value))}
              />
              <Input
                type="number"
                step="0.25"
                label="Negative Marks"
                value={qNegativeMarks}
                onChange={(e) => setQNegativeMarks(Number(e.target.value))}
              />
            </div>
          </div>
        )}

        {/* ── 3B. BULK JSON MODE (FOR QUESTIONS OR MOCK TESTS) ── */}
        {(contentType === 'questions' || contentType === 'mock_test') && ingestionMode === 'bulk_json' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-indigo-500" />
                  Bulk JSON Ingestion Studio ({contentType === 'questions' ? 'Questions Array' : 'Full Test Object'})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Paste structured JSON or drag and drop your content file. Everything will be bound to the selected hierarchy context.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyTemplate}
                  className="text-xs font-semibold"
                >
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy Sample Template
                </Button>
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all">
                  <Upload className="w-3.5 h-3.5" /> Upload .JSON File
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const content = event.target?.result as string;
                          setRawJsonPayload(content);
                        };
                        reader.readAsText(file);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {jsonError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 rounded-xl text-xs font-semibold text-rose-800 dark:text-rose-200">
                {jsonError}
              </div>
            )}

            <div className="space-y-1">
              <textarea
                value={rawJsonPayload}
                onChange={(e) => {
                  setRawJsonPayload(e.target.value);
                  setJsonError(null);
                }}
                rows={16}
                className="w-full font-mono text-xs p-4 rounded-xl bg-slate-950 text-emerald-400 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                placeholder="Paste valid JSON array or object here..."
              />
            </div>
          </div>
        )}

        {/* ── 3C. MOCK TEST PAPER (VISUAL MODE) ── */}
        {contentType === 'mock_test' && ingestionMode === 'visual' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Create Standard Mock Test / Paper
              </h3>
              <p className="text-[11px] text-slate-500">
                Create a full mock assessment for <span className="font-semibold text-indigo-600 dark:text-indigo-400">{activeExam?.name || 'the selected exam'}</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Test Title *"
                placeholder="e.g. All India Mega Mock Test 01 - 2025"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
              />
              <Select
                label="Test Type"
                value={testType}
                onChange={(e) => setTestType(e.target.value)}
              >
                <option value="full_mock">Full Length Mock Test</option>
                <option value="live">🔴 All-India Live Arena Mock (Scheduled Live Window)</option>
                <option value="classroom_teacher_paper">🏛️ Coaching / Teacher Classroom Paper (Printable Booklets & OMR)</option>
                <option value="hardcore_level">🔥 Hardcore Level Question Set (Advanced Drill)</option>
                <option value="sectional">Sectional Subject Test</option>
                <option value="topic_wise">Chapter / Topic Test</option>
                <option value="pyq">Previous Year Paper (PYQ)</option>
              </Select>
            </div>

            {testType === 'live' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <Input
                  type="datetime-local"
                  label="Live Window Start Date & Time *"
                  value={testStartAt}
                  onChange={(e) => setTestStartAt(e.target.value)}
                  required
                />
                <Input
                  type="datetime-local"
                  label="Live Window End Date & Time *"
                  value={testEndAt}
                  onChange={(e) => setTestEndAt(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Topic / Chapter Mapping [Optional]"
                placeholder="e.g. Analogy, Blood Relations, Ancient History..."
                value={testTopic}
                onChange={(e) => setTestTopic(e.target.value)}
              />
              <Textarea
                label="Test Instructions & Syllabus Coverage"
                placeholder="Brief guidelines and marking rules for students..."
                rows={2}
                value={testDesc}
                onChange={(e) => setTestDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Input
                type="number"
                label="Duration (Minutes)"
                value={testDuration}
                onChange={(e) => setTestDuration(Number(e.target.value))}
              />
              <Input
                type="number"
                label="Total Marks"
                value={testTotalMarks}
                onChange={(e) => setTestTotalMarks(Number(e.target.value))}
              />
              <Input
                type="number"
                label="Positive Marks per Q"
                value={testPositiveMarks}
                onChange={(e) => setTestPositiveMarks(Number(e.target.value))}
              />
              <Input
                type="number"
                step="0.25"
                label="Negative Marks per Q"
                value={testNegativeMarks}
                onChange={(e) => setTestNegativeMarks(Number(e.target.value))}
              />
            </div>

            <div className="flex items-center gap-4 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={testIsFree}
                  onChange={(e) => setTestIsFree(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Free for All Students (Unrestricted)
                </span>
              </label>
            </div>
          </div>
        )}

        {/* ── 3C. BOARD SAMPLE PAPER / MODEL PAPER ── */}
        {contentType === 'sample_paper' && ingestionMode === 'visual' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="text-base">📄</span> Create Board Model Paper / Sample Paper
                </h3>
                <p className="text-[11px] text-slate-500">
                  Targeted for Class 10th & 12th Board examinations with mixed Objective (OMR MCQs) + Subjective (लघु व दीर्घ उत्तरीय प्रश्न).
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Printable A4 + Online CBT
              </span>
            </div>

            {/* Board & Class Level Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/20">
              <Select
                label="Education Board *"
                value={testBoard}
                onChange={(e) => setTestBoard(e.target.value)}
              >
                <option value="BSEB">BSEB (Bihar School Examination Board - बिहार बोर्ड)</option>
                <option value="CBSE">CBSE (Central Board of Secondary Education)</option>
                <option value="UPMSP">UPMSP (Uttar Pradesh Madhyamik Shiksha Parishad - यूपी बोर्ड)</option>
                <option value="ICSE">CISCE / ICSE Board</option>
                <option value="STATE_BOARD">Other State Board</option>
              </Select>

              <Select
                label="Class / Standard *"
                value={testClassLevel}
                onChange={(e) => setTestClassLevel(e.target.value)}
              >
                <option value="Class 10">Class 10 (Matriculation / मैट्रिक)</option>
                <option value="Class 12">Class 12 (Intermediate - Science / Arts / Commerce)</option>
                <option value="Class 9">Class 9 (Secondary)</option>
                <option value="Class 11">Class 11 (Senior Secondary)</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Sample Paper Title *"
                placeholder="e.g. BSEB Class 10 Science Official Model Paper 2025 (Set 1)"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
              />
              <Input
                label="Subject / Topic Focus [Optional]"
                placeholder="e.g. Physics, Chemistry, Biology (विज्ञान)"
                value={testTopic}
                onChange={(e) => setTestTopic(e.target.value)}
              />
            </div>

            <div>
              <Textarea
                label="Board Exam Instructions & Blueprint (अंक योजना व निर्देश)"
                placeholder="e.g. खण्ड 'अ' में 80 वस्तुनिष्ठ प्रश्न हैं जिनमें से 40 प्रश्नों का उत्तर देना अनिवार्य है। खण्ड 'ब' में लघु उत्तरीय एवं दीर्घ उत्तरीय प्रश्न हैं..."
                rows={3}
                value={testDesc}
                onChange={(e) => setTestDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Input
                type="number"
                label="Duration (Minutes)"
                value={testDuration || 195}
                onChange={(e) => setTestDuration(Number(e.target.value))}
              />
              <Input
                type="number"
                label="Total Marks"
                value={testTotalMarks || 100}
                onChange={(e) => setTestTotalMarks(Number(e.target.value))}
              />
              <Input
                type="number"
                label="Marks per Objective Q"
                value={testPositiveMarks !== undefined ? testPositiveMarks : 1}
                onChange={(e) => setTestPositiveMarks(Number(e.target.value))}
              />
              <Input
                type="number"
                step="0.25"
                label="Negative Marks (0 for Boards)"
                value={testNegativeMarks !== undefined ? testNegativeMarks : 0}
                onChange={(e) => setTestNegativeMarks(Number(e.target.value))}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={testIsFree}
                  onChange={(e) => setTestIsFree(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Free Access (Recommended for Sample Papers so all board aspirants can download & practice)
                </span>
              </label>

              <span className="text-[11px] text-slate-500">
                Will auto-publish to <span className="font-bold text-indigo-600 dark:text-indigo-400">Board Sample Papers</span> hub
              </span>
            </div>
          </div>
        )}

        {/* ── 3D. REVISION NOTES & CAPSULES ── */}
        {contentType === 'notes' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Publish Study Note or Formula Capsule
              </h3>
              <p className="text-[11px] text-slate-500">
                100% in-app reading and local PDF printing. No broken external subdomains.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Input
                  label="Capsule Title *"
                  placeholder="e.g. Modern Indian History - Freedom Movement Timeline"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                />
              </div>
              <Select
                label="Material Type"
                value={noteMaterialType}
                onChange={(e) => setNoteMaterialType(e.target.value)}
              >
                <option value="revision_notes">Revision Notes</option>
                <option value="formula_sheet">Formula & Concept Sheet</option>
                <option value="summary">Summary Capsule</option>
                <option value="handwritten">Quick Reference Guide</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                type="number"
                label="Estimated Read Time (Minutes)"
                value={noteReadTime}
                onChange={(e) => setNoteReadTime(Number(e.target.value))}
              />
              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="noteIsFree"
                  checked={noteIsFree}
                  onChange={(e) => setNoteIsFree(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="noteIsFree" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Free to read
                </label>
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="noteRequiresPass"
                  checked={noteRequiresPass}
                  onChange={(e) => setNoteRequiresPass(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="noteRequiresPass" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Requires Examlyn Pro Pass
                </label>
              </div>
            </div>

            <Textarea
              label="Note Content (Markdown supported) *"
              placeholder="Write or paste your rich study notes in Markdown format. Supports headings (#, ##), bullet points (-), bold (**text**), and tables..."
              rows={12}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
            />
          </div>
        )}

        {/* ── 3E. ADD CHAPTER / UNIT ── */}
        {contentType === 'chapter' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Add Chapter to Subject ({activeSubject?.name || 'Selected Subject'})
              </h3>
              <p className="text-[11px] text-slate-500">
                Instantly expands the syllabus tree without modifying any code.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Input
                  label="Chapter / Unit Name *"
                  placeholder="e.g. Ratio and Proportion"
                  value={chapterName}
                  onChange={(e) => setChapterName(e.target.value)}
                />
              </div>
              <Input
                type="number"
                label="Sort Order"
                value={chapterSortOrder}
                onChange={(e) => setChapterSortOrder(Number(e.target.value))}
              />
            </div>

            <Textarea
              label="Chapter Description / Key Subtopics"
              placeholder="List the key concepts covered in this chapter..."
              rows={4}
              value={chapterDesc}
              onChange={(e) => setChapterDesc(e.target.value)}
            />
          </div>
        )}

        {/* ── 3F. ADD SUB-TOPIC TO CHAPTER / SUBJECT ── */}
        {contentType === 'topic' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-indigo-500" />
                Add Sub-Topic to {activeChapter?.name ? `Chapter: ${activeChapter.name}` : `Subject: ${activeSubject?.name || 'Selected Subject'}`}
              </h3>
              <p className="text-[11px] text-slate-500">
                Dynamic 3-tier mapping (Subject → Chapter → Topic). Appears instantly in student accordions and practice drills.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Input
                  label="Topic Name *"
                  placeholder="e.g. Quadratic Equations & Roots, Divisibility Rules, Fundamental Rights..."
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                />
              </div>
              <Input
                type="number"
                label="Sort Order"
                value={topicSortOrder}
                onChange={(e) => setTopicSortOrder(Number(e.target.value))}
              />
            </div>

            <Textarea
              label="Topic Description / High-Yield Formulas"
              placeholder="Brief summary of what this topic tests, standard shortcut formulas or revision bullet points..."
              rows={4}
              value={topicDesc}
              onChange={(e) => setTopicDesc(e.target.value)}
            />
          </div>
        )}

        {/* ── 3G. SYLLABUS & EXAM PATTERN ── */}
        {contentType === 'syllabus' && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Official Syllabus & Pattern Master ({activeExam?.name || 'Selected Exam'})
              </h3>
              <p className="text-[11px] text-slate-500">
                This content is rendered dynamically on the student's Syllabus tab.
              </p>
            </div>

            <Textarea
              label="Detailed Syllabus (Markdown)"
              placeholder="# Module 1: General Intelligence & Reasoning&#10;- Analogies&#10;- Syllogisms&#10;&#10;# Module 2: Quantitative Aptitude..."
              rows={8}
              value={syllabusContent}
              onChange={(e) => setSyllabusContent(e.target.value)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea
                label="Exam Pattern Overview"
                placeholder="Tier 1: 100 questions, 200 marks, 60 minutes..."
                rows={4}
                value={examPatternContent}
                onChange={(e) => setExamPatternContent(e.target.value)}
              />
              <Textarea
                label="Eligibility Criteria"
                placeholder="Age limit: 18–32 years. Educational qualification: Bachelor's degree..."
                rows={4}
                value={eligibilityContent}
                onChange={(e) => setEligibilityContent(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Action Button & Confirmation */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {lastPublishedInfo && (
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Published: "{lastPublishedInfo.title}"
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Button
              type="button"
              onClick={handlePublish}
              disabled={publishMutation.isPending}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
            >
              {publishMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  Publishing to Atlas...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Publish to MongoDB Atlas
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default UniversalContentStudioScreen;
