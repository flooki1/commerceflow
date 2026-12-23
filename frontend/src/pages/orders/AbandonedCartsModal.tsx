import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import {
  X,
  ShoppingCart,
  Send,
  Gift,
  Clock,
  Phone,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Percent,
} from 'lucide-react';

interface AbandonedCartsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AbandonedCartsModal: React.FC<AbandonedCartsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [discountCode, setDiscountCode] = useState('SAVE10');
  const [discountPercent, setDiscountPercent] = useState(10);
  const [notifyTelegram, setNotifyTelegram] = useState(true);
  const [notifySms, setNotifySms] = useState(true);
  const [resultMsg, setResultMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch abandoned carts
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['abandonedCarts'],
    queryFn: async () => {
      const res = await ordersApi.getAbandonedCarts();
      return res.data;
    },
    enabled: isOpen,
  });

  const carts: any[] = data?.items || [];
  const totalValue = data?.total_abandoned_value || 0;

  // Toggle select all
  const handleToggleSelectAll = () => {
    if (selectedIds.length === carts.length && carts.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(carts.map((c) => c.id));
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Recover mutation
  const recoverMutation = useMutation({
    mutationFn: async () => {
      const targets = selectedIds.length > 0 ? selectedIds : carts.map((c) => c.id);
      return ordersApi.recoverAbandonedCarts({
        target_ids: targets,
        discount_code: discountCode,
        discount_percent: discountPercent,
        notify_telegram: notifyTelegram,
        notify_sms: notifySms,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['abandonedCarts'] });
      setResultMsg({
        type: 'success',
        text: res.data?.message || 'کمپین بازیابی سبدهای خرید با موفقیت ارسال شد.',
      });
      refetch();
    },
    onError: (err: any) => {
      setResultMsg({
        type: 'error',
        text: err.response?.data?.detail || 'خطا در ارسال کمپین بازیابی.',
      });
    },
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in" dir="rtl">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-50/80 via-orange-50/60 to-rose-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-800 text-sm">موتور بازیابی سبدهای خرید رها شده</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-200/80 text-amber-900 font-extrabold">
                  {carts.length} سفارش معلق
                </span>
              </div>
              <p className="text-xs text-slate-500">ارسال خودکار پیامک و پیام تلگرام همراه با کوپن تخفیف برای بازگرداندن مشتریان</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Campaign Stats Card */}
        <div className="p-4 bg-slate-50/70 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-slate-400 block text-[11px]">مجموع ارزش سبدهای رها شده:</span>
            <span className="font-black text-slate-800 text-sm">{formatCurrency(totalValue)}</span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-slate-400 block text-[11px]">تعداد مشتریان چشم‌انتظار:</span>
            <span className="font-bold text-amber-700">{carts.length} مشتری</span>
          </div>

          <div className="p-3 bg-white rounded-xl border border-slate-200/80">
            <span className="text-slate-400 block text-[11px]">انتخاب شده برای ارسال:</span>
            <span className="font-bold text-indigo-700">
              {selectedIds.length > 0 ? `${selectedIds.length} سبد` : 'تمام سبدها (همه‌گیر)'}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Recovery Offer Settings */}
          <div className="p-4 bg-gradient-to-r from-amber-50/50 to-orange-50/30 rounded-2xl border border-amber-200/80 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>پیشنهاد ترغیب‌کننده برای بازگشت مشتری:</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  کد تخفیف اختصاصی:
                </label>
                <input
                  type="text"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  درصد تخفیف تشویقی:
                </label>
                <select
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                >
                  <option value={5}>۵٪ تخفیف</option>
                  <option value={10}>۱۰٪ تخفیف (پیشنهادی)</option>
                  <option value={15}>۱۵٪ تخفیف</option>
                  <option value={20}>۲۰٪ تخفیف ویژه</option>
                </select>
              </div>
            </div>

            {/* Channels */}
            <div className="pt-2 flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={notifyTelegram}
                  onChange={(e) => setNotifyTelegram(e.target.checked)}
                  className="rounded w-4 h-4 text-sky-600 focus:ring-sky-500"
                />
                <span className="flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
                  ارسال به تلگرام
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={notifySms}
                  onChange={(e) => setNotifySms(e.target.checked)}
                  className="rounded w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  ارسال پیامک (SMS)
                </span>
              </label>
            </div>
          </div>

          {/* Carts List Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">لیست سبدهای خرید و فاکتورهای منتظر پرداخت:</span>
              {carts.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="text-indigo-600 hover:text-indigo-800 font-bold text-[11px]"
                >
                  {selectedIds.length === carts.length ? 'لغو انتخاب همه' : 'انتخاب همه سبدها'}
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="py-12 flex items-center justify-center text-xs text-slate-400 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال بارگذاری سبدهای معلق...</span>
              </div>
            ) : carts.length === 0 ? (
              <div className="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400 space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                <p className="font-bold text-slate-600">عالی است! در حال حاضر هیچ سبد رها شده‌ای ندارید.</p>
                <p className="text-[11px]">تمام سفارشات ثبت‌شده نهایی و پرداخت شده‌اند.</p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {carts.map((cart) => {
                  const isChecked = selectedIds.includes(cart.id);
                  return (
                    <div
                      key={cart.id}
                      onClick={() => handleToggleRow(cart.id)}
                      className={`p-3 text-xs flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isChecked ? 'bg-amber-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-slate-800">
                            <span>{cart.customer_name}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({cart.order_number})</span>
                          </div>
                          <span className="text-[11px] text-slate-400">{cart.items_summary}</span>
                        </div>
                      </div>

                      <div className="text-left shrink-0">
                        <span className="font-bold text-slate-900 block">{formatCurrency(cart.total_amount)}</span>
                        <div className="flex items-center gap-1 text-[10px] text-amber-700">
                          <Clock className="w-3 h-3" />
                          <span>{cart.elapsed_hours > 0 ? `${cart.elapsed_hours} ساعت پیش` : 'به‌تازگی'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Feedback Result */}
          {resultMsg && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-center gap-2 animate-in fade-in ${
                resultMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-200'
              }`}
            >
              {resultMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="font-bold">{resultMsg.text}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 transition-colors"
          >
            بستن
          </button>

          <button
            type="button"
            onClick={() => recoverMutation.mutate()}
            disabled={recoverMutation.isPending || carts.length === 0}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-xs disabled:opacity-50"
          >
            {recoverMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              ارسال پیام یادآوری بازیابی ({selectedIds.length > 0 ? `${selectedIds.length} سبد` : `همه ${carts.length} سبد`})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
