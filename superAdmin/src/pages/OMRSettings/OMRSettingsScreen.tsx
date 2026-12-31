import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { QrCode, Building2, CheckCircle2, ShieldCheck, Ban, Save } from 'lucide-react';
import { omrSettingsApi, teachersApi } from '../../lib/api';
import { Button, Input, Card, Badge } from '../../components/ui';

export const OMRSettingsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [savedBanner, setSavedBanner] = useState(false);

  const { data: settingsData } = useQuery({
    queryKey: ['admin-omr-settings'],
    queryFn: () => omrSettingsApi.get(),
  });
  const { data: teachersData } = useQuery({
    queryKey: ['admin-teachers'],
    queryFn: () => teachersApi.getAll(),
  });

  const [form, setForm] = useState({
    teacherFreeQuota: 3,
    teacherProPrice: 199,
    teacherProBooklets: 10,
    studentPassPrice: 49,
    enableAiCameraScan: true
  });

  useEffect(() => {
    const s = settingsData?.settings;
    if (s) {
      setForm({
        teacherFreeQuota: s.teacherFreeQuota ?? 3,
        teacherProPrice: s.teacherProPrice ?? 199,
        teacherProBooklets: s.teacherProBooklets ?? 10,
        studentPassPrice: s.studentPassPrice ?? 49,
        enableAiCameraScan: s.enableAiCameraScan !== false
      });
    }
  }, [settingsData]);

  const saveMutation = useMutation({
    mutationFn: () => omrSettingsApi.update(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-omr-settings'] });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    }
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, verified }: { id: string; verified: boolean }) =>
      teachersApi.verify(id, verified),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
    }
  });

  const teachers: any[] = teachersData?.teachers || [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <QrCode className="w-5 h-5 text-brand-700 dark:text-brand-400" />
          Teacher &amp; OMR Portal Control
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure offline OMR booklet quotas, QR answer-key access, AI camera scan toggle, and verify coaching educators.
        </p>
      </div>

      {savedBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> OMR settings saved to MongoDB.
        </div>
      )}

      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">Quota &amp; Pricing Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input label="Free Monthly Booklets / Teacher" type="number" value={String(form.teacherFreeQuota)} onChange={(e) => setForm({ ...form, teacherFreeQuota: Math.max(0, Number(e.target.value) || 0) })} />
          <Input label="Teacher Pro Pack Price (₹)" type="number" value={String(form.teacherProPrice)} onChange={(e) => setForm({ ...form, teacherProPrice: Math.max(0, Number(e.target.value) || 0) })} />
          <Input label="Booklets in Pro Pack" type="number" value={String(form.teacherProBooklets)} onChange={(e) => setForm({ ...form, teacherProBooklets: Math.max(1, Number(e.target.value) || 1) })} />
          <Input label="Student Pass Price (₹)" type="number" value={String(form.studentPassPrice)} onChange={(e) => setForm({ ...form, studentPassPrice: Math.max(0, Number(e.target.value) || 0) })} />
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={form.enableAiCameraScan}
            onChange={(e) => setForm({ ...form, enableAiCameraScan: e.target.checked })}
            className="w-4 h-4 accent-brand-700"
          />
          <span>Enable AI Camera OMR Scanner on Student App</span>
        </label>
        <div className="flex justify-end">
          <Button isLoading={saveMutation.isPending} onClick={() => saveMutation.mutate()} leftIcon={<Save className="w-4 h-4" />}>
            Save OMR Rules
          </Button>
        </div>
      </Card>

      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Building2 className="w-4 h-4 text-brand-700" />
          Coaching Teachers &amp; Educators ({teachers.length})
        </h2>
        {teachers.length === 0 ? (
          <p className="text-xs text-slate-500">No teacher or coaching institute accounts registered yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {teachers.map((t) => (
              <div key={t._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{t.name}</span>
                    {t.isEducatorVerified ? <Badge variant="success">VERIFIED</Badge> : <Badge variant="secondary">UNVERIFIED</Badge>}
                  </div>
                  <div className="text-slate-500">{t.email} • {t.instituteName || 'Independent Educator'}</div>
                </div>
                <Button
                  size="sm"
                  variant={t.isEducatorVerified ? 'outline' : 'primary'}
                  onClick={() => verifyMutation.mutate({ id: t._id, verified: !t.isEducatorVerified })}
                  leftIcon={t.isEducatorVerified ? <Ban className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                >
                  {t.isEducatorVerified ? 'Revoke Badge' : 'Verify Educator'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
