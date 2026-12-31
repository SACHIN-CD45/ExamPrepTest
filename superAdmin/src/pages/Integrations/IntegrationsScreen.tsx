import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Mail,
  Webhook,
  Smartphone,
  Save,
  CheckCircle2,
  AlertCircle,
  Copy,
  Send,
  ShieldCheck
} from 'lucide-react';
import { integrationsApi } from '../../lib/api';
import { Button, Card, Input, Badge } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export const IntegrationsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [testEmail, setTestEmail] = useState(user?.email || 'examlyn@sumiotech.in');
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [smtp, setSmtp] = useState({
    enabled: false,
    host: '',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    fromName: 'Examlyn by SumioTech',
    fromEmail: 'examlyn@sumiotech.in',
    hasPassword: false,
  });

  const [gateway, setGateway] = useState({
    provider: 'sumiopay',
    enabled: false,
    testMode: false,
    apiBaseUrl: 'https://apipay.sumiotech.in/api',
    apiKey: '',
    apiSecret: '',
    webhookSecret: '',
    upiFallbackEnabled: false,
    hasApiKey: false,
    apiKeyMasked: '',
    hasApiSecret: false,
    apiSecretMasked: '',
    hasWebhookSecret: false,
    webhookSecretMasked: '',
    secretsEncrypted: false,
  });

  const [appDist, setAppDist] = useState({
    apkDownloadUrl: '/Examlyn.apk',
    apkVersionLabel: 'v1.2 Android APK',
    apkVersionCode: 2,
    webReleaseVersion: '2026.12.31.r3',
    forceUpdate: false,
    updateMessage: '',
    showDownloadPopup: true,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-integrations-config'],
    queryFn: () => integrationsApi.getConfig(),
  });

  useEffect(() => {
    const c = data?.config;
    if (c) {
      if (c.smtp) {
        setSmtp(prev => ({ ...prev, ...c.smtp, pass: '' }));
      }
      if (c.paymentGateway) {
        setGateway(prev => ({ ...prev, ...c.paymentGateway, apiKey: '', apiSecret: '', webhookSecret: '' }));
      }
      if (c.appDistribution) {
        setAppDist(prev => ({ ...prev, ...c.appDistribution }));
      }
    }
  }, [data]);

  const notify = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const saveMutation = useMutation({
    mutationFn: () => integrationsApi.updateConfig({
      smtp: {
        enabled: smtp.enabled,
        host: smtp.host,
        port: Number(smtp.port) || 587,
        secure: smtp.secure,
        user: smtp.user,
        fromName: smtp.fromName,
        fromEmail: smtp.fromEmail,
        ...(smtp.pass.trim() ? { pass: smtp.pass.trim() } : {})
      },
      paymentGateway: {
        provider: gateway.provider,
        enabled: gateway.enabled,
        testMode: gateway.testMode,
        apiBaseUrl: gateway.apiBaseUrl,
        upiFallbackEnabled: gateway.upiFallbackEnabled,
        ...(gateway.apiKey.trim() ? { apiKey: gateway.apiKey.trim() } : {}),
        ...(gateway.apiSecret.trim() ? { apiSecret: gateway.apiSecret.trim() } : {}),
        ...(gateway.webhookSecret.trim() ? { webhookSecret: gateway.webhookSecret.trim() } : {})
      },
      appDistribution: appDist
    }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-integrations-config'] });
      notify('success', res?.message || 'Integrations saved securely.');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Failed to save configuration.')
  });

  const testSmtpMutation = useMutation({
    mutationFn: () => integrationsApi.testSmtp(testEmail),
    onSuccess: (res: any) => notify('success', res?.message || 'Test email sent!'),
    onError: (err: any) => notify('error', err?.response?.data?.error || 'SMTP test failed.')
  });

  const webhookUrl = 'https://api.examlyn.in/api/webhook';

  const copyWebhook = () => {
    navigator.clipboard?.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  if (isLoading) {
    return <div className="p-10 text-center text-xs text-slate-500">Loading integration settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Integrations: Email SMTP, SumioPay Webhook &amp; APK
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Secrets are stored securely in MongoDB and masked on read — leave secret fields blank to keep existing saved values.
          </p>
        </div>
        <Button isLoading={saveMutation.isPending} onClick={() => saveMutation.mutate()} leftIcon={<Save className="w-4 h-4" />}>
          Save All Settings
        </Button>
      </div>

      {banner && (
        <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
          banner.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-800 dark:text-emerald-200'
            : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 text-rose-700 dark:text-rose-300'
        }`}>
          {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {banner.text}
        </div>
      )}

      {/* 1. Email SMTP */}
      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-brand-700" /> Email SMTP (OTP Login, Welcome, Test Reports, Receipts)
          </h2>
          <Badge variant={smtp.enabled ? 'success' : 'secondary'}>{smtp.enabled ? 'ENABLED' : 'OFF'}</Badge>
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={smtp.enabled} onChange={(e) => setSmtp({ ...smtp, enabled: e.target.checked })} className="w-4 h-4 accent-brand-700" />
          <span>Enable SMTP Email Service (OTP + Welcome + Test Report + Payment Receipts)</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input label="SMTP Host" value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} placeholder="smtp.hostinger.com / smtp.gmail.com" />
          <Input label="Port" type="number" value={String(smtp.port)} onChange={(e) => setSmtp({ ...smtp, port: Number(e.target.value) || 587 })} />
          <label className="flex items-center gap-2 text-xs font-semibold pt-6 cursor-pointer">
            <input type="checkbox" checked={smtp.secure} onChange={(e) => setSmtp({ ...smtp, secure: e.target.checked })} className="w-4 h-4 accent-brand-700" />
            <span>SSL/TLS (Port 465)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="SMTP Username" value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} placeholder="examlyn@sumiotech.in" />
          <Input
            label={`SMTP Password ${smtp.hasPassword ? '(Saved — leave blank to keep)' : ''}`}
            type="password"
            value={smtp.pass}
            onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })}
            placeholder={smtp.hasPassword ? '••••••••••••' : 'Enter SMTP / App Password'}
          />
          <Input label="From Name" value={smtp.fromName} onChange={(e) => setSmtp({ ...smtp, fromName: e.target.value })} />
          <Input label="From Email" value={smtp.fromEmail} onChange={(e) => setSmtp({ ...smtp, fromEmail: e.target.value })} />
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 items-end">
          <div className="flex-1 w-full">
            <Input label="Test Recipient Email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} />
          </div>
          <Button variant="outline" size="sm" isLoading={testSmtpMutation.isPending} onClick={() => testSmtpMutation.mutate()} leftIcon={<Send className="w-3.5 h-3.5" />}>
            Send Test Email
          </Button>
        </div>
      </Card>

      {/* 2. SumioPay Payment Gateway & Webhook */}
      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Webhook className="w-4 h-4 text-brand-700" /> SumioPay Payment Gateway &amp; Auto-Verify Webhook
          </h2>
          <Badge variant={gateway.enabled ? 'success' : 'secondary'}>{gateway.enabled ? 'ACTIVE' : 'MANUAL UPI'}</Badge>
        </div>

        <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div>
            <div className="font-bold text-brand-900 dark:text-brand-200">Your Express Webhook URL (HMAC-SHA256 Raw Body):</div>
            <code className="text-[11px] font-mono text-brand-700 dark:text-brand-400 break-all">{webhookUrl}</code>
          </div>
          <Button size="sm" variant="outline" onClick={copyWebhook} leftIcon={<Copy className="w-3.5 h-3.5" />}>
            {copiedWebhook ? 'Copied!' : 'Copy URL'}
          </Button>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-bold">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={gateway.enabled} onChange={(e) => setGateway({ ...gateway, enabled: e.target.checked })} className="w-4 h-4 accent-brand-700" />
            <span>Enable SumioPay Auto-Verify Gateway</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={gateway.testMode} onChange={(e) => setGateway({ ...gateway, testMode: e.target.checked })} className="w-4 h-4 accent-amber-600" />
            <span>Test / Sandbox Mode</span>
          </label>
          <Badge variant={gateway.secretsEncrypted ? 'success' : 'secondary'}>
            {gateway.secretsEncrypted ? 'AES-256-GCM ENCRYPTED IN DB' : 'ENCRYPT ON SAVE'}
          </Badge>
        </div>

        <Input
          label="Gateway API Base URL (Must start with https:// — NOT your sp_live key!)"
          value={gateway.apiBaseUrl}
          onChange={(e) => setGateway({ ...gateway, apiBaseUrl: e.target.value })}
          placeholder="https://apipay.sumiotech.in/api"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={`API Key / x-api-key ${gateway.hasApiKey ? `(Saved: ${gateway.apiKeyMasked || '••••'} — blank keeps)` : ''}`}
            type="password"
            value={gateway.apiKey}
            onChange={(e) => setGateway({ ...gateway, apiKey: e.target.value })}
            placeholder={gateway.hasApiKey ? gateway.apiKeyMasked || '••••••••' : 'sp_live_...'}
          />
          <Input
            label={`API Secret / x-api-secret ${gateway.hasApiSecret ? `(Saved: ${gateway.apiSecretMasked || '••••'} — blank keeps)` : ''}`}
            type="password"
            value={gateway.apiSecret}
            onChange={(e) => setGateway({ ...gateway, apiSecret: e.target.value })}
            placeholder={gateway.hasApiSecret ? gateway.apiSecretMasked || '••••••••' : 'sp_sec_...'}
          />
        </div>
        <Input
          label={`Webhook Signing Secret ${gateway.hasWebhookSecret ? `(Saved: ${gateway.webhookSecretMasked || '••••'} — blank keeps)` : ''}`}
          type="password"
          value={gateway.webhookSecret}
          onChange={(e) => setGateway({ ...gateway, webhookSecret: e.target.value })}
          placeholder={gateway.hasWebhookSecret ? gateway.webhookSecretMasked || '••••••••' : 'whsec_...'}
        />
      </Card>

      {/* 3. Android APK Distribution & Auto-Update Control */}
      <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-brand-700" /> Android APK Download, Live Sync &amp; Auto-Update
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input label="APK Download URL" value={appDist.apkDownloadUrl} onChange={(e) => setAppDist({ ...appDist, apkDownloadUrl: e.target.value })} placeholder="/Examlyn.apk" />
          <Input label="Version Label" value={appDist.apkVersionLabel} onChange={(e) => setAppDist({ ...appDist, apkVersionLabel: e.target.value })} placeholder="v1.2 Android APK" />
          <Input label="APK Version Code (Bump to notify installed APKs)" type="number" value={String(appDist.apkVersionCode)} onChange={(e) => setAppDist({ ...appDist, apkVersionCode: Number(e.target.value) || 1 })} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Live Web Release Version (Triggers auto cache-refresh inside APK)" value={appDist.webReleaseVersion} onChange={(e) => setAppDist({ ...appDist, webReleaseVersion: e.target.value })} placeholder="2026.12.31.r3" />
          <Input label="Update Message (Optional)" value={appDist.updateMessage} onChange={(e) => setAppDist({ ...appDist, updateMessage: e.target.value })} placeholder="New mock tests, UI & bug fixes" />
        </div>
        <div className="flex flex-wrap gap-5 text-xs font-bold text-slate-700 dark:text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={appDist.showDownloadPopup} onChange={(e) => setAppDist({ ...appDist, showDownloadPopup: e.target.checked })} className="w-4 h-4 accent-brand-700" />
            <span>Show &quot;Install Examlyn App&quot; popup on Website</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={appDist.forceUpdate} onChange={(e) => setAppDist({ ...appDist, forceUpdate: e.target.checked })} className="w-4 h-4 accent-amber-600" />
            <span>Require Update (Hide Dismiss button)</span>
          </label>
        </div>
      </Card>
    </div>
  );
};
