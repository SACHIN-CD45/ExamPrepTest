import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Plus,
  Edit2,
  Trash2,
  Search,
  Clock,
  CheckCircle,
  FileText,
  Copy,
  Eye,
  Layers,
  AlertCircle,
  Zap
} from 'lucide-react';
import { examsApi, categoriesApi, statesApi, qualificationsApi, subjectsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface ExamItem {
  _id: string;
  name: string;
  slug: string;
  conductingBody: string;
  categoryIds: any[];
  stateId: any;
  qualificationIds: any[];
  subjectIds: any[];
  description: string;
  eligibility: string;
  duration: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  status: 'draft' | 'published' | 'archived';
  sections: Array<{
    name: string;
    questionsCount: number;
    marks: number;
    positiveMarks: number;
    negativeMarks: number;
  }>;
}

export const ExamsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewExam, setPreviewExam] = useState<ExamItem | null>(null);
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [conductingBody, setConductingBody] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedStateId, setSelectedStateId] = useState<string>('');
  const [selectedQualificationIds, setSelectedQualificationIds] = useState<string[]>([]);
  const [duration, setDuration] = useState<number>(60);
  const [totalMarks, setTotalMarks] = useState<number>(200);
  const [positiveMarks, setPositiveMarks] = useState<number>(2);
  const [negativeMarks, setNegativeMarks] = useState<number>(0.50);
  const [eligibility, setEligibility] = useState('');
  const [description, setDescription] = useState('');

  // Fetch Master Data for dropdowns
  const { data: examsData, isLoading } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: statesData } = useQuery({
    queryKey: ['admin-states'],
    queryFn: () => statesApi.getAll(),
  });

  const { data: qualificationsData } = useQuery({
    queryKey: ['admin-qualifications'],
    queryFn: () => qualificationsApi.getAll(),
  });

  const exams: ExamItem[] = examsData?.exams || [];
  const categories = categoriesData?.categories || [];
  const states = statesData?.states || [];
  const qualifications = qualificationsData?.qualifications || [];

  const createMutation = useMutation({
    mutationFn: (examData: any) => examsApi.create(examData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create exam'),
  });

  const provision15Mutation = useMutation({
    mutationFn: (examId: string) => examsApi.provision15Mocks(examId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      alert(data.message || '🎉 Successfully verified and provisioned 15 Official Full Mocks for this exam!');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to provision 15 mocks'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, examData }: { id: string; examData: any }) => examsApi.update(id, examData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update exam'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => examsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-exams'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Cannot delete exam. Mock tests are linked to it.'),
  });

  const resetForm = () => {
    setEditingExam(null);
    setName('');
    setSlug('');
    setConductingBody('');
    setSelectedCategoryIds([]);
    setSelectedStateId('');
    setSelectedQualificationIds([]);
    setDuration(60);
    setTotalMarks(200);
    setPositiveMarks(2);
    setNegativeMarks(0.50);
    setEligibility('');
    setDescription('');
  };

  const handleOpenEdit = (eItem: ExamItem) => {
    setEditingExam(eItem);
    setName(eItem.name);
    setSlug(eItem.slug);
    setConductingBody(eItem.conductingBody);
    setSelectedCategoryIds(eItem.categoryIds?.map(c => typeof c === 'object' ? c._id : c) || []);
    setSelectedStateId(eItem.stateId?._id || eItem.stateId || '');
    setSelectedQualificationIds(eItem.qualificationIds?.map(q => typeof q === 'object' ? q._id : q) || []);
    setDuration(eItem.duration || 60);
    setTotalMarks(eItem.totalMarks || 200);
    setPositiveMarks(eItem.positiveMarks || 2);
    setNegativeMarks(eItem.negativeMarks || 0.50);
    setEligibility(eItem.eligibility || '');
    setDescription(eItem.description || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !conductingBody.trim()) return;

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      conductingBody,
      categoryIds: selectedCategoryIds,
      stateId: selectedStateId || null,
      qualificationIds: selectedQualificationIds,
      duration: Number(duration) || 60,
      totalMarks: Number(totalMarks) || 200,
      positiveMarks: Number(positiveMarks) || 2,
      negativeMarks: Number(negativeMarks) || 0.50,
      eligibility,
      description,
      status: 'published'
    };

    if (editingExam) {
      updateMutation.mutate({ id: editingExam._id, examData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredExams = exams.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          e.conductingBody.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" />
            Exams Master Registry
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure examination conducting bodies, pattern rules, negative marking (-0.50), and categories.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create New Exam
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search exam name or conducting body..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {['all', 'published', 'draft'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800/60 text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </Card>

      {/* Exams Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading exams from MongoDB...</div>
      ) : exams.length === 0 ? (
        <EmptyState
          icon={<Award className="w-8 h-8 text-indigo-400" />}
          title="No exams created yet"
          description="Create your first competitive examination (e.g. SSC CGL, SBI PO, RRB NTPC, BPSC) to attach mock tests and question banks."
          actionLabel="Create Exam"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExams.map((eItem) => (
            <Card key={eItem._id} hoverEffect className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold tracking-wider uppercase text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
                      {eItem.conductingBody}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-100 mt-1">
                      {eItem.name}
                    </h3>
                  </div>
                  <Badge variant={eItem.status === 'published' ? 'success' : 'default'}>
                    {eItem.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 font-mono">
                  <div>
                    <span className="text-slate-500">Duration: </span>
                    <span className="text-slate-200 font-bold">{eItem.duration} Mins</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Marks: </span>
                    <span className="text-slate-200 font-bold">{eItem.totalMarks} Total</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Correct: </span>
                    <span className="text-emerald-400 font-bold">+{eItem.positiveMarks}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Negative: </span>
                    <span className="text-rose-400 font-bold">-{eItem.negativeMarks}</span>
                  </div>
                </div>

                {eItem.description && (
                  <p className="text-xs text-slate-400 line-clamp-2">{eItem.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => provision15Mutation.mutate(eItem._id)}
                  isLoading={provision15Mutation.isPending && (provision15Mutation.variables as any) === eItem._id}
                  className="border-amber-500/30 text-amber-300 hover:bg-amber-500/10 font-bold text-xs"
                  leftIcon={<Zap className="w-3.5 h-3.5 text-amber-400" />}
                >
                  ⚡ 15 Mocks Bundle
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewExam(eItem)}
                  leftIcon={<Eye className="w-3.5 h-3.5" />}
                >
                  Details
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenEdit(eItem)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <button
                  onClick={() => deleteMutation.mutate(eItem._id)}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                  title="Delete Exam"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── CREATE / EDIT EXAM MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExam ? 'Edit Exam' : 'Create Competitive Exam'}
        subtitle="Specify conducting organization, scheme of examination and eligibility."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Exam Title *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SSC CGL (Tier-1), SBI PO Prelims"
              required
            />

            <Input
              label="Conducting Organization *"
              value={conductingBody}
              onChange={(e) => setConductingBody(e.target.value)}
              placeholder="e.g. Staff Selection Commission (SSC)"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Slug (Optional)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. ssc-cgl-tier-1"
            />

            <Select
              label="Target State (If State Exam)"
              value={selectedStateId}
              onChange={(e) => setSelectedStateId(e.target.value)}
            >
              <option value="">National / All India (Central)</option>
              {states.map((st: any) => (
                <option key={st._id} value={st._id}>
                  {st.name} ({st.code})
                </option>
              ))}
            </Select>
          </div>

          {/* Categories Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Assign Categories
            </label>
            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2.5 bg-slate-950 rounded-xl border border-slate-800">
              {categories.map((c: any) => {
                const isSelected = selectedCategoryIds.includes(c._id);
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedCategoryIds(selectedCategoryIds.filter(id => id !== c._id));
                      } else {
                        setSelectedCategoryIds([...selectedCategoryIds, c._id]);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scheme of Examination */}
          <div className="grid grid-cols-4 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <Input
              label="Duration (Mins)"
              type="number"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
            <Input
              label="Total Marks"
              type="number"
              value={totalMarks}
              onChange={(e) => setTotalMarks(Number(e.target.value))}
            />
            <Input
              label="Marks / Correct"
              type="number"
              step="0.25"
              value={positiveMarks}
              onChange={(e) => setPositiveMarks(Number(e.target.value))}
            />
            <Input
              label="Negative Mark"
              type="number"
              step="0.05"
              value={negativeMarks}
              onChange={(e) => setNegativeMarks(Number(e.target.value))}
            />
          </div>

          <Textarea
            label="Eligibility Criteria"
            value={eligibility}
            onChange={(e) => setEligibility(e.target.value)}
            placeholder="e.g. Bachelor's Degree in any discipline with age 20-30 years..."
          />

          <Textarea
            label="Description & Syllabus"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Official notification summary & syllabus outline..."
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingExam ? 'Update Exam' : 'Create Exam'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      {previewExam && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewExam(null)}
          title={previewExam.name}
          subtitle={`Conducting Authority: ${previewExam.conductingBody}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <div>Duration: <span className="text-white font-bold">{previewExam.duration} Mins</span></div>
              <div>Total Marks: <span className="text-white font-bold">{previewExam.totalMarks}</span></div>
              <div>Positive Marking: <span className="text-emerald-400 font-bold">+{previewExam.positiveMarks}</span></div>
              <div>Negative Marking: <span className="text-rose-400 font-bold">-{previewExam.negativeMarks}</span></div>
            </div>

            {previewExam.eligibility && (
              <div>
                <div className="font-bold text-slate-200 mb-1">Eligibility Criteria</div>
                <p className="text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                  {previewExam.eligibility}
                </p>
              </div>
            )}

            {previewExam.description && (
              <div>
                <div className="font-bold text-slate-200 mb-1">Description & Syllabus</div>
                <p className="text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                  {previewExam.description}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
