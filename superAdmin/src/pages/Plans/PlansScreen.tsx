import React, { useState } from 'react';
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
  EyeOff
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
  isPopular: boolean;
  isActive: boolean;
  order: number;
  createdAt: string;
}

export const PlansScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanItem | null>(null);

  // Form States
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('49');
  const [originalPrice, setOriginalPrice] = useState('199');
  const [durationDays, setDurationDays] = useState('30');
  const [durationLabel, setDurationLabel] = useState('1 Month (30 Days)');
  const [badge, setBadge] = useState('Starter');
  const [featuresText, setFeaturesText] = useState('');
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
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
    setIsPopular(false);
    setIsActive(true);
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
    setIsPopular(p.isPopular);
    setIsActive(p.isActive);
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
      isPopular,
      isActive,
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

      {/* ── PLANS GRID ── */}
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
              max="999"
              placeholder="49"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
            <Input
              label="Strikethrough Price (₹)"
              type="number"
              min="0"
              max="999"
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
