import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  UserPlus,
  Users,
  ClipboardList,
  Plus,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Shield,
  Clock,
  Ban,
  Check
} from 'lucide-react';
import { staffApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, Card, EmptyState } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export const StaffManagementScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentAdmin } = useAuth();
  const isSuperOrAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(currentAdmin?.role || '');

  const [activeTab, setActiveTab] = useState<'tasks' | 'team'>('tasks');
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const STAFF_PERMISSIONS = [
    { key: 'UPLOAD_QUESTIONS', label: 'Upload Questions' },
    { key: 'UPLOAD_PAPERS', label: 'Upload Excel/JSON Papers' },
    { key: 'REVIEW_CONTENT', label: 'Check / Review Papers' },
    { key: 'PUBLISH_LIVE', label: 'Launch Live Series' },
    { key: 'MANAGE_COURSES', label: 'Courses & Videos' },
    { key: 'MANAGE_NOTES', label: 'Study Notes / PDFs' },
    { key: 'MANAGE_SUPPORT', label: 'Student Support' },
    { key: 'MANAGE_TEACHERS', label: 'Teacher / OMR Verify' },
    { key: 'VIEW_ANALYTICS', label: 'View Analytics' },
  ];

  const DUTY_PRESETS = [
    { label: 'Question Uploader', role: 'CONTENT_MANAGER', designation: 'Question Uploader', perms: ['UPLOAD_QUESTIONS', 'UPLOAD_PAPERS'] },
    { label: 'Paper Checker', role: 'MODERATOR', designation: 'Paper Checker / Reviewer', perms: ['REVIEW_CONTENT', 'VIEW_ANALYTICS'] },
    { label: 'Live & Paper Lead', role: 'CONTENT_MANAGER', designation: 'Live Series Publisher', perms: ['UPLOAD_PAPERS', 'REVIEW_CONTENT', 'PUBLISH_LIVE'] },
    { label: 'Course Manager', role: 'CONTENT_MANAGER', designation: 'Video & Notes Manager', perms: ['MANAGE_COURSES', 'MANAGE_NOTES'] },
    { label: 'Support & Teacher Desk', role: 'MODERATOR', designation: 'Support Executive', perms: ['MANAGE_SUPPORT', 'MANAGE_TEACHERS'] },
  ];

  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'CONTENT_MANAGER',
    staffDesignation: '',
    staffPermissions: ['UPLOAD_QUESTIONS', 'UPLOAD_PAPERS'] as string[],
    instituteName: ''
  });

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'MEDIUM',
    category: 'CONTENT',
    targetRef: '',
    dueDate: ''
  });

  const { data: staffData, isLoading: loadingStaff } = useQuery({
    queryKey: ['admin-staff-list'],
    queryFn: () => staffApi.getStaff(),
  });
  const { data: tasksData, isLoading: loadingTasks } = useQuery({
    queryKey: ['admin-staff-tasks'],
    queryFn: () => staffApi.getTasks(),
  });

  const staffList: any[] = staffData?.staff || [];
  const tasks: any[] = tasksData?.tasks || [];
  const summary = tasksData?.summary || { total: 0, todo: 0, inProgress: 0, review: 0, done: 0 };

  const notify = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const createStaffMutation = useMutation({
    mutationFn: (payload: any) => staffApi.createStaff(payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff-list'] });
      setStaffModalOpen(false);
      setStaffForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'CONTENT_MANAGER',
        staffDesignation: '',
        staffPermissions: ['UPLOAD_QUESTIONS', 'UPLOAD_PAPERS'],
        instituteName: ''
      });
      notify(
        'success',
        res?.emailSent
          ? 'Staff added & login credentials emailed!'
          : (res?.emailNote || 'Staff member added. Configure SMTP in Integrations to auto-email login ID & password.')
      );
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Could not create staff member.')
  });

  const updateStaffMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => staffApi.updateStaff(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff-list'] });
      notify('success', 'Staff account updated.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Update failed.')
  });

  const deleteStaffMutation = useMutation({
    mutationFn: (id: string) => staffApi.deleteStaff(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-staff-tasks'] });
      notify('success', 'Staff member removed.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Could not remove staff.')
  });

  const createTaskMutation = useMutation({
    mutationFn: (payload: any) => staffApi.createTask(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['admin-staff-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      setTaskModalOpen(false);
      setTaskForm({ title: '', description: '', assignedTo: '', priority: 'MEDIUM', category: 'CONTENT', targetRef: '', dueDate: '' });
      notify('success', 'Task assigned successfully.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Could not assign task.')
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => staffApi.updateTask(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['admin-staff-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => staffApi.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-staff-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['admin-staff-list'] });
    }
  });

  const priorityBadge = (priority: string) => {
    if (priority === 'URGENT' || priority === 'HIGH') return 'danger';
    if (priority === 'MEDIUM') return 'warning';
    return 'default';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Staff Management &amp; Task Board
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add team members (Admin, Content Manager, Moderator) and assign daily tasks like uploading mocks, notes, or video classes.
          </p>
        </div>

        {isSuperOrAdmin && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setStaffModalOpen(true)} leftIcon={<UserPlus className="w-4 h-4" />}>
              Add Staff
            </Button>
            <Button size="sm" onClick={() => setTaskModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
              Assign Task
            </Button>
          </div>
        )}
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

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Team Size</p><p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{staffList.length}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">To Do</p><p className="text-xl font-bold text-slate-700 dark:text-slate-200 mt-0.5">{summary.todo}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">In Progress</p><p className="text-xl font-bold text-brand-700 dark:text-brand-400 mt-0.5">{summary.inProgress}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">In Review</p><p className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-0.5">{summary.review}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-slate-500">Completed</p><p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">{summary.done}</p></Card>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
            activeTab === 'tasks'
              ? 'bg-brand-700 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" /> Assigned Tasks ({tasks.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
            activeTab === 'team'
              ? 'bg-brand-700 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Shield className="w-3.5 h-3.5" /> Staff Directory ({staffList.length})
        </button>
      </div>

      {activeTab === 'tasks' ? (
        loadingTasks ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="w-6 h-6" />}
            title="No tasks assigned yet"
            description="Assign work like uploading UP Police mocks, Class 10th Science videos, or reviewing student doubts."
            action={
              isSuperOrAdmin ? (
                <Button onClick={() => setTaskModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
                  Assign First Task
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task: any) => (
              <Card key={task._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={priorityBadge(task.priority) as any}>{task.priority}</Badge>
                    <Badge variant="primary">{task.category}</Badge>
                    {task.targetRef && <Badge variant="default">{task.targetRef}</Badge>}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{task.title}</h3>
                  {task.description && <p className="text-xs text-slate-500 dark:text-slate-400">{task.description}</p>}
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 pt-0.5">
                    <span>Assigned to: <strong className="text-slate-700 dark:text-slate-200">{task.assignedTo?.name || 'Staff'}</strong></span>
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        · <Clock className="w-3 h-3" /> Due {new Date(task.dueDate).toLocaleDateString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={task.status}
                    aria-label="Task status"
                    onChange={(e) => updateTaskStatusMutation.mutate({ id: task._id, status: e.target.value })}
                    className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>

                  {isSuperOrAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteTaskMutation.mutate(task._id)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      title="Delete Task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )
      ) : loadingStaff ? (
        <div className="p-10 text-center text-xs text-slate-500">Loading staff directory...</div>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-left">
                <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Member</th>
                <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Role</th>
                <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Tasks (Open / Done)</th>
                <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Status</th>
                {isSuperOrAdmin && <th className="p-3 font-semibold text-slate-600 dark:text-slate-300 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {staffList.map((member: any) => (
                <tr key={member._id}>
                  <td className="p-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{member.name}</div>
                    <div className="text-[11px] text-slate-500">{member.email}{member.phone ? ` · ${member.phone}` : ''}</div>
                  </td>
                  <td className="p-3">
                    <Badge variant={member.role === 'SUPER_ADMIN' ? 'primary' : 'default'}>{member.role}</Badge>
                    {member.staffDesignation && (
                      <div className="text-[10px] font-semibold text-brand-700 dark:text-brand-400 mt-1">{member.staffDesignation}</div>
                    )}
                    {Array.isArray(member.staffPermissions) && member.staffPermissions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {member.staffPermissions.slice(0, 3).map((p: string) => (
                          <span key={p} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                            {p.replace(/_/g, ' ')}
                          </span>
                        ))}
                        {member.staffPermissions.length > 3 && (
                          <span className="text-[9px] text-slate-400">+{member.staffPermissions.length - 3}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="p-3 font-medium text-slate-700 dark:text-slate-300">
                    {member.taskCounts?.open || 0} open · {member.taskCounts?.done || 0} done
                  </td>
                  <td className="p-3">
                    <Badge variant={member.status === 'blocked' ? 'danger' : 'success'}>
                      {member.status === 'blocked' ? 'Suspended' : 'Active'}
                    </Badge>
                  </td>
                  {isSuperOrAdmin && (
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateStaffMutation.mutate({
                            id: member._id,
                            data: { status: member.status === 'blocked' ? 'active' : 'blocked' }
                          })}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title={member.status === 'blocked' ? 'Activate' : 'Suspend'}
                        >
                          {member.status === 'blocked' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Ban className="w-3.5 h-3.5 text-amber-600" />}
                        </button>
                        {currentAdmin?.role === 'SUPER_ADMIN' && String(member._id) !== String(currentAdmin?.id) && (
                          <button
                            type="button"
                            onClick={() => deleteStaffMutation.mutate(member._id)}
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Remove staff"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add Staff Modal */}
      <Modal isOpen={staffModalOpen} onClose={() => setStaffModalOpen(false)} title="Add Staff Member" maxWidth="md">
        <form onSubmit={(e) => { e.preventDefault(); createStaffMutation.mutate(staffForm); }} className="space-y-3.5">
          <Input label="Full Name *" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} required />
          <Input label="Email *" type="email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Phone" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} />
            <Select
              label="Role *"
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              options={[
                { value: 'CONTENT_MANAGER', label: 'Content Manager (Tests/Videos/Notes)' },
                { value: 'MODERATOR', label: 'Moderator (Doubts/Proctoring/Reviews)' },
                { value: 'ADMIN', label: 'Admin (Full Operations)' },
              ]}
            />
          </div>
          <Input label="Department / Note" value={staffForm.instituteName} onChange={(e) => setStaffForm({ ...staffForm, instituteName: e.target.value })} placeholder="e.g. Bihar Board Team" />
          <Input label="Designation (e.g. Question Uploader / Paper Checker)" value={staffForm.staffDesignation} onChange={(e) => setStaffForm({ ...staffForm, staffDesignation: e.target.value })} placeholder="e.g. Question Uploader" />

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Quick Duty Presets:</div>
            <div className="flex flex-wrap gap-1.5">
              {DUTY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setStaffForm({
                    ...staffForm,
                    role: preset.role,
                    staffDesignation: preset.designation,
                    staffPermissions: preset.perms
                  })}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 hover:bg-brand-100 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
              {STAFF_PERMISSIONS.map((perm) => {
                const checked = staffForm.staffPermissions.includes(perm.key);
                return (
                  <label key={perm.key} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setStaffForm({
                        ...staffForm,
                        staffPermissions: checked
                          ? staffForm.staffPermissions.filter(p => p !== perm.key)
                          : [...staffForm.staffPermissions, perm.key]
                      })}
                      className="w-3.5 h-3.5 accent-brand-700"
                    />
                    <span>{perm.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <Input label="Initial Password (min 6 chars) *" type="password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} required />
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setStaffModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createStaffMutation.isPending}>Create Staff Account</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Task Modal */}
      <Modal isOpen={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Assign Work Task" maxWidth="md">
        <form onSubmit={(e) => { e.preventDefault(); createTaskMutation.mutate(taskForm); }} className="space-y-3.5">
          <Input label="Task Title *" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="e.g. Upload Class 10th Maths Ch 1 Video & Quiz" required />
          <Select
            label="Assign To *"
            value={taskForm.assignedTo}
            onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
            options={[
              { value: '', label: 'Select staff member...' },
              ...staffList.map((s: any) => ({ value: s._id, label: `${s.name} (${s.role})` }))
            ]}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              value={taskForm.category}
              onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
              options={[
                { value: 'CONTENT', label: 'General Content' },
                { value: 'VIDEO', label: 'Video Lectures' },
                { value: 'TEST_SERIES', label: 'Mock Tests / Papers' },
                { value: 'NOTES', label: 'Study Notes / PDFs' },
                { value: 'SUPPORT', label: 'Student Support' },
                { value: 'MODERATION', label: 'Moderation' },
                { value: 'MARKETING', label: 'Marketing / Blogs' },
              ]}
            />
            <Select
              label="Priority"
              value={taskForm.priority}
              onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'URGENT', label: 'Urgent' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Exam / Board Reference" value={taskForm.targetRef} onChange={(e) => setTaskForm({ ...taskForm, targetRef: e.target.value })} placeholder="e.g. Bihar Police / Class 10" />
            <Input label="Due Date" type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
          </div>
          <Textarea label="Instructions" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} rows={3} />
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setTaskModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createTaskMutation.isPending}>Assign Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
