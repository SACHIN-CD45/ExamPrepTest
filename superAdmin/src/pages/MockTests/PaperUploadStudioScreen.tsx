import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Plus,
  Trash2,
  Clock,
  Award,
  Layers,
  Database,
  Eye,
  Download,
  Upload,
  FileCode,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ClipboardList
} from 'lucide-react';
import { examsApi, subjectsApi, testsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Card, BentoCard, Badge, Modal } from '../../components/ui';
import { parseRawExamPaper, parseJsonQuestions, ParsedQuestion } from '../../lib/paperParser';

interface SectionDraft {
  id: string;
  name: string;
  subjectId: string;
  positiveMarks: number;
  negativeMarks: number;
  rawText: string;
  parsedQuestions: ParsedQuestion[];
}

export const PaperUploadStudioScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Wizard Step: 1 = Config, 2 = Sections & Raw Paper Parser, 3 = Final Verification & Publish
  const [currentStep, setCurrentStep] = useState(1);

  // Test Level Config
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examId, setExamId] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'all_levels'>('medium');
  const [testType, setTestType] = useState<'full_mock' | 'sectional' | 'topic_wise' | 'pyq' | 'live' | 'practice' | 'sample_paper' | 'model_paper'>('full_mock');
  const [board, setBoard] = useState<string>('BSEB');
  const [classLevel, setClassLevel] = useState<string>('Class 10');
  const [mode, setMode] = useState<'hybrid' | 'online_cbt' | 'offline_omr'>('hybrid');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [shift, setShift] = useState<string>('Shift 1');
  const [liveStartDate, setLiveStartDate] = useState<string>('');
  const [liveEndDate, setLiveEndDate] = useState<string>('');
  const [duration, setDuration] = useState<number>(60);
  const [positiveMarks, setPositiveMarks] = useState<number>(1);
  const [negativeMarks, setNegativeMarks] = useState<number>(0);
  const [subjectId, setSubjectId] = useState<string>('');
  const [status, setStatus] = useState<'scheduled' | 'live' | 'draft'>('scheduled');

  // Active section tab in Step 2
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);

  // Sections list with independent raw papers - dynamically populated from selected exam
  const [sections, setSections] = useState<SectionDraft[]>([
    {
      id: 'sec_1',
      name: 'General Section',
      subjectId: '',
      positiveMarks: 1,
      negativeMarks: 0,
      rawText: '',
      parsedQuestions: []
    }
  ]);

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const exams = examsData?.exams || [];
  const subjects = subjectsData?.subjects || [];

  // Dynamic Exam Synchronization: Auto-adapts blueprint, marking scheme, and sections from MongoDB
  const handleExamChange = (selectedId: string) => {
    setExamId(selectedId);
    const selectedExam = exams.find((ex: any) => ex._id === selectedId);
    if (!selectedExam) return;

    if (selectedExam.duration) setDuration(selectedExam.duration);
    if (selectedExam.positiveMarks !== undefined) setPositiveMarks(selectedExam.positiveMarks);
    if (selectedExam.negativeMarks !== undefined) setNegativeMarks(selectedExam.negativeMarks);

    if (Array.isArray(selectedExam.subjectIds) && selectedExam.subjectIds.length > 0) {
      const firstSub = selectedExam.subjectIds[0];
      const firstSubId = typeof firstSub === 'object' ? firstSub._id : firstSub;
      if (firstSubId) setSubjectId(firstSubId);
    }

    if (Array.isArray(selectedExam.sections) && selectedExam.sections.length > 0) {
      const dynamicSections: SectionDraft[] = selectedExam.sections.map((s: any, idx: number) => ({
        id: s._id || `sec_${idx + 1}`,
        name: s.name,
        subjectId: s.subjectId || '',
        positiveMarks: s.positiveMarks !== undefined ? s.positiveMarks : (selectedExam.positiveMarks || 1),
        negativeMarks: s.negativeMarks !== undefined ? s.negativeMarks : (selectedExam.negativeMarks !== undefined ? selectedExam.negativeMarks : 0),
        rawText: '',
        parsedQuestions: []
      }));
      setSections(dynamicSections);
      setActiveSectionIndex(0);
    } else if (Array.isArray(selectedExam.subjectIds) && selectedExam.subjectIds.length > 0) {
      const dynamicSections: SectionDraft[] = selectedExam.subjectIds.map((sub: any, idx: number) => {
        const subObj = typeof sub === 'object' ? sub : subjects.find((s: any) => s._id === sub);
        const subName = subObj?.name || `Subject ${idx + 1}`;
        const subId = subObj?._id || (typeof sub === 'string' ? sub : '');
        return {
          id: `sec_${idx + 1}`,
          name: subName,
          subjectId: subId,
          positiveMarks: selectedExam.positiveMarks || 1,
          negativeMarks: selectedExam.negativeMarks !== undefined ? selectedExam.negativeMarks : 0,
          rawText: '',
          parsedQuestions: []
        };
      });
      setSections(dynamicSections);
      setActiveSectionIndex(0);
    } else {
      setSections([
        {
          id: 'sec_1',
          name: `${selectedExam.name} Section 1`,
          subjectId: '',
          positiveMarks: selectedExam.positiveMarks || 1,
          negativeMarks: selectedExam.negativeMarks !== undefined ? selectedExam.negativeMarks : 0,
          rawText: '',
          parsedQuestions: []
        }
      ]);
      setActiveSectionIndex(0);
    }
  };

  const handleAutoGenerateInstructions = () => {
    const selectedExam = exams.find((ex: any) => ex._id === examId);
    const selectedSub = subjects.find((s: any) => s._id === subjectId);
    const examName = selectedExam?.name || 'Competitive Examination';
    const subName = selectedSub?.name || sections[activeSectionIndex]?.name || '';
    const qCount = totalQuestions > 0 ? totalQuestions : 50;
    const tMarks = totalTestMarks > 0 ? totalTestMarks : (qCount * (positiveMarks || 1));
    const isZeroPenalty = Number(negativeMarks) === 0;

    const negText = isZeroPenalty
      ? 'NO Negative Marking (0 penalty for incorrect responses)'
      : `-${negativeMarks} marks deducted for every incorrect response`;

    const instructionsText = `Official Examination Blueprint & Pattern Instructions (${examName}${subName ? ` - ${subName}` : ''}):
1. Pattern & Structure: This paper contains ${qCount} Multiple Choice Questions (MCQs) carrying a total of ${tMarks} marks.
2. Examination Duration: Overall test timer is set to ${duration} minutes. The countdown starts as soon as you begin the test.
3. Marking Scheme:
   • Correct Answer: +${positiveMarks} mark(s) per question.
   • Negative Penalty: ${negText}.
   • Unattempted: 0 marks.
4. Navigation: Candidates can freely jump between questions using the standard CBT Question Palette.
5. Review Feature: Any doubtful question can be Marked for Review (Violet status) and revisited before final submission.
6. Live Analytics & Results: Test auto-submits when the timer reaches 00:00. Detailed All-India Rank, percentile score, accuracy metrics, and step-by-step verified solutions will be generated instantly.
7. Conduct Rules: Switching browser tabs or minimizing the test window will log proctoring warnings.`;

    setDescription(instructionsText);
  };

  const createTestMutation = useMutation({
    mutationFn: (payload: any) => testsApi.createWithQuestions(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      alert('🎉 Test Paper Published Successfully to MongoDB!');
      navigate('/mock-tests');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to publish test paper');
    }
  });

  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteModalContent, setPasteModalContent] = useState('');

  // Comprehensive JSON test paper importer supporting both full mock papers and questions arrays
  const importFullTestFromJSON = (data: any) => {
    if (data.test_title || data.title) setTitle(data.test_title || data.title);
    if (data.description) setDescription(data.description);
    if (data.total_time_minutes || data.duration) setDuration(Number(data.total_time_minutes || data.duration));
    if (data.marking_scheme?.correct !== undefined) setPositiveMarks(Number(data.marking_scheme.correct));
    else if (data.positiveMarks !== undefined) setPositiveMarks(Number(data.positiveMarks));
    if (data.marking_scheme?.incorrect !== undefined) setNegativeMarks(Math.abs(Number(data.marking_scheme.incorrect)));
    else if (data.negativeMarks !== undefined) setNegativeMarks(Math.abs(Number(data.negativeMarks)));
    if (data.type) setTestType(data.type);
    if (data.difficulty) setDifficulty(data.difficulty);
    if (data.status) setStatus(data.status);

    const examQuery = data.exam || data.examId || data.examName;
    if (examQuery && exams.length > 0) {
      const q = String(examQuery).toLowerCase().trim();
      const match = exams.find((ex: any) => 
        ex._id === examQuery ||
        ex.name?.toLowerCase() === q ||
        ex.name?.toLowerCase().includes(q) ||
        q.includes(ex.name?.toLowerCase()) ||
        ex.shortName?.toLowerCase() === q
      );
      if (match) setExamId(match._id);
    }

    if (Array.isArray(data.sections) && data.sections.length > 0) {
      const mappedSections: SectionDraft[] = data.sections.map((sec: any, sIdx: number) => {
        const rawQs = Array.isArray(sec.questions) ? sec.questions : [];
        const parsedQuestions = parseJsonQuestions(rawQs, sec.section_name || sec.name || `Section ${sIdx + 1}`);
        const posM = Number(data.marking_scheme?.correct ?? sec.positiveMarks ?? positiveMarks ?? 1);
        const negM = Math.abs(Number(data.marking_scheme?.incorrect ?? sec.negativeMarks ?? negativeMarks ?? 0.25));

        return {
          id: sec.section_id || sec.id || `sec_${sIdx + 1}`,
          name: sec.section_name || sec.name || `Section ${sIdx + 1}`,
          subjectId: sec.subjectId || '',
          positiveMarks: posM,
          negativeMarks: negM,
          rawText: JSON.stringify(rawQs, null, 2),
          parsedQuestions
        };
      });

      setSections(mappedSections);
      setActiveSectionIndex(0);
      setCurrentStep(2);
      const totalParsed = mappedSections.reduce((a, s) => a + s.parsedQuestions.filter(q => q.isValid).length, 0);
      alert(`🎉 Successfully parsed test paper with ${mappedSections.length} sections and ${totalParsed} questions!`);
      return true;
    } else {
      const directQs = Array.isArray(data.questions) ? data.questions :
        (Array.isArray(data.items) ? data.items :
        (Array.isArray(data.data) ? data.data :
        (Array.isArray(data.mcqs) ? data.mcqs :
        (Array.isArray(data.questionBank) ? data.questionBank :
        (Array.isArray(data.paper?.questions) ? data.paper.questions :
        (Array.isArray(data.test?.questions) ? data.test.questions :
        (Array.isArray(data) ? data : null)))))));

      if (Array.isArray(directQs) && directQs.length > 0) {
        const parsedQuestions = parseJsonQuestions(directQs, 'General');
        setSections([
          {
            id: 'sec_1',
            name: 'Section 1',
            subjectId: '',
            positiveMarks: positiveMarks || 2,
            negativeMarks: negativeMarks || 0.5,
            rawText: JSON.stringify(directQs, null, 2),
            parsedQuestions
          }
        ]);
        setActiveSectionIndex(0);
        setCurrentStep(2);
        alert(`🎉 Successfully parsed test paper with ${parsedQuestions.length} questions!`);
        return true;
      }
    }
    return false;
  };

  // Handle auto parsing when raw paper text changes for active section
  const handleRawTextChange = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed.sections) && parsed.sections.length > 1) {
          const success = importFullTestFromJSON(parsed);
          if (success) return;
        }
      } catch {
        // Continue to single section parsing
      }
    }

    const activeSec = sections[activeSectionIndex];
    const parsed = parseRawExamPaper(text, activeSec.name);

    const updated = [...sections];
    updated[activeSectionIndex] = {
      ...activeSec,
      rawText: text,
      parsedQuestions: parsed
    };
    setSections(updated);
  };

  // Load rich sample raw paper
  const handleLoadSamplePaper = () => {
    const samplePaperQuant = `1. If the ratio of speed of two trains is 7:8 and the second train runs 400 km in 4 hours, then the speed of the first train is:
A. 70 km/hr
B. 75 km/hr
C. 87.5 km/hr
D. 90 km/hr
Ans: C
Explanation: Speed of 2nd train = 400/4 = 100 km/hr. Since ratio is 7:8, speed of 1st train = (7/8) * 100 = 87.5 km/hr.

2. What will be the compound interest on a sum of Rs. 25,000 after 3 years at the rate of 12% per annum?
A. Rs. 10,123.20
B. Rs. 10,140.00
C. Rs. 9,850.50
D. Rs. 10,250.00
Ans: A
Explanation: Amount = 25000 * (1 + 12/100)^3 = 25000 * (1.12)^3 = 25000 * 1.404928 = Rs. 35,123.20. CI = 35123.20 - 25000 = Rs. 10,123.20.

3. The average of 11 results is 50. If the average of first 6 results is 49 and that of the last 6 results is 52, find the sixth result:
A. 52
B. 56
C. 48
D. 50
Ans: B
Explanation: Total of 11 = 11*50 = 550. Sum of first 6 = 6*49 = 294. Sum of last 6 = 6*52 = 312. 6th result = (294 + 312) - 550 = 606 - 550 = 56.`;

    const samplePaperGA = `1. Who among the following appointed the Simon Commission in 1927?
A. Lord Irwin
B. Lord Birkenhead
C. Lord Chelmsford
D. Lord Reading
Ans: B
Explanation: Lord Birkenhead, the then Secretary of State for India, appointed the Simon Commission in November 1927.

2. Which river is known as the 'Sorrow of Bihar'?
A. Gandak
B. Kosi
C. Son
D. Ghaghara
Ans: B
Explanation: The Kosi River is known as the Sorrow of Bihar due to its frequent and devastating annual floods.`;

    const updated = [...sections];
    updated[0].rawText = samplePaperQuant;
    updated[0].parsedQuestions = parseRawExamPaper(samplePaperQuant, updated[0].name);

    if (updated[2]) {
      updated[2].rawText = samplePaperGA;
      updated[2].parsedQuestions = parseRawExamPaper(samplePaperGA, updated[2].name);
    }

    setSections(updated);
    setTitle('SSC CGL Tier-1 2026 Official Speed Mega Mock');
    setDescription('Comprehensive 4-section full mock test with server authoritative timer.');
    if (exams.length > 0) setExamId(exams[0]._id);
  };

  const handleJSONPaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const data = JSON.parse(content);
        const success = importFullTestFromJSON(data);
        if (!success) {
          alert('Could not extract sections or questions from JSON file.');
        }
      } catch (err: any) {
        alert(`Failed to parse JSON file: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadTestJSONTemplate = () => {
    const templateData = {
      title: "SSC CGL 2026 Tier-1 Official Full Mock Paper #1",
      description: "Authentic 100-Question Multi-Section Computer Based Test strictly following latest examination blueprint.",
      examId: exams[0]?._id || "EXAM_ID_HERE",
      duration: 60,
      positiveMarks: 2,
      negativeMarks: 0.5,
      type: "full_mock",
      difficulty: "medium",
      status: "scheduled",
      sections: [
        {
          name: "General Intelligence & Reasoning",
          positiveMarks: 2,
          negativeMarks: 0.5,
          questions: [
            {
              questionText: "Select the related letter-pair from the given alternatives: EF : OP :: ? : ?",
              options: [
                { id: "A", text: "IJ : ST" },
                { id: "B", text: "KL : QR" },
                { id: "C", text: "GH : UV" },
                { id: "D", text: "LM : WX" }
              ],
              correctAnswer: "A",
              explanation: "E(+10) = O, F(+10) = P. Similarly, I(+10) = S, J(+10) = T.",
              difficulty: "easy"
            }
          ]
        },
        {
          name: "Quantitative Aptitude",
          positiveMarks: 2,
          negativeMarks: 0.5,
          questions: [
            {
              questionText: "A shopkeeper marks an article at Rs. 500 and gives a 10% discount. Find the selling price.",
              options: [
                { id: "A", text: "Rs. 450" },
                { id: "B", text: "Rs. 460" },
                { id: "C", text: "Rs. 440" },
                { id: "D", text: "Rs. 475" }
              ],
              correctAnswer: "A",
              explanation: "SP = 500 - (10% of 500) = 500 - 50 = Rs. 450.",
              difficulty: "easy"
            }
          ]
        }
      ]
    };

    const blob = new Blob([JSON.stringify(templateData, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'examlyn_test_paper_upload_template.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAddSection = () => {
    const newId = `sec_${Date.now()}`;
    setSections([
      ...sections,
      {
        id: newId,
        name: `Section ${sections.length + 1}`,
        subjectId: '',
        positiveMarks: 2,
        negativeMarks: 0.50,
        rawText: '',
        parsedQuestions: []
      }
    ]);
    setActiveSectionIndex(sections.length);
  };

  const handleRemoveSection = (idx: number) => {
    if (sections.length <= 1) {
      alert('A test paper must contain at least 1 section.');
      return;
    }
    const updated = sections.filter((_, i) => i !== idx);
    setSections(updated);
    setActiveSectionIndex(Math.max(0, idx - 1));
  };

  // Calculate totals
  const totalQuestions = sections.reduce((acc, sec) => acc + sec.parsedQuestions.filter(q => q.isValid).length, 0);
  const totalTestMarks = sections.reduce((acc, sec) => acc + (sec.parsedQuestions.filter(q => q.isValid).length * sec.positiveMarks), 0);

  const handlePublish = () => {
    if (!title.trim() || !examId) {
      alert('Please specify Test Title and Exam in Step 1.');
      setCurrentStep(1);
      return;
    }

    if (totalQuestions === 0) {
      alert('No valid questions found across sections. Paste raw questions into at least 1 section.');
      setCurrentStep(2);
      return;
    }

    const isLiveSelected = testType === 'live' || status === 'live';
    const isPyqSelected = testType === 'pyq';

    // Auto-generate instructions if description was left empty
    let finalDesc = description.trim();
    if (!finalDesc) {
      const selectedExam = exams.find((ex: any) => ex._id === examId);
      const selectedSub = subjects.find((s: any) => s._id === subjectId);
      const examName = selectedExam?.name || 'Competitive Examination';
      const subName = selectedSub?.name || sections[0]?.name || '';
      const negText = Number(negativeMarks) === 0 ? 'NO Negative Marking (0 penalty)' : `-${negativeMarks} marks deducted per wrong answer`;
      finalDesc = `Official Guidelines for ${title} (${examName}${subName ? ` - ${subName}` : ''}):\n` +
        `1. Contains ${totalQuestions} MCQs carrying ${totalTestMarks || (totalQuestions * positiveMarks)} total marks.\n` +
        `2. Total duration: ${duration} minutes.\n` +
        `3. Marking: +${positiveMarks} correct, ${negText}.\n` +
        `4. Free navigation across questions and sections with verified solutions upon submission.`;
    }

    const payload = {
      title,
      description: finalDesc,
      examId,
      subjectId: subjectId || sections[0]?.subjectId || undefined,
      topic: topic.trim(),
      difficulty,
      type: testType,
      isSamplePaper: testType === 'sample_paper' || testType === 'model_paper',
      board: (testType === 'sample_paper' || testType === 'model_paper') ? board : undefined,
      classLevel: (testType === 'sample_paper' || testType === 'model_paper') ? classLevel : undefined,
      mode,
      isLive: isLiveSelected,
      liveStartDate: isLiveSelected && liveStartDate ? new Date(liveStartDate) : undefined,
      liveEndDate: isLiveSelected && liveEndDate ? new Date(liveEndDate) : undefined,
      isPyq: isPyqSelected,
      year: isPyqSelected && year ? Number(year) : undefined,
      shift: isPyqSelected && shift ? shift.trim() : undefined,
      duration: Number(duration) || 60,
      totalMarks: totalTestMarks || (totalQuestions * positiveMarks) || 50,
      positiveMarks: Number(positiveMarks),
      negativeMarks: Number(negativeMarks),
      sections: sections.map(sec => ({
        id: sec.id,
        name: sec.name,
        subjectId: sec.subjectId || subjectId || undefined,
        positiveMarks: Number(sec.positiveMarks),
        negativeMarks: Number(sec.negativeMarks),
        questions: sec.parsedQuestions.filter(q => q.isValid).map(q => ({
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          difficulty: q.difficulty
        }))
      })),
      status
    };

    createTestMutation.mutate(payload);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FileCode className="w-5 h-5 text-indigo-400" />
            Advanced Test Paper Creation & Upload Studio
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Create multi-sectional test papers with automated Word/Text question paper tokenizer, answer key validator, and sectional timer rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsPasteModalOpen(true)}
            leftIcon={<ClipboardList className="w-3.5 h-3.5" />}
            className="bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/30 font-bold text-xs"
          >
            📋 Paste Full Test JSON
          </Button>

          <label className="cursor-pointer">
            <span className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Upload File
            </span>
            <input
              type="file"
              accept=".json"
              onChange={handleJSONPaperUpload}
              className="hidden"
            />
          </label>

          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadTestJSONTemplate}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            JSON Template
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleLoadSamplePaper}
            leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
          >
            Load Sample
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/mock-tests')}
          >
            Back
          </Button>
        </div>
      </div>

      {/* ── 3-STEP PROGRESS STEPPER ── */}
      <div className="grid grid-cols-3 gap-3 bg-slate-900/80 p-2.5 rounded-2xl border border-slate-800 text-xs select-none">
        <button
          onClick={() => setCurrentStep(1)}
          className={`flex items-center gap-2 p-2.5 rounded-xl transition-all ${
            currentStep === 1
              ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-slate-950 flex items-center justify-center font-mono text-[10px]">1</span>
          <span>1. Test Blueprint & Rules</span>
        </button>

        <button
          onClick={() => setCurrentStep(2)}
          className={`flex items-center gap-2 p-2.5 rounded-xl transition-all ${
            currentStep === 2
              ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-slate-950 flex items-center justify-center font-mono text-[10px]">2</span>
          <span>2. Sections & Paper Parser ({totalQuestions} Qs)</span>
        </button>

        <button
          onClick={() => setCurrentStep(3)}
          className={`flex items-center gap-2 p-2.5 rounded-xl transition-all ${
            currentStep === 3
              ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-slate-950 flex items-center justify-center font-mono text-[10px]">3</span>
          <span>3. Audit & Publish to MongoDB</span>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STEP 1: BLUEPRINT & EXAM CONFIG
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 1 && (
        <Card className="p-6 space-y-5 border-slate-800">
          {/* Quick JSON Ingestion Banner */}
          <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">
                  Have a Full Test Paper in JSON? (SBI, SSC, Railway, State Exams)
                </h4>
                <p className="text-[11px] text-indigo-300/80">
                  Import multi-sectional question paper JSON with duration, negative marks, questions, passages & solutions automatically.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsPasteModalOpen(true)}
                leftIcon={<ClipboardList className="w-3.5 h-3.5" />}
                className="bg-indigo-600 hover:bg-indigo-500 font-bold text-xs"
              >
                Paste Full JSON
              </Button>
              <label className="cursor-pointer">
                <span className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-all flex items-center gap-1">
                  <Upload className="w-3 h-3" /> Upload File
                </span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleJSONPaperUpload}
                  className="hidden"
                />
              </label>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadTestJSONTemplate}
                leftIcon={<Download className="w-3 h-3" />}
              >
                Template
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              Test Paper Blueprint
            </h3>
            <Badge variant="primary">Phase 1</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Test Paper Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. BSEB Class 10 - Mathematics - Mock Paper 01"
              required
            />

            <Select
              label="Target Competitive Exam *"
              value={examId}
              onChange={(e) => handleExamChange(e.target.value)}
              required
            >
              <option value="">Select Exam</option>
              {exams.map((e: any) => (
                <option key={e._id} value={e._id}>{e.name} ({e.conductingBody})</option>
              ))}
            </Select>

            <Select
              label="Target Primary Subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                // Also update default subjectId for Section 1 if unset
                if (sections.length > 0 && !sections[0].subjectId) {
                  const updated = [...sections];
                  updated[0].subjectId = e.target.value;
                  setSections(updated);
                }
              }}
            >
              <option value="">Auto-Detect from Sections / Exam</option>
              {subjects.map((s: any) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <Select
              label="Destination Section *"
              value={testType}
              onChange={(e) => {
                const newType = e.target.value as any;
                setTestType(newType);
                if (newType === 'sample_paper') {
                  setNegativeMarks(0);
                  setPositiveMarks(1);
                  setDuration(195);
                  if (sections.length > 0) {
                    const updated = [...sections];
                    updated[0].negativeMarks = 0;
                    updated[0].positiveMarks = 1;
                    setSections(updated);
                  }
                }
              }}
            >
              <option value="full_mock">🏆 Full Length Mocks (/user/tests)</option>
              <option value="sample_paper">📄 Board Model Paper / Sample Paper (/user/sample-papers)</option>
              <option value="sectional">📑 Subject Sectional Test</option>
              <option value="topic_wise">🎯 Topic Drills & Practice</option>
              <option value="pyq">📚 Past 10 Yrs PYQ Shifts</option>
              <option value="live">🔴 Live Mega Mock Arena</option>
              <option value="practice">⚡ Quick Practice Set</option>
            </Select>

            {testType === 'sample_paper' && (
              <>
                <Select
                  label="Education Board *"
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                >
                  <option value="BSEB">BSEB (Bihar Board)</option>
                  <option value="CBSE">CBSE Board</option>
                  <option value="UPMSP">UPMSP (UP Board)</option>
                  <option value="ICSE">CISCE / ICSE</option>
                  <option value="STATE_BOARD">Other State Board</option>
                </Select>

                <Select
                  label="Class / Standard *"
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                >
                  <option value="Class 10">Class 10 (Matric)</option>
                  <option value="Class 12">Class 12 (Inter)</option>
                  <option value="Class 9">Class 9</option>
                  <option value="Class 11">Class 11</option>
                </Select>
              </>
            )}

            <Select
              label="Attempt Mode *"
              value={mode}
              onChange={(e) => setMode(e.target.value as any)}
            >
              <option value="hybrid">⚡ Hybrid (Online CBT + OMR)</option>
              <option value="online_cbt">💻 Online CBT Only</option>
              <option value="offline_omr">📝 Printable OMR Only</option>
            </Select>

            <Input
              label="Duration (Mins) *"
              type="number"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              required
            />

            <Input
              label="Positive Mark (+) *"
              type="number"
              step="0.25"
              value={positiveMarks}
              onChange={(e) => {
                const val = Number(e.target.value);
                setPositiveMarks(val);
                // Sync section positive marks if standard
                if (sections.length === 1) {
                  const updated = [...sections];
                  updated[0].positiveMarks = val;
                  setSections(updated);
                }
              }}
              required
            />

            <Input
              label="Negative Penalty (-) *"
              type="number"
              step="0.05"
              value={negativeMarks}
              onChange={(e) => {
                const val = Number(e.target.value);
                setNegativeMarks(val);
                // Sync section negative marks if standard
                if (sections.length === 1) {
                  const updated = [...sections];
                  updated[0].negativeMarks = val;
                  setSections(updated);
                }
              }}
              required
            />

            <Select
              label="Publish Status *"
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
            >
              <option value="scheduled">Active / Live for All Candidates</option>
              <option value="live">Live Mega Mock Arena</option>
              <option value="draft">Save as Draft (Hidden)</option>
            </Select>
          </div>

          {/* Conditional PYQ Details */}
          {testType === 'pyq' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30">
              <Input
                label="PYQ Examination Year *"
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                placeholder="e.g. 2024 or 2025"
                required
              />
              <Input
                label="Examination Shift / Paper Shift *"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                placeholder="e.g. Shift 1, Morning Shift, or 24 Feb Shift 2"
                required
              />
            </div>
          )}

          {/* Conditional Live Arena Date/Time */}
          {(testType === 'live' || status === 'live') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30">
              <Input
                label="Live Window Starts (Date & Time)"
                type="datetime-local"
                value={liveStartDate}
                onChange={(e) => setLiveStartDate(e.target.value)}
              />
              <Input
                label="Live Window Ends (Date & Time)"
                type="datetime-local"
                value={liveEndDate}
                onChange={(e) => setLiveEndDate(e.target.value)}
              />
            </div>
          )}

          {testType === 'topic_wise' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <Input
                label="Topic / Chapter Name *"
                placeholder="e.g. Simple & Compound Interest"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />

              <Select
                label="Difficulty Level"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
              >
                <option value="easy">Easy (Foundational)</option>
                <option value="medium">Moderate (Exam Standard)</option>
                <option value="hard">Hard (Advanced Level)</option>
                <option value="all_levels">Mixed Levels</option>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between pb-1">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                Examination Guidelines & Pattern Instructions
              </label>
              <button
                type="button"
                onClick={handleAutoGenerateInstructions}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1.5 transition-colors bg-indigo-950/60 hover:bg-indigo-900/60 px-3 py-1 rounded-lg border border-indigo-500/30"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Auto-Generate Syllabus Instructions
              </button>
            </div>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Official instructions shown to candidates before starting... (or click Auto-Generate above)"
              rows={4}
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <Button onClick={() => setCurrentStep(2)} rightIcon={<ArrowRight className="w-4 h-4" />}>
              Proceed to Question Paper Parser
            </Button>
          </div>
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 2: MULTI-SECTION PAPER PARSER
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 2 && (
        <div className="space-y-4">
          {/* Section Navigation Pills */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            <div className="flex items-center gap-2">
              {sections.map((sec, idx) => {
                const count = sec.parsedQuestions.filter(q => q.isValid).length;
                return (
                  <button
                    key={sec.id}
                    onClick={() => setActiveSectionIndex(idx)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                      activeSectionIndex === idx
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                        : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{sec.name}</span>
                    <Badge variant={count > 0 ? 'success' : 'default'} size="sm">
                      {count} Qs
                    </Badge>
                  </button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleAddSection}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Section
            </Button>
          </div>

          {/* Active Section Workspace */}
          {sections[activeSectionIndex] && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Section Rules & Raw Textarea */}
              <div className="lg:col-span-6 space-y-4">
                <Card className="p-5 space-y-4 border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      <h3 className="text-sm font-bold text-slate-100">
                        Configure {sections[activeSectionIndex].name}
                      </h3>
                    </div>
                    {sections.length > 1 && (
                      <button
                        onClick={() => handleRemoveSection(activeSectionIndex)}
                        className="text-xs text-rose-400 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Section
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Input
                      label="Section Name"
                      value={sections[activeSectionIndex].name}
                      onChange={(e) => {
                        const updated = [...sections];
                        updated[activeSectionIndex].name = e.target.value;
                        setSections(updated);
                      }}
                    />
                    <Select
                      label="Section Subject"
                      value={sections[activeSectionIndex].subjectId || subjectId || ''}
                      onChange={(e) => {
                        const updated = [...sections];
                        updated[activeSectionIndex].subjectId = e.target.value;
                        setSections(updated);
                      }}
                    >
                      <option value="">Match Test Subject</option>
                      {subjects.map((s: any) => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                      ))}
                    </Select>
                    <Input
                      label="Marks / Correct"
                      type="number"
                      step="0.25"
                      value={sections[activeSectionIndex].positiveMarks}
                      onChange={(e) => {
                        const updated = [...sections];
                        updated[activeSectionIndex].positiveMarks = Number(e.target.value);
                        setSections(updated);
                      }}
                    />
                    <Input
                      label="Negative Penalty"
                      type="number"
                      step="0.05"
                      value={sections[activeSectionIndex].negativeMarks}
                      onChange={(e) => {
                        const updated = [...sections];
                        updated[activeSectionIndex].negativeMarks = Number(e.target.value);
                        setSections(updated);
                      }}
                    />
                  </div>

                  {/* Raw Exam Paper Textarea */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-bold text-slate-200 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-indigo-400" />
                        Paste Raw Exam Paper (Word / Markdown / Text)
                      </label>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Auto-extracts Qs, Options A/B/C/D, Ans key, and Solution
                      </span>
                    </div>

                    <textarea
                      value={sections[activeSectionIndex].rawText}
                      onChange={(e) => handleRawTextChange(e.target.value)}
                      placeholder={`1. Type your question here?\nA. Option 1\nB. Option 2\nC. Option 3\nD. Option 4\nAns: B\nExplanation: Step-by-step solution here...\n\n2. Next question prompt...`}
                      className="w-full h-80 bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-100 font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 custom-scrollbar leading-relaxed"
                    />
                  </div>
                </Card>
              </div>

              {/* Right Column: Live Visual Parser Feedback */}
              <div className="lg:col-span-6 space-y-4">
                <Card className="p-5 space-y-3 border-slate-800">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Live Parsed Questions Preview</span>
                    </div>
                    <Badge variant="success" size="sm">
                      {sections[activeSectionIndex].parsedQuestions.filter(q => q.isValid).length} Valid Questions Extracted
                    </Badge>
                  </div>

                  <div className="max-h-[420px] overflow-y-auto space-y-3 custom-scrollbar pr-1">
                    {sections[activeSectionIndex].parsedQuestions.length === 0 ? (
                      <div className="text-center py-16 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                        Paste question text on the left or click 'Load Sample Paper' to see live parsing.
                      </div>
                    ) : (
                      sections[activeSectionIndex].parsedQuestions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className={`p-3.5 rounded-xl border space-y-2 text-xs transition-all ${
                            q.isValid
                              ? 'bg-slate-950/80 border-slate-800'
                              : 'bg-rose-500/5 border-rose-500/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-slate-100">
                              <span className="text-indigo-400 font-mono font-bold mr-1.5">
                                Q{q.questionNumber || qIdx + 1}.
                              </span>
                              {q.questionText}
                            </div>
                            <Badge variant={q.isValid ? 'success' : 'danger'} size="sm">
                              {q.isValid ? `Ans: ${q.correctAnswer}` : 'Error'}
                            </Badge>
                          </div>

                          {/* Options grid */}
                          <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] pt-1">
                            {q.options.map((opt) => (
                              <div
                                key={opt.id}
                                className={`px-2 py-1 rounded border truncate ${
                                  opt.id === q.correctAnswer
                                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 font-bold'
                                    : 'bg-slate-900 border-slate-800 text-slate-400'
                                }`}
                              >
                                {opt.id}. {opt.text}
                              </div>
                            ))}
                          </div>

                          {q.explanation && (
                            <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/60 flex items-start gap-1">
                              <span className="font-bold text-slate-300 shrink-0">Solution:</span>
                              <span className="truncate">{q.explanation}</span>
                            </div>
                          )}

                          {!q.isValid && (
                            <div className="text-rose-400 text-[10px] font-bold flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" /> {q.error}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Stepper Footer */}
          <div className="flex justify-between items-center pt-4 border-t border-slate-800">
            <Button variant="outline" onClick={() => setCurrentStep(1)} leftIcon={<ChevronLeft className="w-4 h-4" />}>
              Back to Blueprint
            </Button>

            <Button onClick={() => setCurrentStep(3)} rightIcon={<ChevronRight className="w-4 h-4" />}>
              Review & Final Audit ({totalQuestions} Total Qs)
            </Button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STEP 3: FINAL AUDIT & PUBLISH TO MONGODB
      ───────────────────────────────────────────────────────────── */}
      {currentStep === 3 && (
        <Card className="p-6 space-y-6 border-slate-800">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-extrabold text-white">Final Exam Paper Verification & Publish</h3>
              <p className="text-xs text-slate-400">Review all sections before creating permanent MongoDB records.</p>
            </div>
            <Badge variant="success">Ready for Release</Badge>
          </div>

          {/* Test Paper Summary Card */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs font-mono">
            <div>
              <div className="text-slate-500">Test Paper Title:</div>
              <div className="text-sm font-bold text-white truncate mt-0.5">{title || 'Exam Paper'}</div>
            </div>
            <div>
              <div className="text-slate-500">Total Questions:</div>
              <div className="text-sm font-bold text-indigo-400 mt-0.5">{totalQuestions} MCQs</div>
            </div>
            <div>
              <div className="text-slate-500">Total Marks:</div>
              <div className="text-sm font-bold text-emerald-400 mt-0.5">{totalTestMarks} Marks</div>
            </div>
            <div>
              <div className="text-slate-500">Exam Duration:</div>
              <div className="text-sm font-bold text-amber-400 mt-0.5">{duration} Minutes</div>
            </div>
          </div>

          {/* Sectional Breakdown Audit Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Section-by-Section Distribution
            </h4>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Section Name</th>
                    <th className="py-2.5 px-3">Valid Questions</th>
                    <th className="py-2.5 px-3">Marks / Correct</th>
                    <th className="py-2.5 px-3">Negative</th>
                    <th className="py-2.5 px-3">Subtotal Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {sections.map((sec) => {
                    const validCount = sec.parsedQuestions.filter(q => q.isValid).length;
                    return (
                      <tr key={sec.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5 px-3 font-sans font-bold text-slate-200">{sec.name}</td>
                        <td className="py-2.5 px-3 font-bold text-indigo-400">{validCount} Questions</td>
                        <td className="py-2.5 px-3 text-emerald-400">+{sec.positiveMarks}</td>
                        <td className="py-2.5 px-3 text-rose-400">-{sec.negativeMarks}</td>
                        <td className="py-2.5 px-3 font-bold text-white">{validCount * sec.positiveMarks} Marks</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl flex items-center gap-3 text-xs text-indigo-200">
            <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0" />
            <span>
              All {totalQuestions} questions will be created in the Question Bank and locked into an immutable test snapshot on MongoDB.
            </span>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-slate-800">
            <Button variant="outline" onClick={() => setCurrentStep(2)} leftIcon={<ChevronLeft className="w-4 h-4" />}>
              Back to Sections
            </Button>

            <Button
              onClick={handlePublish}
              isLoading={createTestMutation.isPending}
              disabled={totalQuestions === 0}
              leftIcon={<Database className="w-4 h-4" />}
            >
              Publish Test Paper to MongoDB
            </Button>
          </div>
        </Card>
      )}

      {/* ── PASTE FULL TEST JSON MODAL ── */}
      {isPasteModalOpen && (
        <Modal
          isOpen={isPasteModalOpen}
          onClose={() => setIsPasteModalOpen(false)}
          title="Paste Full Test Paper JSON (SBI Clerk, SSC, Railway, State PSC, etc.)"
        >
          <div className="space-y-4 p-2">
            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
              Paste your complete multi-section CBT test paper JSON here. It automatically configures title, exam, time duration, positive/negative marking, sections, questions with passages, options (A to E), and solutions.
            </div>
            <textarea
              value={pasteModalContent}
              onChange={(e) => setPasteModalContent(e.target.value)}
              placeholder='Paste full test JSON here... (e.g. { "test_title": "SBI Clerk Prelims Mock 01", "exam": "SBI Clerk Prelims", "total_time_minutes": 60, "sections": [...] })'
              className="w-full h-80 bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-100 font-mono focus:ring-2 focus:ring-indigo-500 custom-scrollbar leading-relaxed"
            />
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsPasteModalOpen(false);
                  setPasteModalContent('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-500 font-bold"
                onClick={() => {
                  if (!pasteModalContent.trim()) {
                    alert('Please paste JSON content first.');
                    return;
                  }
                  try {
                    const parsed = JSON.parse(pasteModalContent.trim());
                    const success = importFullTestFromJSON(parsed);
                    if (success) {
                      setIsPasteModalOpen(false);
                      setPasteModalContent('');
                    } else {
                      alert('Could not parse sections or questions from pasted JSON.');
                    }
                  } catch (err: any) {
                    alert('Invalid JSON: ' + err.message);
                  }
                }}
              >
                Parse & Import Test Paper ➔
              </Button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
};
