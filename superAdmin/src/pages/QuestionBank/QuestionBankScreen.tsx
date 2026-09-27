import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Plus,
  Edit2,
  Trash2,
  Search,
  FileSpreadsheet,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  BookOpen,
  Filter
} from 'lucide-react';
import { questionsApi, subjectsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface QuestionItem {
  _id: string;
  questionText: string;
  questionType?: string;
  imageUrl?: string;
  diagramUrl?: string;
  options: Array<{ id: string; text: string; image?: string; imageUrl?: string }>;
  correctAnswer: string;
  explanation: string;
  subjectId: any;
  topic?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  language?: 'en' | 'hi' | 'both';
  status: 'draft' | 'published' | 'archived';
  createdAt: string;
}

export const QuestionBankScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState<QuestionItem | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);

  // Form State
  const [questionText, setQuestionText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('A');
  const [explanation, setExplanation] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  // Fetch paginated questions from backend
  const { data, isLoading } = useQuery({
    queryKey: ['admin-questions', page, searchQuery, selectedSubject, selectedDifficulty],
    queryFn: () => questionsApi.getPaginated({
      page,
      limit: 15,
      search: searchQuery || undefined,
      subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
      difficulty: selectedDifficulty !== 'all' ? selectedDifficulty : undefined
    }),
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const questions: QuestionItem[] = data?.questions || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };
  const subjects = subjectsData?.subjects || [];

  const createMutation = useMutation({
    mutationFn: (qData: any) => questionsApi.create(qData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create question'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, qData }: { id: string; qData: any }) => questionsApi.update(id, qData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update question'),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => questionsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-questions'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to archive question'),
  });

  const resetForm = () => {
    setEditingQuestion(null);
    setQuestionText('');
    setImageUrl('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectAnswer('A');
    setExplanation('');
    setSubjectId(subjects[0]?._id || '');
    setTopic('');
    setDifficulty('medium');
  };

  const handleOpenEdit = (q: QuestionItem) => {
    setEditingQuestion(q);
    setQuestionText(q.questionText);
    setImageUrl(q.imageUrl || q.diagramUrl || '');
    setOptA(q.options?.find(o => o.id === 'A')?.text || '');
    setOptB(q.options?.find(o => o.id === 'B')?.text || '');
    setOptC(q.options?.find(o => o.id === 'C')?.text || '');
    setOptD(q.options?.find(o => o.id === 'D')?.text || '');
    setCorrectAnswer(q.correctAnswer || '');
    setExplanation(q.explanation || '');
    setSubjectId(q.subjectId?._id || q.subjectId || '');
    setTopic(q.topic || '');
    setDifficulty(q.difficulty || 'medium');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !optA.trim() || !optB.trim()) return;

    const payload = {
      questionText,
      imageUrl: imageUrl.trim() || undefined,
      diagramUrl: imageUrl.trim() || undefined,
      options: [
        { id: 'A', text: optA },
        { id: 'B', text: optB },
        { id: 'C', text: optC },
        { id: 'D', text: optD },
      ].filter(o => o.text.trim().length > 0),
      correctAnswer,
      correctOptionId: correctAnswer,
      explanation,
      subjectId: subjectId || subjects[0]?._id,
      topic: topic.trim(),
      difficulty,
      status: 'published'
    };

    if (editingQuestion) {
      updateMutation.mutate({ id: editingQuestion._id, qData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-400" />
            Question Bank Master
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Server-side paginated MCQ repository with 4 options and verified analytical solutions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => navigate('/questions/import')}
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-400" />}
          >
            Bulk CSV Upload
          </Button>

          <Button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Single MCQ
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4 flex flex-col md:flex-row items-center gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search questions or solutions..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto grow justify-end">
          <select
            value={selectedSubject}
            onChange={(e) => { setSelectedSubject(e.target.value); setPage(1); }}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s: any) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => { setSelectedDifficulty(e.target.value); setPage(1); }}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </Card>

      {/* Question Table / Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading Question Bank from MongoDB...</div>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="w-8 h-8 text-indigo-400" />}
          title="No questions in bank yet"
          description="Create your first MCQ question or use the Bulk CSV Importer to upload hundreds of questions at once."
          actionLabel="Create Single Question"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {questions.map((q, idx) => (
              <Card key={q._id} className="p-4 space-y-3 border-slate-800 hover:border-slate-700/80">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 grow">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-indigo-400 font-bold">
                        #{(page - 1) * 15 + idx + 1}
                      </span>
                      <Badge variant="primary" size="sm">
                        {q.subjectId?.name || 'General'}
                      </Badge>
                      <Badge
                        variant={q.difficulty === 'easy' ? 'success' : q.difficulty === 'hard' ? 'danger' : 'warning'}
                        size="sm"
                      >
                        {q.difficulty}
                      </Badge>
                      {q.topic && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 font-semibold border border-amber-500/20">
                          {q.topic}
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold text-slate-100 leading-relaxed">
                      {q.questionText}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewQuestion(q)}
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      Preview
                    </Button>
                    <button
                      onClick={() => handleOpenEdit(q)}
                      className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
                      title="Edit Question"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => archiveMutation.mutate(q._id)}
                      className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800"
                      title="Archive Question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Options preview pills */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-800/60 text-xs font-mono">
                  {q.options?.map((opt) => (
                    <div
                      key={opt.id}
                      className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 truncate ${
                        opt.id === q.correctAnswer
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-bold'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="shrink-0">{opt.id}.</span>
                      <span className="truncate">{opt.text}</span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          {/* Server-side Pagination Bar */}
          <div className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
            <div className="text-slate-400">
              Showing page <span className="font-bold text-white">{pagination.page}</span> of{' '}
              <span className="font-bold text-white">{pagination.totalPages || 1}</span> ({pagination.total} total questions)
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(page + 1)}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE / EDIT QUESTION MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingQuestion ? 'Edit MCQ Question' : 'Add MCQ to Question Bank'}
        subtitle="Provide question prompt, 4 choices, correct answer badge and solution."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Subject *"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              required
            >
              {subjects.map((s: any) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </Select>

            <Select
              label="Difficulty Level"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </Select>
          </div>

          <Input
            label="Topic / Chapter (Optional)"
            placeholder="e.g. Percentage & Profit Loss, Coding-Decoding, Indian Polity"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />

          <Textarea
            label="Question Prompt / Text *"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Type the complete examination question text..."
            required
          />

          <div className="space-y-1.5">
            <Input
              label="Diagram / Figure Image URL (Optional)"
              placeholder="https://... image link or data URL for diagrams/charts"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
            {imageUrl.trim() && (
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-3">
                <img
                  src={imageUrl.trim()}
                  alt="Question Diagram Preview"
                  className="w-14 h-14 object-contain rounded bg-white p-1 border border-slate-700"
                  onError={(e) => { (e.currentTarget as any).style.display = 'none'; }}
                />
                <span className="text-[11px] text-slate-400">Diagram / Figure live thumbnail</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-300">
              Multiple Choice Options *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Option A text"
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                leftIcon={<span className="font-bold text-xs">A.</span>}
                required
              />
              <Input
                placeholder="Option B text"
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                leftIcon={<span className="font-bold text-xs">B.</span>}
                required
              />
              <Input
                placeholder="Option C text"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                leftIcon={<span className="font-bold text-xs">C.</span>}
              />
              <Input
                placeholder="Option D text"
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                leftIcon={<span className="font-bold text-xs">D.</span>}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Correct Answer Key *"
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
            >
              <option value="A">Option A</option>
              <option value="B">Option B</option>
              <option value="C">Option C</option>
              <option value="D">Option D</option>
            </Select>
          </div>

          <Textarea
            label="Step-by-Step Analytical Explanation *"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain why the answer is correct with formulas or steps..."
            required
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingQuestion ? 'Update Question' : 'Save to Question Bank'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Question Modal */}
      {previewQuestion && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewQuestion(null)}
          title="Question Bank Preview"
          subtitle={`Subject: ${previewQuestion.subjectId?.name || 'General'} • Difficulty: ${previewQuestion.difficulty}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-sm font-semibold text-slate-100">
              {previewQuestion.questionText}
            </div>

            {(previewQuestion.imageUrl || previewQuestion.diagramUrl) && (
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-400 self-start mb-2 uppercase tracking-wider">Reference Diagram / Figure</span>
                <img
                  src={previewQuestion.imageUrl || previewQuestion.diagramUrl}
                  alt="Question Diagram"
                  className="max-h-56 max-w-full rounded-lg object-contain bg-white/5 p-1 border border-slate-700"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="font-bold text-slate-300">Options:</div>
              {previewQuestion.options?.map((opt) => (
                <div
                  key={opt.id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    opt.id === previewQuestion.correctAnswer
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 font-bold'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center font-mono">
                      {opt.id}
                    </span>
                    <span>{opt.text}</span>
                  </div>
                  {opt.id === previewQuestion.correctAnswer && (
                    <Badge variant="success">Correct Answer</Badge>
                  )}
                </div>
              ))}
            </div>

            {previewQuestion.explanation && (
              <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl space-y-1">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Analytical Explanation</span>
                </div>
                <p className="text-slate-300 leading-relaxed">{previewQuestion.explanation}</p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
