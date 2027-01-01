import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Video,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Users,
  PlayCircle,
  Lock,
  Unlock,
  FileText,
  X,
  CheckCircle2,
  BookOpen,
  AlertCircle
} from 'lucide-react';
import { coursesApi, categoriesApi, examsApi, testsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, Card, EmptyState } from '../../components/ui';

export const CoursesAdminScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any | null>(null);
  const [managingCourse, setManagingCourse] = useState<any | null>(null);
  const [editingLecture, setEditingLecture] = useState<any | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'courses' | 'enrollments'>('courses');

  // Course form state
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    thumbnailUrl: '',
    categoryId: '',
    examId: '',
    targetLabel: '',
    instructorName: 'Examlyn Faculty',
    language: 'Bilingual',
    isFree: true,
    price: 0,
    originalPrice: 0,
    validityDays: 365,
    syllabusHighlights: '',
    isPublished: true,
    isFeatured: false
  });

  // Lecture form state
  const [lecForm, setLecForm] = useState({
    chapterName: 'Chapter 1: Foundations',
    subjectName: '',
    title: '',
    description: '',
    videoUrl: '',
    durationMinutes: 30,
    order: 1,
    isFreePreview: false,
    notesPdfUrl: '',
    linkedTestId: ''
  });

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => coursesApi.getAll(),
  });
  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });
  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });
  const { data: testsData } = useQuery({
    queryKey: ['admin-tests-for-lectures'],
    queryFn: () => testsApi.getAll(),
  });
  const { data: enrollData } = useQuery({
    queryKey: ['admin-enrollments'],
    queryFn: () => coursesApi.getEnrollments(),
    enabled: activeTab === 'enrollments',
  });
  const { data: lecturesData, refetch: refetchLectures } = useQuery({
    queryKey: ['admin-course-lectures', managingCourse?._id],
    queryFn: () => coursesApi.getLectures(managingCourse._id),
    enabled: Boolean(managingCourse?._id),
  });

  const courses: any[] = coursesData?.courses || [];
  const categories: any[] = categoriesData?.categories || [];
  const exams: any[] = examsData?.exams || [];
  const tests: any[] = testsData?.tests || [];
  const lectures: any[] = lecturesData?.lectures || [];
  const enrollments: any[] = enrollData?.enrollments || [];
  const enrollCounts = enrollData?.counts || { free: 0, paid: 0, adminGrant: 0, total: 0 };

  const notify = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const openCreateModal = () => {
    setEditingCourse(null);
    setForm({
      title: '', subtitle: '', description: '', thumbnailUrl: '',
      categoryId: '', examId: '', targetLabel: '', instructorName: 'Examlyn Faculty',
      language: 'Bilingual', isFree: true, price: 0, originalPrice: 0,
      validityDays: 365, syllabusHighlights: '', isPublished: true, isFeatured: false
    });
    setCourseModalOpen(true);
  };

  const openEditModal = (c: any) => {
    setEditingCourse(c);
    setForm({
      title: c.title || '',
      subtitle: c.subtitle || '',
      description: c.description || '',
      thumbnailUrl: c.thumbnailUrl || '',
      categoryId: c.categoryId?._id || c.categoryId || '',
      examId: c.examId?._id || c.examId || '',
      targetLabel: c.targetLabel || '',
      instructorName: c.instructorName || 'Examlyn Faculty',
      language: c.language || 'Bilingual',
      isFree: c.isFree !== false,
      price: c.price || 0,
      originalPrice: c.originalPrice || 0,
      validityDays: c.validityDays || 365,
      syllabusHighlights: Array.isArray(c.syllabusHighlights) ? c.syllabusHighlights.join('\n') : '',
      isPublished: c.isPublished !== false,
      isFeatured: Boolean(c.isFeatured)
    });
    setCourseModalOpen(true);
  };

  const saveCourseMutation = useMutation({
    mutationFn: (payload: any) =>
      editingCourse ? coursesApi.update(editingCourse._id, payload) : coursesApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      setCourseModalOpen(false);
      notify('success', editingCourse ? 'Batch updated.' : 'New video batch created.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Could not save batch.')
  });

  const deleteCourseMutation = useMutation({
    mutationFn: (id: string) => coursesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      notify('success', 'Batch removed.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Could not delete batch.')
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      coursesApi.update(id, { isPublished }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
  });

  const addLectureMutation = useMutation({
    mutationFn: (payload: any) =>
      editingLecture
        ? coursesApi.updateLecture(managingCourse._id, editingLecture._id, payload)
        : coursesApi.addLecture(managingCourse._id, payload),
    onSuccess: () => {
      refetchLectures();
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      const wasEdit = Boolean(editingLecture);
      setEditingLecture(null);
      setLecForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        videoUrl: '',
        notesPdfUrl: '',
        linkedTestId: '',
        isFreePreview: false,
        order: wasEdit ? prev.order : prev.order + 1
      }));
      notify('success', wasEdit ? 'Video lecture updated.' : 'Video lecture added to batch.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Could not save lecture.')
  });

  const deleteLectureMutation = useMutation({
    mutationFn: (lectureId: string) => coursesApi.deleteLecture(managingCourse._id, lectureId),
    onSuccess: () => {
      refetchLectures();
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      notify('success', 'Lecture removed.');
    }
  });

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    saveCourseMutation.mutate({
      ...form,
      price: form.isFree ? 0 : Number(form.price),
      originalPrice: form.isFree ? 0 : Number(form.originalPrice),
      validityDays: Number(form.validityDays) || 365
    });
  };

  const handleAddLecture = (e: React.FormEvent) => {
    e.preventDefault();
    addLectureMutation.mutate({
      ...lecForm,
      durationMinutes: Number(lecForm.durationMinutes) || 0,
      order: Number(lecForm.order) || 1
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Courses, Batches &amp; Video Lectures
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Create Free or Paid batches for Class 8th–12th Boards, Bihar/UP/MP Police, SSC CGL &amp; Railway — upload YouTube, Vimeo, or MP4 classes linked to notes and mock tests.
          </p>
        </div>

        <Button onClick={openCreateModal} leftIcon={<Plus className="w-4 h-4" />}>
          Create New Batch
        </Button>
      </div>

      {banner && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {banner.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            activeTab === 'courses'
              ? 'bg-brand-700 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Batches ({courses.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('enrollments')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            activeTab === 'enrollments'
              ? 'bg-brand-700 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Student Enrollments
        </button>
      </div>

      {activeTab === 'courses' ? (
        isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading courses...</div>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<Video className="w-6 h-6" />}
            title="No video batches yet"
            description="Create your first Free or Pro batch (e.g. Class 10th Board Science or UP Police Constable Complete Batch) and add video lectures."
            action={
              <Button onClick={openCreateModal} leftIcon={<Plus className="w-4 h-4" />}>
                Create First Batch
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {courses.map((c: any) => (
              <Card key={c._id} className="p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={c.isFree ? 'success' : 'warning'}>
                        {c.isFree ? 'FREE' : `₹${c.price}`}
                      </Badge>
                      <Badge variant={c.isPublished ? 'primary' : 'default'}>
                        {c.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      {c.targetLabel && <Badge variant="default">{c.targetLabel}</Badge>}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{c.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{c.subtitle || c.description || 'No description added.'}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{c.totalLectures || 0}</div>
                      <div className="text-[10px] text-slate-500">Videos</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{c.freeEnrolledCount || 0}</div>
                      <div className="text-[10px] text-slate-500">Free Joins</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-amber-700 dark:text-amber-400">{c.paidEnrolledCount || 0}</div>
                      <div className="text-[10px] text-slate-500">Paid Joins</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <Button
                    size="sm"
                    onClick={() => setManagingCourse(c)}
                    leftIcon={<PlayCircle className="w-3.5 h-3.5" />}
                  >
                    Manage Videos
                  </Button>
                  <button
                    type="button"
                    onClick={() => togglePublishMutation.mutate({ id: c._id, isPublished: !c.isPublished })}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title={c.isPublished ? 'Unpublish' : 'Publish'}
                  >
                    {c.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(c)}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Edit Batch"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCourseMutation.mutate(c._id)}
                    className="p-2 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer ml-auto"
                    title="Delete Batch"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-4"><p className="text-xs text-slate-500">Total Enrollments</p><p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{enrollCounts.total}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Free Course Joins</p><p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">{enrollCounts.free}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Paid Purchases</p><p className="text-2xl font-bold text-amber-700 dark:text-amber-400 mt-1">{enrollCounts.paid}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Admin Grants</p><p className="text-2xl font-bold text-brand-700 dark:text-brand-400 mt-1">{enrollCounts.adminGrant}</p></Card>
          </div>

          <Card className="overflow-x-auto p-0">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-left">
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Student</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Batch</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Type</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Progress</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {enrollments.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500">No enrollments yet.</td></tr>
                ) : enrollments.map((e: any) => (
                  <tr key={e._id}>
                    <td className="p-3"><div className="font-semibold text-slate-900 dark:text-white">{e.userId?.name || 'Student'}</div><div className="text-[11px] text-slate-500">{e.userId?.email}</div></td>
                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300">{e.courseId?.title || 'Batch'}</td>
                    <td className="p-3"><Badge variant={e.enrollmentType === 'paid' ? 'warning' : 'success'}>{e.enrollmentType}</Badge></td>
                    <td className="p-3 font-semibold">{e.progressPercent || 0}%</td>
                    <td className="p-3 text-slate-500">{new Date(e.enrolledAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* Create / Edit Batch Modal */}
      <Modal
        isOpen={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        title={editingCourse ? 'Edit Video Batch' : 'Create New Video Batch'}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <Input label="Batch Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. UP Police Constable 2026 Complete Batch" required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Short Tag / Class Label" value={form.targetLabel} onChange={(e) => setForm({ ...form, targetLabel: e.target.value })} placeholder="e.g. Class 10th BSEB / UP Police" />
            <Input label="Instructor Name" value={form.instructorName} onChange={(e) => setForm({ ...form, instructorName: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category / Board"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              options={[{ value: '', label: 'Select Category...' }, ...categories.map((cat: any) => ({ value: cat._id, label: cat.name }))]}
            />
            <Select
              label="Target Exam"
              value={form.examId}
              onChange={(e) => setForm({ ...form, examId: e.target.value })}
              options={[{ value: '', label: 'Select Exam...' }, ...exams.map((ex: any) => ({ value: ex._id, label: ex.name }))]}
            />
          </div>
          <Input label="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="Short summary shown on batch card" />
          <Textarea label="Full Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <Input label="Thumbnail Image URL (Optional)" value={form.thumbnailUrl} onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })} placeholder="https://..." />
          <Textarea label="Syllabus Highlights (One per line)" value={form.syllabusHighlights} onChange={(e) => setForm({ ...form, syllabusHighlights: e.target.value })} rows={3} placeholder="Complete Maths & Reasoning&#10;Chapter-wise PDF Notes&#10;15 Full CBT Mock Tests" />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <Select
              label="Access Type"
              value={form.isFree ? 'free' : 'paid'}
              onChange={(e) => setForm({ ...form, isFree: e.target.value === 'free' })}
              options={[{ value: 'free', label: 'Free Batch' }, { value: 'paid', label: 'Paid / Pro Batch' }]}
            />
            <Select
              label="Language"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
              options={[{ value: 'Bilingual', label: 'Bilingual' }, { value: 'Hindi', label: 'Hindi' }, { value: 'English', label: 'English' }]}
            />
            {!form.isFree && (
              <>
                <Input label="Price (₹)" type="number" min={0} value={String(form.price)} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
                <Input label="MRP (₹)" type="number" min={0} value={String(form.originalPrice)} onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })} />
              </>
            )}
          </div>

          <div className="flex items-center gap-6 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
              <span>Publish immediately</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
              <span>Feature on top</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setCourseModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={saveCourseMutation.isPending}>
              {editingCourse ? 'Save Changes' : 'Create Batch'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manage Video Lectures Modal */}
      <Modal
        isOpen={Boolean(managingCourse)}
        onClose={() => { setManagingCourse(null); setEditingLecture(null); }}
        title={managingCourse ? `Videos: ${managingCourse.title}` : 'Manage Videos'}
        maxWidth="xl"
      >
        <div className="space-y-6">
          <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
            <strong>Best Practice for Fast Streaming (10,000+ students):</strong> Upload videos to <strong>Unlisted YouTube</strong>, <strong>Vimeo</strong>, or <strong>Bunny/Cloudflare Stream (.m3u8 HLS)</strong> and paste the URL below. Raw MP4 CDN links also work. This keeps your VPS fast and zero-buffering.
          </div>

          <form onSubmit={handleAddLecture} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                {editingLecture ? `Editing Lecture: ${editingLecture.title}` : 'Add New Video Lecture'}
              </h3>
              {editingLecture && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingLecture(null);
                    setLecForm({
                      chapterName: 'Chapter 1: Foundations',
                      subjectName: '',
                      title: '',
                      description: '',
                      videoUrl: '',
                      durationMinutes: 30,
                      order: lectures.length + 1,
                      isFreePreview: false,
                      notesPdfUrl: '',
                      linkedTestId: ''
                    });
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Lecture Title *" value={lecForm.title} onChange={(e) => setLecForm({ ...lecForm, title: e.target.value })} placeholder="e.g. Lecture 1: Number System Basics" required />
              <Input label="Chapter Name" value={lecForm.chapterName} onChange={(e) => setLecForm({ ...lecForm, chapterName: e.target.value })} placeholder="e.g. Chapter 1: Mathematics" />
            </div>
            <Input label="Video URL (YouTube, Vimeo, or direct MP4/HLS) *" value={lecForm.videoUrl} onChange={(e) => setLecForm({ ...lecForm, videoUrl: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." required />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input label="Duration (mins)" type="number" min={0} value={String(lecForm.durationMinutes)} onChange={(e) => setLecForm({ ...lecForm, durationMinutes: Number(e.target.value) })} />
              <Input label="Order #" type="number" min={1} value={String(lecForm.order)} onChange={(e) => setLecForm({ ...lecForm, order: Number(e.target.value) })} />
              <Select
                label="Linked Practice Test (Optional)"
                value={lecForm.linkedTestId}
                onChange={(e) => setLecForm({ ...lecForm, linkedTestId: e.target.value })}
                options={[{ value: '', label: 'None' }, ...tests.slice(0, 60).map((t: any) => ({ value: t._id, label: t.title }))]}
              />
            </div>
            <Input label="Class Notes PDF URL (Optional)" value={lecForm.notesPdfUrl} onChange={(e) => setLecForm({ ...lecForm, notesPdfUrl: e.target.value })} placeholder="https://.../notes.pdf" />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={lecForm.isFreePreview} onChange={(e) => setLecForm({ ...lecForm, isFreePreview: e.target.checked })} />
                <span>Allow Free Preview for non-enrolled students</span>
              </label>
              <Button type="submit" size="sm" isLoading={addLectureMutation.isPending} leftIcon={editingLecture ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}>
                {editingLecture ? 'Save Lecture Changes' : 'Add Video Lecture'}
              </Button>
            </div>
          </form>

          {/* Existing Lectures List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Uploaded Lectures ({lectures.length})</h3>
            {lectures.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No lectures added to this batch yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {lectures.map((lec: any, idx: number) => (
                  <div key={lec._id} className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{idx + 1}. {lec.title}</span>
                        {lec.isFreePreview && <Badge variant="success">Preview</Badge>}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>{lec.chapterName}</span>
                        <span>·</span>
                        <span>{lec.videoProvider}</span>
                        {lec.durationMinutes > 0 && <><span>·</span><span>{lec.durationMinutes} min</span></>}
                        {lec.notesPdfUrl && <><span>·</span><span className="inline-flex items-center gap-0.5"><FileText className="w-3 h-3" /> PDF</span></>}
                        {lec.linkedTestId && <><span>·</span><span className="inline-flex items-center gap-0.5"><BookOpen className="w-3 h-3" /> Quiz linked</span></>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLecture(lec);
                          setLecForm({
                            chapterName: lec.chapterName || 'Chapter 1: Foundations',
                            subjectName: lec.subjectName || '',
                            title: lec.title || '',
                            description: lec.description || '',
                            videoUrl: lec.videoUrl || '',
                            durationMinutes: lec.durationMinutes || 0,
                            order: lec.order || idx + 1,
                            isFreePreview: Boolean(lec.isFreePreview),
                            notesPdfUrl: lec.notesPdfUrl || '',
                            linkedTestId: lec.linkedTestId?._id || lec.linkedTestId || ''
                          });
                        }}
                        className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Edit Lecture"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLectureMutation.mutate(lec._id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        title="Delete Lecture"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
