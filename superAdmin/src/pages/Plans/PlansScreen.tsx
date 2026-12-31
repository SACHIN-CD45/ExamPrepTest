import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  CreditCard, 
  Plus, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  Zap, 
  Sparkles, 
  IndianRupee, 
  Clock, 
  ShieldCheck,
  Eye,
  EyeOff,
  QrCode,
  Copy,
  Check,
  CheckCircle,
  XCircle,
  Search,
  RefreshCw,
  ExternalLink,
  Save,
  AlertCircle
} from 'lucide-react';
import { plansApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface PlanItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number;
  durationDays: number;
  durationLabel: string;
  badge: string;
  features: string[];
  mockTestsLimit?: number;
  omrDownloadsLimit?: number;
  targetRole?: 'ALL' | 'STUDENT' | 'TEACHER';
  isPopular: boolean;
  isActive: boolean;
  order: number;
  createdAt: string;
}

export const PlansScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'approvals' | 'plans'>('approvals');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanItem | null>(null);

  // UPI Approvals Filters & States
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);

  // UPI Gateway Settings State
  const [upiIdInput, setUpiIdInput] = useState('');
  const [merchantNameInput, setMerchantNameInput] = useState('Examlyn EdTech');
  const [customQrInput, setCustomQrInput] = useState('');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);
  const [saveErrorMsg, setSaveErrorMsg] = useState('');

  // 1. Fetch Dynamic UPI Gateway Configuration
  const { data: upiSettings } = useQuery({
    queryKey: ['admin-payment-settings'],
    queryFn: () => plansApi.getPaymentSettings(),
  });

  useEffect(() => {
    if (upiSettings) {
      if (upiSettings.upiId) setUpiIdInput(upiSettings.upiId);
      if (upiSettings.merchantName) setMerchantNameInput(upiSettings.merchantName);
      if (upiSettings.customQrImageUrl) setCustomQrInput(upiSettings.customQrImageUrl);
    }
  }, [upiSettings]);

  // 2. Update UPI Gateway Configuration Mutation
  const updateSettingsMutation = useMutation({
    mutationFn: (data: { upiId: string; merchantName: string; customQrImageUrl?: string }) => plansApi.updatePaymentSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payment-settings'] });
      setSaveErrorMsg('');
      setSaveSuccessMsg(true);
      setTimeout(() => setSaveSuccessMsg(false), 3000);
    },
    onError: (err: any) => setSaveErrorMsg(err?.response?.data?.error || 'Failed to update UPI settings'),
  });

  // 3. Fetch Aspirant Subscription Requests
  const { data: requestsData, isLoading: isLoadingRequests, refetch: refetchRequests } = useQuery({
    queryKey: ['admin-subscription-requests', statusFilter, searchQuery],
    queryFn: () => plansApi.getRequests({ status: statusFilter, search: searchQuery }),
    refetchInterval: 15000, // auto-refresh every 15s for live incoming payments
  });

  const requests = requestsData?.requests || [];
  const requestCounts = requestsData?.counts || { all: 0, pending: 0, approved: 0, rejected: 0 };

  // 4. Action Request (Approve / Reject) Mutation
  const actionRequestMutation = useMutation({
    mutationFn: ({ id, action, remarks }: { id: string; action: 'approve' | 'reject'; remarks?: string }) =>
      plansApi.actionRequest(id, action, remarks),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-requests'] });
      alert(data.message || 'Payment status updated successfully');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Action failed'),
  });

  const handleCopyUtr = (utr: string) => {
    navigator.clipboard.writeText(utr);
    setCopiedUtr(utr);
    setTimeout(() => setCopiedUtr(null), 2500);
  };

  const handleSaveUpiSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!upiIdInput.trim()) {
      alert('Please enter a valid UPI ID');
      return;
    }
    updateSettingsMutation.mutate({
      upiId: upiIdInput.trim(),
      merchantName: merchantNameInput.trim() || 'Examlyn EdTech',
      customQrImageUrl: customQrInput.trim()
    });
  };

  // Form States for Plan Editor
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('49');
  const [originalPrice, setOriginalPrice] = useState('199');
  const [durationDays, setDurationDays] = useState('30');
  const [durationLabel, setDurationLabel] = useState('1 Month (30 Days)');
  const [badge, setBadge] = useState('Starter');
  const [featuresText, setFeaturesText] = useState('');
  const [mockTestsLimit, setMockTestsLimit] = useState('-1');
  const [omrDownloadsLimit, setOmrDownloadsLimit] = useState('-1');
  const [targetRole, setTargetRole] = useState<'ALL' | 'STUDENT' | 'TEACHER'>('ALL');
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [notifyUsers, setNotifyUsers] = useState(true);
  const [order, setOrder] = useState('1');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => plansApi.getAll(),
  });

  const plans: PlanItem[] = data?.plans || [];

  const createMutation = useMutation({
    mutationFn: (pData: any) => plansApi.create(pData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create plan'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, pData }: { id: string; pData: any }) => plansApi.update(id, pData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update plan'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => plansApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-plans'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete plan'),
  });

  const resetForm = () => {
    setEditingPlan(null);
    setName('');
    setSlug('');
    setDescription('');
    setPrice('49');
    setOriginalPrice('199');
    setDurationDays('30');
    setDurationLabel('1 Month (30 Days)');
    setBadge('Starter');
    setFeaturesText('');
    setMockTestsLimit('-1');
    setOmrDownloadsLimit('-1');
    setTargetRole('ALL');
    setIsPopular(false);
    setIsActive(true);
    setNotifyUsers(true);
    setOrder('1');
  };

  const handleOpenEdit = (p: PlanItem) => {
    setEditingPlan(p);
    setName(p.name);
    setSlug(p.slug);
    setDescription(p.description || '');
    setPrice(String(p.price));
    setOriginalPrice(String(p.originalPrice));
    setDurationDays(String(p.durationDays));
    setDurationLabel(p.durationLabel || `${p.durationDays} Days`);
    setBadge(p.badge || '');
    setFeaturesText(p.features ? p.features.join('\n') : '');
    setMockTestsLimit(String(p.mockTestsLimit !== undefined ? p.mockTestsLimit : -1));
    setOmrDownloadsLimit(String(p.omrDownloadsLimit !== undefined ? p.omrDownloadsLimit : -1));
    setTargetRole(p.targetRole || 'ALL');
    setIsPopular(p.isPopular);
    setIsActive(p.isActive);
    setNotifyUsers(true);
    setOrder(String(p.order || 0));
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    const features = featuresText
      .split('\n')
      .map(f => f.trim())
      .filter(Boolean);

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description,
      price: Number(price),
      originalPrice: Number(originalPrice || Number(price) * 2),
      durationDays: Number(durationDays || 30),
      durationLabel,
      badge,
      features,
      mockTestsLimit: Number(mockTestsLimit),
      omrDownloadsLimit: Number(omrDownloadsLimit),
      targetRole,
      isPopular,
      isActive,
      notifyUsers,
      order: Number(order || 0)
    };

    if (editingPlan) {
      updateMutation.mutate({ id: editingPlan._id, pData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const togglePlanActive = (plan: PlanItem) => {
    updateMutation.mutate({
      id: plan._id,
      pData: { isActive: !plan.isActive }
    });
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              Monetization Engine
            </span>
            <span className="text-xs text-slate-500">• ₹49 to ₹99 Test Pass</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            Subscription Passes & Pricing CMS
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create and adjust student subscription tiers, duration, pricing (₹49 - ₹99), and feature bullets in real-time.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="font-bold shrink-0"
        >
          Create New Plan
        </Button>
      </div>

      {/* ── TABS SWITCHER ── */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-3 flex-wrap">
        <button
          onClick={() => setActiveTab('approvals')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'approvals'
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>UPI Approvals & QR Settings</span>
          {requestCounts.pending > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 animate-pulse">
              {requestCounts.pending} Pending
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('plans')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'plans'
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Subscription Plans ({plans.length})</span>
        </button>
      </div>

      {/* ── TAB 1: UPI APPROVALS & QR GATEWAY CONFIG ── */}
      {activeTab === 'approvals' && (
        <div className="space-y-6">
          
          {/* Live UPI Gateway Settings Card */}
          <Card className="p-6 bg-slate-900/90 border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-brand-400" />
                  Live UPI ID & QR Code Settings
                </h3>
                <p className="text-xs text-slate-400">
                  This UPI ID generates the dynamic QR code for all students on the checkout screen.
                </p>
              </div>

              {saveSuccessMsg && (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/30 animate-fade-in">
                  <Check className="w-3.5 h-3.5" /> Updated in Database!
                </span>
              )}
              {saveErrorMsg && (
                <span className="text-xs font-bold text-rose-400 flex items-center gap-1 bg-rose-500/10 px-3 py-1 rounded-lg border border-rose-500/30 animate-fade-in" role="alert">
                  <AlertCircle className="w-3.5 h-3.5" /> {saveErrorMsg}
                </span>
              )}
            </div>

            <form onSubmit={handleSaveUpiSettings} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <Input
                  label="Active UPI ID *"
                  placeholder="e.g. yourname@okhdfcbank / paytm / ybl"
                  value={upiIdInput}
                  onChange={(e) => setUpiIdInput(e.target.value.trim())}
                  required
                />

                <Input
                  label="Merchant / Business Name *"
                  placeholder="e.g. Examlyn EdTech / Sachin Kumar"
                  value={merchantNameInput}
                  onChange={(e) => setMerchantNameInput(e.target.value)}
                  required
                />

                <Input
                  label="Real UPI QR Code Image URL (Optional)"
                  placeholder="e.g. https://... or leave blank for dynamic QR"
                  value={customQrInput}
                  onChange={(e) => setCustomQrInput(e.target.value.trim())}
                />
              </div>

              {/* Informative Guidance on Banking Name & Custom QR */}
              <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="text-slate-300 space-y-0.5">
                  <p className="font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                    How Banking Name resolution works in Google Pay / PhonePe:
                  </p>
                  <p className="text-slate-400 text-[11px]">
                    UPI apps (Google Pay, PhonePe, Paytm) verify the payee bank account live with NPCI using the UPI ID. 
                    If you use your real personal/business UPI ID or paste your official PhonePe/GPay QR image URL above, banking apps will display your exact verified name!
                  </p>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={updateSettingsMutation.isPending}
                  leftIcon={<Save className="w-4 h-4" />}
                  className="font-bold h-9 shrink-0 cursor-pointer text-xs"
                >
                  Save Live UPI Settings
                </Button>
              </div>
            </form>
          </Card>

          {/* Aspirant Payment Verification Queue */}
          <Card className="p-6 bg-slate-900/90 border-slate-800 shadow-xl space-y-5">
            
            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              
              {/* Status Filter Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                {[
                  { key: 'pending', label: 'Pending Verification', count: requestCounts.pending, color: 'text-amber-400' },
                  { key: 'approved', label: 'Approved & Active', count: requestCounts.approved, color: 'text-emerald-400' },
                  { key: 'rejected', label: 'Rejected', count: requestCounts.rejected, color: 'text-rose-400' },
                  { key: 'all', label: 'All Requests', count: requestCounts.all, color: 'text-slate-400' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`ml-1.5 text-[11px] font-mono ${tab.color}`}>({tab.count})</span>
                  </button>
                ))}
              </div>

              {/* Search Box */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search candidate or UTR..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 w-48 sm:w-60"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchRequests()}
                  title="Refresh List"
                  className="cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              </div>

            </div>

            {/* Requests Table */}
            {isLoadingRequests ? (
              <div className="p-12 text-center text-xs text-slate-400">Loading payment requests...</div>
            ) : requests.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400 font-bold">No {statusFilter !== 'all' ? statusFilter : ''} payment requests found.</p>
                <p className="text-[11px] text-slate-500">When candidates submit their 12-digit UTR on the checkout screen, they appear here instantly.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider font-semibold">
                      <th className="py-3 px-3">Candidate</th>
                      <th className="py-3 px-3">Plan & Amount</th>
                      <th className="py-3 px-3">12-Digit UTR Number</th>
                      <th className="py-3 px-3">Submitted At</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {requests.map((req: any) => (
                      <tr key={req._id} className="hover:bg-slate-850/50 transition-colors">
                        
                        {/* Candidate */}
                        <td className="py-3 px-3 font-sans">
                          <div className="font-bold text-white text-xs">{req.userName}</div>
                          <div className="text-[11px] text-slate-400">{req.userEmail}</div>
                          {req.userPhone && <div className="text-[10px] text-slate-500">{req.userPhone}</div>}
                        </td>

                        {/* Plan & Amount */}
                        <td className="py-3 px-3 font-sans">
                          <div className="font-bold text-slate-200">{req.planName}</div>
                          <div className="text-xs font-black font-mono text-emerald-400">₹{req.finalAmount}</div>
                          {req.couponCode && (
                            <span className="text-[10px] text-brand-400 font-bold">Coupon: {req.couponCode}</span>
                          )}
                        </td>

                        {/* 12-Digit UTR */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-amber-300 select-all bg-slate-950 px-2 py-1 rounded-lg border border-slate-800">
                              {req.utrNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyUtr(req.utrNumber)}
                              className="p-1 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                              title="Copy UTR"
                            >
                              {copiedUtr === req.utrNumber ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>

                        {/* Submitted At */}
                        <td className="py-3 px-3 text-slate-400 text-[11px] font-sans">
                          {new Date(req.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-3 font-sans">
                          {req.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                              <Clock className="w-3 h-3 animate-pulse" /> Pending
                            </span>
                          )}
                          {req.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle className="w-3 h-3" /> Approved
                            </span>
                          )}
                          {req.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                              <XCircle className="w-3 h-3" /> Rejected
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-right font-sans">
                          {req.status === 'pending' ? (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="primary"
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] py-1 px-2.5 cursor-pointer"
                                onClick={() => {
                                  if (confirm(`Confirm receipt of ₹${req.finalAmount} for UTR ${req.utrNumber}? This will instantly unlock PRO Pass for ${req.userName}.`)) {
                                    actionRequestMutation.mutate({ id: req._id, action: 'approve' });
                                  }
                                }}
                              >
                                Approve & Unlock
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                className="text-[11px] py-1 px-2 cursor-pointer"
                                onClick={() => {
                                  const reason = prompt('Enter rejection reason (optional):', 'UTR not found in bank statement');
                                  if (reason !== null) {
                                    actionRequestMutation.mutate({ id: req._id, action: 'reject', remarks: reason });
                                  }
                                }}
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-500">
                              {req.status === 'approved' ? `Approved on ${new Date(req.approvedAt || req.updatedAt).toLocaleDateString()}` : 'Rejected'}
                            </span>
                          )}
                        </td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </Card>

        </div>
      )}

      {/* ── TAB 2: PLANS GRID ── */}
      {activeTab === 'plans' && (
        <>
          {isLoading ? (
            <div className="p-12 text-center text-xs text-slate-400">Loading subscription tiers...</div>
          ) : plans.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-10 w-10 text-slate-400" />}
              title="No Subscription Plans Configured"
              description="Create your first test series pass (e.g. ₹49 Starter or ₹99 Annual Pass) to start monetizing."
              action={
                <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)}>
                  Add Subscription Plan
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const discountPct = p.originalPrice > p.price
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
              : 0;

            return (
              <Card
                key={p._id}
                className={`p-6 flex flex-col justify-between border relative transition-all ${
                  p.isPopular
                    ? 'border-brand-500 ring-2 ring-brand-500/20 shadow-lg'
                    : 'border-slate-200 dark:border-slate-800'
                } ${!p.isActive ? 'opacity-60 bg-slate-50/50 dark:bg-slate-900/50' : ''}`}
              >
                {/* Badges */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    {p.badge && (
                      <Badge variant="brand" size="sm" className="font-extrabold uppercase text-[10px]">
                        {p.badge}
                      </Badge>
                    )}
                    {p.isPopular && (
                      <Badge variant="warning" size="sm" className="font-extrabold text-[10px]">
                        🔥 Popular
                      </Badge>
                    )}
                  </div>
                  <Badge variant={p.isActive ? 'success' : 'secondary'} size="sm">
                    {p.isActive ? 'Active on Student App' : 'Disabled'}
                  </Badge>
                </div>

                {/* Plan Title & Price */}
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {p.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[32px]">
                    {p.description}
                  </p>

                  <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black text-slate-900 dark:text-white flex items-center">
                        ₹{p.price}
                      </span>
                      {p.originalPrice > p.price && (
                        <span className="text-sm font-semibold text-slate-400 line-through">
                          ₹{p.originalPrice}
                        </span>
                      )}
                      {discountPct > 0 && (
                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 ml-auto">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 font-medium">
                      <Clock className="h-3.5 w-3.5 text-brand-500" />
                      Validity: {p.durationLabel}
                    </p>

                    {/* CTO Quota Chips */}
                    <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px] font-bold">
                      <div className="p-2 rounded-xl bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200/50 dark:border-brand-900/50">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-brand-500">Mocks Allowed</span>
                        {p.mockTestsLimit === -1 || p.mockTestsLimit === undefined ? '🔥 Unlimited' : `🎯 ${p.mockTestsLimit} Tests`}
                      </div>
                      <div className="p-2 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/50 dark:border-purple-900/50">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-purple-500">OMR Booklets</span>
                        {p.omrDownloadsLimit === -1 || p.omrDownloadsLimit === undefined ? '🔥 Unlimited' : `📄 ${p.omrDownloadsLimit} OMRs`}
                      </div>
                    </div>
                  </div>

                  {/* Feature Bullets */}
                  <div className="mt-4 space-y-2">
                    <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider">Features Included:</p>
                    {p.features && p.features.length > 0 ? (
                      <ul className="space-y-1.5">
                        {p.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No specific features listed.</p>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => togglePlanActive(p)}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    {p.isActive ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-amber-500" /> Hide from App
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-500" /> Make Live
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(p)}
                      title="Edit Plan"
                    >
                      <Edit2 className="h-3.5 w-3.5 text-slate-600" />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        if (confirm(`Are you sure you want to remove the plan "${p.name}"?`)) {
                          deleteMutation.mutate(p._id);
                        }
                      }}
                      title="Delete Plan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      </>
      )}

      {/* ── CREATE / EDIT MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPlan ? `Edit Subscription Pass: ${editingPlan.name}` : 'Create New Subscription Tier'}
        description="Set pricing (₹49 - ₹99), validity duration, feature highlights, and active status for student app."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Plan Title *"
              placeholder="e.g. Starter Monthly Pass"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="URL Slug (Optional)"
              placeholder="e.g. starter-monthly-pass"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Selling Price (₹) *"
              type="number"
              min="0"
              placeholder="49"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
            <Input
              label="Strikethrough Price (₹)"
              type="number"
              min="0"
              placeholder="199"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
            />
            <Input
              label="Badge / Tag"
              placeholder="e.g. Starter / Best Value"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Duration in Days *"
              type="number"
              min="1"
              max="730"
              placeholder="30"
              value={durationDays}
              onChange={(e) => {
                setDurationDays(e.target.value);
                setDurationLabel(`${e.target.value} Days`);
              }}
              required
            />
            <Input
              label="Duration Label *"
              placeholder="e.g. 1 Month (30 Days)"
              value={durationLabel}
              onChange={(e) => setDurationLabel(e.target.value)}
              required
            />
          </div>

          <div>
            <Textarea
              label="Short Description"
              placeholder="Brief summary shown on top of the pass card..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          {/* Quota & Target Audience Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <Input
                label="Mock Tests Quota *"
                type="number"
                placeholder="-1 for Unlimited"
                value={mockTestsLimit}
                onChange={(e) => setMockTestsLimit(e.target.value)}
                required
              />
              <span className="text-[10px] text-slate-500 font-medium mt-1 block">Set -1 for Unlimited or e.g. 2, 10</span>
            </div>
            <div>
              <Input
                label="OMR Booklets Quota *"
                type="number"
                placeholder="-1 for Unlimited"
                value={omrDownloadsLimit}
                onChange={(e) => setOmrDownloadsLimit(e.target.value)}
                required
              />
              <span className="text-[10px] text-slate-500 font-medium mt-1 block">Set -1 for Unlimited or e.g. 5, 20</span>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Role *
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="ALL">All (Students & Teachers)</option>
                <option value="STUDENT">Students Only</option>
                <option value="TEACHER">Teachers / Coaching Only</option>
              </select>
              <span className="text-[10px] text-slate-500 font-medium mt-1 block">Controls which portal sees this pass</span>
            </div>
          </div>

          <div>
            <Textarea
              label="Feature Bullets (1 per line) *"
              placeholder={`Unlimited Access to 150+ Mocks\nBilingual Dual Engine Switcher\nMistake Vault & AI Coach\nAll India & State Rank Percentile`}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              rows={4}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <Input
              label="Sort Order"
              type="number"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 mt-6 cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Mark as 🔥 Popular Choice
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 mt-6 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Make Active on Student App
            </label>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 text-xs font-semibold text-brand-900 dark:text-brand-200 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyUsers}
              onChange={(e) => setNotifyUsers(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>Notify all users about this pass / price update (shows in app Notification Bell)</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editingPlan ? 'Save Changes' : 'Publish Plan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
