import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Search, ShieldCheck, Ban, CheckCircle2, UserCheck, Mail, MapPin, School, GraduationCap, Award, Settings2, Check, UserPlus, Plus } from 'lucide-react';
import { usersApi, categoriesApi, examsApi } from '../../lib/api';
import { Button, Input, Select, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: string;
  selectedState?: string;
  qualification?: string;
  instituteName?: string;
  assignedCategories?: string[];
  assignedExams?: string[];
  testsAttempted?: number;
  avgScore?: number;
  status: 'active' | 'blocked';
  createdAt: string;
}

export const UsersScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create User / SuperAdmin Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('SUPER_ADMIN');
  const [newUserState, setNewUserState] = useState('All India');
  const [newUserQualification, setNewUserQualification] = useState('Graduate');
  const [newUserInstitute, setNewUserInstitute] = useState('');

  // Teacher Assignment Modal State
  const [selectedTeacher, setSelectedTeacher] = useState<UserItem | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignedExams, setAssignedExams] = useState<string[]>([]);
  const [assignedCategories, setAssignedCategories] = useState<string[]>([]);
  const [instituteName, setInstituteName] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', searchQuery, roleFilter, statusFilter],
    queryFn: () => usersApi.getAll({
      search: searchQuery || undefined,
      role: roleFilter !== 'all' ? roleFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined
    }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories-all'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams-all'],
    queryFn: () => examsApi.getAll(),
  });

  const users: UserItem[] = data?.users || [];
  const categoriesList = categoriesData?.categories || categoriesData || [];
  const examsList = examsData?.exams || examsData || [];

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => usersApi.updateStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => usersApi.updateRole(id, role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update user role'),
  });

  const teacherAssignMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => usersApi.updateTeacherAssignments(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsAssignModalOpen(false);
      setSelectedTeacher(null);
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update teacher assignments'),
  });

  const openTeacherModal = (user: UserItem) => {
    setSelectedTeacher(user);
    setAssignedCategories(user.assignedCategories || []);
    setAssignedExams(user.assignedExams || []);
    setInstituteName(user.instituteName || '');
    setIsAssignModalOpen(true);
  };

  const handleSaveTeacherAssignments = () => {
    if (!selectedTeacher) return;
    teacherAssignMutation.mutate({
      id: selectedTeacher._id,
      data: {
        assignedCategories,
        assignedExams,
        instituteName
      }
    });
  };

  const toggleCategory = (catId: string) => {
    setAssignedCategories(prev => 
      prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
    );
  };

  const toggleExam = (examId: string) => {
    setAssignedExams(prev => 
      prev.includes(examId) ? prev.filter(id => id !== examId) : [...prev, examId]
    );
  };

  const createUserMutation = useMutation({
    mutationFn: (data: any) => usersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setIsCreateModalOpen(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserRole('SUPER_ADMIN');
      setNewUserInstitute('');
      alert('User / Administrator account created successfully!');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to create user account');
    }
  });

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
      alert('Please fill in Name, Email, and Password');
      return;
    }
    createUserMutation.mutate({
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      password: newUserPassword,
      role: newUserRole,
      selectedState: newUserState,
      qualification: newUserQualification,
      instituteName: newUserRole === 'TEACHER' ? newUserInstitute : undefined
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            User & Instructor Directory
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit registered student accounts, manage teachers & restrict them to assigned classes/exams.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 shrink-0 text-xs shadow-lg shadow-indigo-500/20"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add User / Super Admin</span>
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 flex flex-col md:flex-row items-center gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search candidate name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto grow justify-end">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Roles</option>
            <option value="STUDENT">Student</option>
            <option value="TEACHER">Teacher / Educator</option>
            <option value="CONTENT_MANAGER">Content Manager</option>
            <option value="ADMIN">Admin</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Suspended / Blocked</option>
          </select>
        </div>
      </Card>

      {/* Table */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading user records from MongoDB...</div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="w-8 h-8 text-indigo-400" />}
          title="No users registered in database yet"
          description="When students or teachers register, their profiles and access controls will appear here."
        />
      ) : (
        <Card className="p-0 overflow-hidden border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Candidate / Instructor</th>
                  <th className="py-3 px-4">Role & Class Scope</th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4">Qualification</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-100 flex items-center gap-1.5">
                        {u.name}
                        {u.role === 'TEACHER' && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            Teacher
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-500" /> {u.email}
                      </div>
                      {u.instituteName && (
                        <div className="text-[10px] text-indigo-400 flex items-center gap-1 mt-0.5">
                          <School className="w-3 h-3" /> {u.instituteName}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <select
                          value={u.role}
                          onChange={(e) => roleMutation.mutate({ id: u._id, role: e.target.value })}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                        >
                          <option value="STUDENT">Student</option>
                          <option value="TEACHER">Teacher</option>
                          <option value="CONTENT_MANAGER">Content Mgr</option>
                          <option value="ADMIN">Admin</option>
                          <option value="SUPER_ADMIN">Super Admin</option>
                        </select>

                        {u.role === 'TEACHER' && (
                          <button
                            type="button"
                            onClick={() => openTeacherModal(u)}
                            className="px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 flex items-center gap-1 transition-all"
                            title="Assign Classes & Exams to Teacher"
                          >
                            <Settings2 className="w-3 h-3" /> Scope
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{u.selectedState || 'N/A'}</td>
                    <td className="py-3 px-4 text-slate-300">{u.qualification || 'Graduate'}</td>
                    <td className="py-3 px-4">
                      <Badge variant={u.status === 'active' ? 'success' : 'danger'}>
                        {u.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {u.status === 'active' ? (
                        <button
                          onClick={() => statusMutation.mutate({ id: u._id, status: 'blocked' })}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 hover:bg-rose-500/20 font-semibold"
                          title="Block User"
                        >
                          Block
                        </button>
                      ) : (
                        <button
                          onClick={() => statusMutation.mutate({ id: u._id, status: 'active' })}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20 font-semibold"
                          title="Unblock User"
                        >
                          Activate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Teacher Assignment Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title={`Configure Teacher Scope: ${selectedTeacher?.name || ''}`}
        description="Restrict this instructor's access to only specific classes, categories, or competitive exams."
        maxWidth="2xl"
      >
        <div className="space-y-5 pt-2">
          <Input
            label="Institute / Coaching Name"
            placeholder="e.g. Apex IAS Academy or Delhi Public School"
            value={instituteName}
            onChange={(e) => setInstituteName(e.target.value)}
          />

          {/* Categories Scope */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">
              Allowed Categories (e.g. School / Board Exams, SSC, Banking)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-950 rounded-xl border border-slate-800">
              {categoriesList.map((c: any) => {
                const isSelected = assignedCategories.includes(c._id || c.id);
                return (
                  <button
                    key={c._id || c.id}
                    type="button"
                    onClick={() => toggleCategory(c._id || c.id)}
                    className={`text-left p-2 rounded-lg text-xs font-semibold flex items-center justify-between border transition-all ${
                      isSelected
                        ? 'bg-indigo-600/30 text-indigo-200 border-indigo-500'
                        : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exams Scope */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">
              Allowed Exams / Classes (e.g. Class 10th CBSE, SSC CGL Tier 1)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-950 rounded-xl border border-slate-800">
              {examsList.map((ex: any) => {
                const isSelected = assignedExams.includes(ex._id || ex.id);
                return (
                  <button
                    key={ex._id || ex.id}
                    type="button"
                    onClick={() => toggleExam(ex._id || ex.id)}
                    className={`text-left p-2 rounded-lg text-xs font-semibold flex items-center justify-between border transition-all ${
                      isSelected
                        ? 'bg-emerald-600/30 text-emerald-200 border-emerald-500'
                        : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{ex.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAssignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveTeacherAssignments}
              disabled={teacherAssignMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
            >
              {teacherAssignMutation.isPending ? 'Saving...' : 'Save Teacher Scope'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Create User / Super Admin Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Add New User or Administrator"
        maxWidth="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Master Administrator"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              placeholder="e.g. admin@examlyn.com"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Password * (Min. 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••••••"
              value={newUserPassword}
              onChange={(e) => setNewUserPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">
              Account Role *
            </label>
            <select
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="SUPER_ADMIN">👑 Super Admin (Full Platform Control)</option>
              <option value="ADMIN">🛡️ Admin (System Administrator)</option>
              <option value="CONTENT_MANAGER">✍️ Content Manager (Tests & Papers)</option>
              <option value="TEACHER">🎓 Teacher / Institute Educator</option>
              <option value="STUDENT">🎒 Student / Candidate</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                State
              </label>
              <input
                type="text"
                placeholder="e.g. All India / Uttar Pradesh"
                value={newUserState}
                onChange={(e) => setNewUserState(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Qualification
              </label>
              <input
                type="text"
                placeholder="e.g. Graduate / B.Tech"
                value={newUserQualification}
                onChange={(e) => setNewUserQualification(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {newUserRole === 'TEACHER' && (
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Coaching / Institute Name
              </label>
              <input
                type="text"
                placeholder="e.g. Apex Engineering Academy"
                value={newUserInstitute}
                onChange={(e) => setNewUserInstitute(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createUserMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
            >
              {createUserMutation.isPending ? 'Creating...' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
