import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Tag, 
  Plus, 
  Trash2, 
  Edit2, 
  Percent, 
  IndianRupee, 
  Calendar, 
  CheckCircle2, 
  Copy, 
  Scissors 
} from 'lucide-react';
import { couponsApi } from '../../lib/api';
import { Button, Input, Select, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface CouponItem {
  _id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number;
  maxUses: number;
  usedCount: number;
  validTill: string;
  isActive: boolean;
  createdAt: string;
}

export const CouponsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);

  // Form State
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>('percentage');
  const [discountValue, setDiscountValue] = useState('20');
  const [minOrderAmount, setMinOrderAmount] = useState('49');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('50');
  const [maxUses, setMaxUses] = useState('1000');
  const [validTill, setValidTill] = useState(
    new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [isActive, setIsActive] = useState(true);
  const [notifyUsers, setNotifyUsers] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => couponsApi.getAll(),
  });

  const coupons: CouponItem[] = data?.coupons || [];

  const createMutation = useMutation({
    mutationFn: (cData: any) => couponsApi.create(cData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create coupon'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, cData }: { id: string; cData: any }) => couponsApi.update(id, cData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update coupon'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => couponsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete coupon'),
  });

  const resetForm = () => {
    setEditingCoupon(null);
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('20');
    setMinOrderAmount('49');
    setMaxDiscountAmount('50');
    setMaxUses('1000');
    setValidTill(new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setIsActive(true);
    setNotifyUsers(true);
  };

  const handleOpenEdit = (c: CouponItem) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDescription(c.description || '');
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMinOrderAmount(String(c.minOrderAmount || 0));
    setMaxDiscountAmount(String(c.maxDiscountAmount || 100));
    setMaxUses(String(c.maxUses || 1000));
    setValidTill(c.validTill ? c.validTill.split('T')[0] : '');
    setIsActive(c.isActive);
    setNotifyUsers(true);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !discountValue) return;

    const payload = {
      code: code.trim().toUpperCase(),
      description,
      discountType,
      discountValue: Number(discountValue),
      minOrderAmount: Number(minOrderAmount || 0),
      maxDiscountAmount: Number(maxDiscountAmount || 100),
      maxUses: Number(maxUses || 1000),
      validTill,
      isActive,
      notifyUsers
    };

    if (editingCoupon) {
      updateMutation.mutate({ id: editingCoupon._id, cData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-700 border border-brand-500/20">
              Promotions & Growth
            </span>
            <span className="text-xs text-slate-500">• Test Pass Discounts</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2">
            <Tag className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            Promo Coupons & Discount Manager
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Launch festival offers, influencer codes, and flat or percentage discounts for test pass checkouts.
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
          Create Promo Coupon
        </Button>
      </div>

      {/* ── COUPONS LIST ── */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading coupons...</div>
      ) : coupons.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-10 w-10 text-slate-400" />}
          title="No Active Coupons"
          description="Create a promo coupon code (e.g. FIRSTPASS, DIWALI50) to boost student subscriptions."
          action={
            <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)}>
              Create Promo Code
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {coupons.map((c) => (
            <Card
              key={c._id}
              className={`p-5 border flex flex-col justify-between ${
                c.isActive ? 'border-slate-200 dark:border-slate-800' : 'opacity-60 bg-slate-50 dark:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-black px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 tracking-wider">
                      {c.code}
                    </span>
                  </div>
                  <Badge variant={c.isActive ? 'success' : 'secondary'} size="sm">
                    {c.isActive ? 'Active' : 'Disabled'}
                  </Badge>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 min-h-[32px]">
                  {c.description}
                </p>

                <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5 font-medium">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Discount:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `Flat ₹${c.discountValue} OFF`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Min Order:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">₹{c.minOrderAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Usage:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{c.usedCount} / {c.maxUses}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Valid Till:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {c.validTill ? new Date(c.validTill).toLocaleDateString() : 'Lifetime'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(c)}
                  title="Edit Coupon"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete coupon code ${c.code}?`)) {
                      deleteMutation.mutate(c._id);
                    }
                  }}
                  title="Delete Coupon"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── CREATE / EDIT MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create Promo Code'}
        description="Set discount percentage or flat rate, minimum pass price, and usage limits."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Coupon Code *"
              placeholder="e.g. DIWALI50"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
            />
            <Select
              label="Discount Type *"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as any)}
            >
              <option value="percentage">Percentage (%) Discount</option>
              <option value="flat">Flat Amount (₹) Discount</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={discountType === 'percentage' ? 'Discount % *' : 'Flat Discount (₹) *'}
              type="number"
              placeholder="20"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              required
            />
            <Input
              label="Min Order Amount (₹)"
              type="number"
              placeholder="49"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
            />
            <Input
              label="Max Usage Limit"
              type="number"
              placeholder="1000"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Validity Expiry Date"
              type="date"
              value={validTill}
              onChange={(e) => setValidTill(e.target.value)}
            />
            <Input
              label="Description / Campaign Name"
              placeholder="e.g. Special festive discount"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="pt-2 space-y-2.5">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Active & Valid for student checkout
            </label>
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 text-xs font-semibold text-brand-900 dark:text-brand-200 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyUsers}
                onChange={(e) => setNotifyUsers(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Broadcast this offer code notification to all students automatically</span>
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
              {editingCoupon ? 'Update Coupon' : 'Create Coupon'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
