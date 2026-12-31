import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SlidersHorizontal, Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { appControlApi } from '../../lib/api';
import { Button, Card, Input, Select, Textarea } from '../../components/ui';

const MODULE_TOGGLES = [
  { key: 'showVideoBatches', label: 'Video Batches & Courses', desc: 'Show structured free & paid video classes in app & Home.' },
  { key: 'showDailyLiveSeries', label: 'Daily Live Test Series', desc: 'Show daily scheduled live test banner on Live Arena.' },
  { key: 'showOMRPortal', label: 'OMR & Teacher Portal', desc: 'Enable printable OMR booklets, QR answer keys & scanner.' },
  { key: 'showAIDoubtSolver', label: 'AI Doubt Solver (Ask AI)', desc: 'Show floating Ask AI button & Gemini Vision photo solver.' },
  { key: 'showSamplePapers', label: 'Board Sample / Model Papers', desc: 'Show BSEB/CBSE/UPMSP model paper library.' },
  { key: 'showCurrentAffairs', label: 'Daily Current Affairs & Quiz', desc: 'Show bilingual daily news capsules & speed drills.' },
  { key: 'showTestPassBanner', label: 'Test Pass Upgrade Banners', desc: 'Display Pro Pass promotional strips inside app.' },
  { key: 'showBlogs', label: 'SEO Blogs & Exam Guides', desc: 'Keep public blog section accessible to visitors.' },
] as const;

export const AppControlScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);

  const [visibility, setVisibility] = useState<Record<string, any>>({
    showVideoBatches: true,
    showDailyLiveSeries: true,
    showOMRPortal: true,
    showAIDoubtSolver: true,
    showSamplePapers: true,
    showCurrentAffairs: true,
    showTestPassBanner: true,
    showBlogs: true,
    maintenanceMode: false,
    maintenanceMessage: '',
    defaultLanguage: 'en'
  });
  const [announcementActive, setAnnouncementActive] = useState(false);
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementLink, setAnnouncementLink] = useState('/user/live-tests');

  const { data } = useQuery({
    queryKey: ['admin-app-config'],
    queryFn: () => appControlApi.get(),
  });

  useEffect(() => {
    const c = data?.config;
    if (c) {
      setVisibility(prev => ({ ...prev, ...(c.appVisibility || {}) }));
      setAnnouncementActive(Boolean(c.announcementActive));
      setAnnouncementText(c.announcementText || '');
      setAnnouncementLink(c.announcementLink || '/user/live-tests');
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => appControlApi.update({
      appVisibility: visibility,
      announcementActive,
      announcementText,
      announcementLink
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-app-config'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    }
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            App Layout &amp; Module Visibility Control
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Control exactly which features, sections, language default, and announcements appear to students on Web &amp; Android APK.
          </p>
        </div>
        <Button isLoading={saveMutation.isPending} onClick={() => saveMutation.mutate()} leftIcon={<Save className="w-4 h-4" />}>
          Save &amp; Publish Live
        </Button>
      </div>

      {saved && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> App configuration updated live in MongoDB!
        </div>
      )}

      {/* Module Toggles */}
      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">Student App Modules (ON / OFF)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {MODULE_TOGGLES.map(m => {
            const on = Boolean(visibility[m.key]);
            return (
              <label key={m.key} className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 cursor-pointer transition-all ${on ? 'border-brand-300 bg-brand-50/40 dark:bg-brand-950/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'}`}>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{m.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => setVisibility(prev => ({ ...prev, [m.key]: e.target.checked }))}
                  className="w-4 h-4 mt-0.5 accent-brand-700 shrink-0"
                />
              </label>
            );
          })}
        </div>
      </Card>

      {/* Announcement & Default Language */}
      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">Top Announcement &amp; Default Language</h2>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={announcementActive} onChange={(e) => setAnnouncementActive(e.target.checked)} className="w-4 h-4 accent-brand-700" />
          <span>Show Announcement Ticker Banner across App</span>
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <Input label="Announcement Text" value={announcementText} onChange={(e) => setAnnouncementText(e.target.value)} placeholder="e.g. Sunday All-India Live Test starts at 10 AM!" />
          </div>
          <Input label="Link Route" value={announcementLink} onChange={(e) => setAnnouncementLink(e.target.value)} placeholder="/user/live-tests" />
        </div>
        <div className="max-w-xs">
          <Select
            label="Default App Language"
            value={visibility.defaultLanguage || 'en'}
            onChange={(e) => setVisibility(prev => ({ ...prev, defaultLanguage: e.target.value }))}
            options={[
              { value: 'en', label: 'English (Default)' },
              { value: 'hi', label: 'हिन्दी (Hindi Default)' }
            ]}
          />
        </div>
      </Card>

      {/* Maintenance Mode */}
      <Card className="p-5 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800/60 space-y-3">
        <label className="flex items-center gap-2 text-xs font-black text-amber-900 dark:text-amber-200 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(visibility.maintenanceMode)}
            onChange={(e) => setVisibility(prev => ({ ...prev, maintenanceMode: e.target.checked }))}
            className="w-4 h-4 accent-amber-600"
          />
          <AlertTriangle className="w-4 h-4" />
          <span>Enable Maintenance Banner (Use during major server upgrades)</span>
        </label>
        <Textarea
          label="Maintenance Message"
          value={visibility.maintenanceMessage || ''}
          onChange={(e) => setVisibility(prev => ({ ...prev, maintenanceMessage: e.target.value }))}
          placeholder="e.g. Scheduled upgrade in progress — live tests resume at 11:00 PM IST."
          rows={2}
        />
      </Card>
    </div>
  );
};
