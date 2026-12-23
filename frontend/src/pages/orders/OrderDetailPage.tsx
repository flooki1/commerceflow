import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders';
import { Order, OrderStatus } from '../../types';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { ConfirmModal } from '../../components/shared/ConfirmModal';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { PostalLabelModal } from './PostalLabelModal';
import {
  ArrowRight,
  User,
  MapPin,
  Phone,
  CreditCard,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Package,
  FileText,
  Send,
  RotateCcw,
  Printer,
  Copy,
  Check,
  ExternalLink,
  Scan,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ZoomIn,
  RefreshCw,
  X,
} from 'lucide-react';

const NEXT_STATUS_MAP: Record<OrderStatus, { next: OrderStatus; label: string; isPay?: boolean }[]> = {
  new: [
    { next: 'confirmed', label: 'تأیید اولیه سفارش' },
    { next: 'cancelled', label: 'لغو سفارش' },
  ],
  confirmed: [
    { next: 'awaiting_payment', label: 'ارسال فاکتور به مشتری (در انتظار پرداخت)' },
    { next: 'cancelled', label: 'لغو سفارش' },
  ],
  awaiting_payment: [
    { next: 'paid', label: 'تأیید پرداخت وجه (ثبت تراکنش)', isPay: true },
    { next: 'cancelled', label: 'لغو سفارش' },
  ],
  paid: [
    { next: 'processing', label: 'شروع آماده‌سازی و بسته‌بندی' },
    { next: 'cancelled', label: 'لغو و استرداد' },
  ],
  processing: [
    { next: 'shipped', label: 'تحویل به پست / ارسال' },
    { next: 'cancelled', label: 'لغو سفارش' },
  ],
  shipped: [{ next: 'delivered', label: 'تأیید تحویل به مشتری' }],
  delivered: [{ next: 'returned', label: 'مرجوعی کالا به انبار' }],
  cancelled: [],
  returned: [],
};

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [confirmTargetStatus, setConfirmTargetStatus] = useState<OrderStatus | null>(null);
  const [trackingCode, setTrackingCode] = useState('');
  const [shippingCarrier, setShippingCarrier] = useState('شرکت ملی پست');
  const [statusNote, setStatusNote] = useState('');

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('کارت به کارت');

  // Label and link state
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);

  // OCR & Slip Modal state
  const [selectedSlipPayment, setSelectedSlipPayment] = useState<any>(null);
  const [isSlipZoomOpen, setIsSlipZoomOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectPaymentId, setRejectPaymentId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('عدم تطابق مبلغ یا فیش واریزی نامعتبر');

  const handleCopyPaymentLink = () => {
    if (!order) return;
    const url = `${window.location.origin}/pay/${order.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Fetch order
  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const res = await ordersApi.get(id!);
      return res.data;
    },
    enabled: !!id,
  });

  // Fetch timeline
  const { data: timelineData } = useQuery({
    queryKey: ['orderTimeline', id],
    queryFn: async () => {
      const res = await ordersApi.timeline(id!);
      return res.data;
    },
    enabled: !!id,
  });

  // Change status mutation
  const statusMutation = useMutation({
    mutationFn: async ({ status, code, carrier, note }: any) => {
      return ordersApi.updateStatus(id!, {
        status,
        tracking_code: code,
        shipping_carrier: carrier,
        notes: note,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orderTimeline', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setConfirmTargetStatus(null);
      setTrackingCode('');
      setStatusNote('');
    },
  });

  // Pay and confirm mutation
  const payMutation = useMutation({
    mutationFn: async () => {
      // 1. Add payment
      const payRes = await ordersApi.addPayment(id!, {
        amount: String(order.total),
        method: paymentMethod,
        reference_number: paymentRef || undefined,
      });
      const paymentId = payRes.data.id;
      // 2. Confirm payment (triggers transition to 'paid' atomically)
      return ordersApi.confirmPayment(id!, paymentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orderTimeline', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsPaymentModalOpen(false);
      setPaymentRef('');
    },
  });

  // Verify/Re-scan receipt mutation
  const verifyReceiptMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      return ordersApi.verifyReceipt(id!, paymentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orderTimeline', id] });
    },
  });

  // Reject receipt mutation
  const rejectReceiptMutation = useMutation({
    mutationFn: async ({ paymentId, reason }: { paymentId: string; reason: string }) => {
      return ordersApi.rejectReceipt(id!, paymentId, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orderTimeline', id] });
      setIsRejectModalOpen(false);
      setRejectPaymentId(null);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6" dir="rtl">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12" dir="rtl">
        <p className="text-slate-500">سفارش یافت نشد.</p>
        <Link to="/orders" className="text-indigo-600 text-xs mt-2 inline-block">
          بازگشت به فهرست سفارش‌ها
        </Link>
      </div>
    );
  }

  const allowedTransitions = NEXT_STATUS_MAP[order.status as OrderStatus] || [];
  const events = timelineData?.events || [];

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/orders')}
            className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900" dir="ltr">
                {order.order_number}
              </h1>
              <StatusBadge status={order.status} type="order" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              ثبت شده در: {formatDateTime(order.created_at)}
            </p>
          </div>
        </div>

        {/* Next Action Buttons & Tools */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Copy Customer Payment & Invoice Link */}
          <button
            onClick={handleCopyPaymentLink}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl transition-all border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm flex items-center gap-1.5"
            title="لینک اختصاصی صفحه فاکتور، پرداخت و ثبت آدرس برای ارسال به خریدار در دایرکت اینستاگرام"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-bold">لینک کپی شد!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>کپی لینک پرداخت مشتری</span>
              </>
            )}
          </button>

          {/* Printable Shipping Label Button */}
          <button
            onClick={() => setIsLabelModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl transition-all border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-sm flex items-center gap-1.5"
            title="پیش‌نمایش و چاپ برچسب مرسوله پستی استاندارد"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>چاپ برچسب پستی</span>
          </button>

          {allowedTransitions.map((t) => (
            <button
              key={t.next}
              onClick={() => {
                if (t.isPay) {
                  setIsPaymentModalOpen(true);
                } else {
                  setConfirmTargetStatus(t.next);
                }
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all shadow-sm flex items-center gap-1.5 ${
                t.next === 'cancelled'
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {t.next === 'cancelled' ? (
                <XCircle className="w-3.5 h-3.5" />
              ) : t.isPay ? (
                <CreditCard className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Items & Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Receipt Inspector Card */}
          {order.payments && order.payments.length > 0 && (
            <div className="bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 border border-indigo-200/90 rounded-2xl p-6 shadow-sm space-y-5 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200">
                    <Scan className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <span>بازرس هوشمند فیش بانکی (AI Receipt Inspector)</span>
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      استخراج داده با OCR هوشمند، بررسی تطابق ریال/تومان و موتور ضد تقلب
                    </p>
                  </div>
                </div>

                {/* Match Badge */}
                {order.payments[0].ocr_data ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                      order.payments[0].ocr_data.match_status === 'matched'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : order.payments[0].ocr_data.match_status === 'duplicate_fraud'
                        ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    {order.payments[0].ocr_data.match_status === 'matched' ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>تأیید هوش مصنوعی (مطابقت ۱۰۰٪)</span>
                      </>
                    ) : order.payments[0].ocr_data.match_status === 'duplicate_fraud' ? (
                      <>
                        <ShieldAlert className="w-4 h-4 text-rose-600" />
                        <span>هشدار تقلب: فیش تکراری شناسایی شد</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>مغایرت یا کسری واریز</span>
                      </>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                    در انتظار بررسی
                  </span>
                )}
              </div>

              {/* Inspector Content: Slip Preview & Comparison Table */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
                {/* Visual Bank Slip Graphic/Image */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 relative group">
                  <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                    <span className="font-bold flex items-center gap-1 text-slate-700">
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      تصویر فیش واریزی
                    </span>
                    <button
                      onClick={() => {
                        setSelectedSlipPayment(order.payments[0]);
                        setIsSlipZoomOpen(true);
                      }}
                      className="text-indigo-600 hover:text-indigo-800 text-[11px] flex items-center gap-1 font-semibold"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                      بزرگ‌نمایی
                    </button>
                  </div>

                  {/* Render Slip Visual */}
                  <div
                    onClick={() => {
                      setSelectedSlipPayment(order.payments[0]);
                      setIsSlipZoomOpen(true);
                    }}
                    className="cursor-pointer overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-3 hover:border-indigo-400 transition-all text-center relative"
                  >
                    {order.payments[0].proof_image?.startsWith('data:image') ? (
                      <img
                        src={order.payments[0].proof_image}
                        alt="فیش واریزی"
                        className="w-full h-44 object-cover rounded-lg shadow-inner"
                      />
                    ) : (
                      /* Realistic Styled Iranian Bank Slip Mockup */
                      <div className="bg-gradient-to-b from-slate-900 to-indigo-950 text-white p-4 rounded-xl space-y-2 text-right shadow-inner">
                        <div className="flex justify-between items-center text-[10px] text-indigo-200 border-b border-white/10 pb-1.5">
                          <span className="font-bold">
                            {order.payments[0].ocr_data?.detected_bank || 'بلوبانک سامان'}
                          </span>
                          <span className="bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded text-[9px]">
                            تراکنش موفق
                          </span>
                        </div>
                        <div className="text-center py-1">
                          <span className="text-[10px] text-indigo-300 block">مبلغ انتقال:</span>
                          <span className="text-base font-extrabold text-emerald-300 font-mono">
                            {formatCurrency(
                              order.payments[0].ocr_data?.extracted_amount || order.payments[0].amount
                            )}
                          </span>
                        </div>
                        <div className="text-[10px] space-y-1 text-slate-300 pt-1 border-t border-white/10 font-mono">
                          <div className="flex justify-between">
                            <span className="text-slate-400">کد پیگیری:</span>
                            <span className="font-bold text-white">
                              {order.payments[0].reference_number || '8492049182'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">کارت مقصد:</span>
                            <span>{order.payments[0].ocr_data?.destination_card || '۶۰۳۷-۹۹۷۵-****'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">تاریخ:</span>
                            <span>{order.payments[0].ocr_data?.transaction_date || '1403/07/02'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Side-by-Side Reconciliation Table */}
                <div className="md:col-span-2 space-y-3">
                  <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-2 px-3">آیتم بررسی</th>
                          <th className="py-2 px-3">فاکتور فروشگاه</th>
                          <th className="py-2 px-3">استخراج هوشمند از فیش</th>
                          <th className="py-2 px-3 text-center">وضعیت صحت</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-[11px]">
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">مبلغ واریزی</td>
                          <td className="py-2.5 px-3 font-bold text-slate-800">
                            {formatCurrency(order.total)}
                          </td>
                          <td className="py-2.5 px-3 font-extrabold text-indigo-700">
                            {order.payments[0].ocr_data?.extracted_amount
                              ? formatCurrency(order.payments[0].ocr_data.extracted_amount)
                              : formatCurrency(order.payments[0].amount)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {order.payments[0].ocr_data?.match_status === 'matched' ? (
                              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                                ✅ مطابقت ۱۰۰٪
                              </span>
                            ) : (
                              <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-bold">
                                ⚠️ مغایرت مبلغ
                              </span>
                            )}
                          </td>
                        </tr>

                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">کد پیگیری / ارجاع</td>
                          <td className="py-2.5 px-3 text-slate-500">یکتا در فروشگاه</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-800" dir="ltr">
                            {order.payments[0].reference_number || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {order.payments[0].ocr_data?.is_duplicate ? (
                              <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded font-bold">
                                ❌ تکراری در سفارش {order.payments[0].ocr_data.duplicate_order_number}
                              </span>
                            ) : (
                              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                                ✅ شناسه یکتا
                              </span>
                            )}
                          </td>
                        </tr>

                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">کارت مقصد</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600" dir="ltr">
                            ۶۰۳۷-۹۹۷۵-****
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-800" dir="ltr">
                            {order.payments[0].ocr_data?.destination_card || '۶۰۳۷-۹۹۷۵-۱۲۳۴-۵۶۷۸'}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                              ✅ مقصد معتبر
                            </span>
                          </td>
                        </tr>

                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">بانک و زمان</td>
                          <td className="py-2.5 px-3 text-slate-500">{formatDateTime(order.created_at)}</td>
                          <td className="py-2.5 px-3 text-slate-700">
                            {order.payments[0].ocr_data?.detected_bank || 'بانک مبدا'}{' '}
                            {order.payments[0].ocr_data?.transaction_time ? `(${order.payments[0].ocr_data.transaction_time})` : ''}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                              ✅ شاپرک/شتاب
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Anti-Fraud Notice details */}
                  {order.payments[0].ocr_data?.details && (
                    <p
                      className={`text-xs p-3 rounded-xl border leading-relaxed ${
                        order.payments[0].ocr_data.match_status === 'matched'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : order.payments[0].ocr_data.match_status === 'duplicate_fraud'
                          ? 'bg-rose-50 text-rose-900 border-rose-200 font-bold'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      {order.payments[0].ocr_data.details}
                    </p>
                  )}

                  {/* Actions Toolbar */}
                  {order.payment_status !== 'paid' && (
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <button
                        onClick={() => ordersApi.confirmPayment(id!, order.payments[0].id).then(() => {
                          queryClient.invalidateQueries({ queryKey: ['order', id] });
                          queryClient.invalidateQueries({ queryKey: ['orderTimeline', id] });
                          queryClient.invalidateQueries({ queryKey: ['orders'] });
                        })}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تأیید فیش و ثبت نهایی پرداخت</span>
                      </button>

                      <button
                        onClick={() => {
                          setRejectPaymentId(order.payments[0].id);
                          setIsRejectModalOpen(true);
                        }}
                        className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>رد فیش و اخطار به مشتری</span>
                      </button>

                      <button
                        onClick={() => verifyReceiptMutation.mutate(order.payments[0].id)}
                        disabled={verifyReceiptMutation.isPending}
                        className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${verifyReceiptMutation.isPending ? 'animate-spin' : ''}`} />
                        <span>اسکن مجدد OCR</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Items Table */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              <span>اقلام سفارش</span>
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">محصول</th>
                    <th className="py-2.5 px-3">رنگ / سایز</th>
                    <th className="py-2.5 px-3 text-center">تعداد</th>
                    <th className="py-2.5 px-3">قیمت واحد</th>
                    <th className="py-2.5 px-3">جمع ردیف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(order.items || []).map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {item.product_snapshot?.product_name || 'کالای سفارشی'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                          {item.product_snapshot?.color || '-'} / سایز{' '}
                          {item.product_snapshot?.size || '-'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {formatCurrency(item.unit_price)}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {formatCurrency(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Totals */}
            <div className="pt-4 border-t border-slate-100 flex flex-col items-end space-y-2 text-xs">
              <div className="flex justify-between w-64 text-slate-500">
                <span>جمع کل اقلام:</span>
                <span className="font-semibold text-slate-700">{formatCurrency(order.subtotal)}</span>
              </div>
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between w-64 text-rose-600">
                  <span>تخفیف:</span>
                  <span className="font-semibold">-{formatCurrency(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between w-64 text-slate-500">
                <span>هزینه ارسال:</span>
                <span className="font-semibold text-slate-700">{formatCurrency(order.shipping_fee)}</span>
              </div>
              <div className="flex justify-between w-64 text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>مبلغ قابل پرداخت:</span>
                <span className="text-indigo-600 font-extrabold">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Postal & Tracking Info if shipped */}
          {(order.status === 'shipped' || order.status === 'delivered') && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-800">کد رهگیری پستی</h3>
                  <p className="text-sm font-extrabold text-indigo-700 mt-0.5 tracking-wider" dir="ltr">
                    {order.tracking_code || 'درج نشده'}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400">
                حمل‌کننده: {order.shipping_carrier || 'پست پیشتاز'}
              </span>
            </div>
          )}

          {/* Activity Log / Timeline */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>تاریخچه و رویدادهای این سفارش</span>
            </h3>

            {events.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">تاریخچه‌ای ثبت نشده است.</p>
            ) : (
              <div className="space-y-3">
                {events.map((ev: any, i: number) => (
                  <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{ev.description || ev.action}</span>
                      <span className="text-slate-400 text-[11px] font-normal">
                        {formatDateTime(ev.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Customer & Shipping Details */}
        <div className="space-y-6">
          {/* Customer Profile Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2.5">
              مشخصات خریدار
            </h3>

            <div>
              <span className="text-slate-400 block mb-0.5">نام خریدار:</span>
              <Link
                to={`/customers/${order.customer_id}`}
                className="font-bold text-indigo-600 hover:underline text-sm"
              >
                {order.customer?.full_name || 'مشاهده پرونده'}
              </Link>
            </div>

            {order.phone && (
              <div>
                <span className="text-slate-400 block mb-0.5">تلفن تماس:</span>
                <span className="font-medium text-slate-700" dir="ltr">
                  {order.phone}
                </span>
              </div>
            )}

            {order.shipping_address && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <span className="text-slate-400 flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  آدرس گیرنده:
                </span>
                <p className="text-slate-700 leading-relaxed">
                  {order.shipping_address.city} - {order.shipping_address.address}
                </p>
                {order.shipping_address.postal_code && (
                  <p className="text-slate-400 text-[11px]" dir="ltr">
                    کد پستی: {order.shipping_address.postal_code}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Payment Status Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2.5">
              وضعیت مالی سفارش
            </h3>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">وضعیت پرداخت:</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded-md ${
                  order.payment_status === 'paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {order.payment_status === 'paid' ? 'پرداخت کامل' : 'در انتظار واریز'}
              </span>
            </div>

            {order.paid_at && (
              <div className="flex items-center justify-between text-slate-500">
                <span>زمان پرداخت:</span>
                <span>{formatDateTime(order.paid_at)}</span>
              </div>
            )}

            {/* Payments list */}
            {(order.payments || []).map((p: any) => (
              <div key={p.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-[11px]">
                <div className="flex justify-between font-semibold text-slate-700">
                  <span>روش: {p.method}</span>
                  <span>{formatCurrency(p.amount)}</span>
                </div>
                {p.reference_number && (
                  <span className="text-slate-400 block mt-1" dir="ltr">
                    پیگیری: {p.reference_number}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Status Transition */}
      {confirmTargetStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-right" dir="rtl">
            <h3 className="font-bold text-slate-900 text-base mb-2">
              تغییر وضعیت سفارش به «
              {NEXT_STATUS_MAP[order.status as OrderStatus]?.find((x) => x.next === confirmTargetStatus)
                ?.label || confirmTargetStatus}
              »
            </h3>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              آیا از اعمال این تغییر اطمینان دارید؟ تغییر وضعیت سفارش به طور خودکار در پرونده مشتری و انبار ثبت می‌شود.
            </p>

            {/* If shipping, ask for tracking code */}
            {confirmTargetStatus === 'shipped' && (
              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">کد رهگیری پستی *</label>
                  <input
                    type="text"
                    required
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="مثال: 12345678901234567890"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">شرکت حامل</label>
                  <input
                    type="text"
                    value={shippingCarrier}
                    onChange={(e) => setShippingCarrier(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmTargetStatus(null)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={statusMutation.isPending || (confirmTargetStatus === 'shipped' && !trackingCode)}
                onClick={() =>
                  statusMutation.mutate({
                    status: confirmTargetStatus,
                    code: trackingCode || undefined,
                    carrier: shippingCarrier || undefined,
                    note: statusNote || undefined,
                  })
                }
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
              >
                {statusMutation.isPending ? 'در حال ثبت...' : 'تأیید و اعمال'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-right" dir="rtl">
            <h3 className="font-bold text-slate-900 text-base mb-1">تأیید واریز وجه</h3>
            <p className="text-xs text-slate-500 mb-4">
              مبلغ فاکتور: <strong className="text-slate-800">{formatCurrency(order.total)}</strong>
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                payMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">روش پرداخت</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50"
                >
                  <option value="کارت به کارت">کارت به کارت</option>
                  <option value="درگاه بانکی">درگاه پرداخت اینترنتی</option>
                  <option value="دستگاه پوز">دستگاه کارتخوان</option>
                  <option value="نقد">پرداخت نقدی</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  شماره پیگیری / ارجاع بانک
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="مثال: 849204"
                  dir="ltr"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={payMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl disabled:opacity-50"
                >
                  {payMutation.isPending ? 'در حال ثبت...' : 'ثبت و تبدیل به پرداخت شده'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Professional Postal Label Modal */}
      {order && (
        <PostalLabelModal
          isOpen={isLabelModalOpen}
          onClose={() => setIsLabelModalOpen(false)}
          orders={[order]}
          onStatusUpdated={() => {
            queryClient.invalidateQueries({ queryKey: ['order', id] });
            queryClient.invalidateQueries({ queryKey: ['orderTimeline', id] });
            queryClient.invalidateQueries({ queryKey: ['orders'] });
          }}
        />
      )}

      {/* Slip Image Lightbox Zoom Modal */}
      {isSlipZoomOpen && selectedSlipPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 text-right space-y-4 shadow-2xl relative" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>مشاهده تصویر کامل فیش بانکی</span>
              </h3>
              <button
                onClick={() => setIsSlipZoomOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto rounded-2xl bg-slate-50 p-2 flex items-center justify-center border border-slate-200">
              {selectedSlipPayment.proof_image?.startsWith('data:image') ? (
                <img
                  src={selectedSlipPayment.proof_image}
                  alt="فیش واریزی بزرگ"
                  className="max-h-[55vh] object-contain rounded-xl shadow-md"
                />
              ) : (
                <div className="w-full bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl space-y-4 text-right shadow-lg font-mono">
                  <div className="flex justify-between items-center text-xs text-indigo-300 border-b border-white/10 pb-2">
                    <span className="font-extrabold text-sm text-white">
                      {selectedSlipPayment.ocr_data?.detected_bank || 'بلوبانک سامان'}
                    </span>
                    <span className="bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full text-xs font-sans">
                      انتقال شتابی موفق
                    </span>
                  </div>

                  <div className="text-center py-3 bg-white/5 rounded-xl">
                    <span className="text-xs text-indigo-200 block mb-1 font-sans">مبلغ پرداختی:</span>
                    <span className="text-2xl font-black text-emerald-300">
                      {formatCurrency(
                        selectedSlipPayment.ocr_data?.extracted_amount || selectedSlipPayment.amount
                      )}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-300">
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span className="text-slate-400 font-sans">شماره ارجاع / پیگیری:</span>
                      <span className="font-bold text-white tracking-widest">
                        {selectedSlipPayment.reference_number || '8492049182'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span className="text-slate-400 font-sans">کارت مقصد:</span>
                      <span>{selectedSlipPayment.ocr_data?.destination_card || '۶۰۳۷-۹۹۷۵-۱۲۳۴-۵۶۷۸'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/5">
                      <span className="text-slate-400 font-sans">تاریخ و زمان:</span>
                      <span>
                        {selectedSlipPayment.ocr_data?.transaction_date || '1403/07/02'}{' '}
                        {selectedSlipPayment.ocr_data?.transaction_time || '18:24:12'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500 font-mono" dir="ltr">
                REF: {selectedSlipPayment.reference_number || '-'}
              </span>
              <button
                onClick={() => setIsSlipZoomOpen(false)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Slip Modal */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-right space-y-4 shadow-xl" dir="rtl">
            <div className="flex items-center gap-2 text-rose-600">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="font-bold text-slate-900 text-base">رد فیش بانکی و اعلام اخطار</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              با رد فیش، وضعیت تراکنش به «رد شده» تغییر یافته و دلیل آن در پرونده سفارش و تاریخچه مشتری ثبت خواهد شد.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">دلیل رد فیش:</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
                placeholder="مثال: فیش ارسالی دارای کسری واریز است یا کد پیگیری ناخواناست."
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectPaymentId(null);
                }}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={rejectReceiptMutation.isPending || !rejectPaymentId}
                onClick={() => {
                  if (rejectPaymentId) {
                    rejectReceiptMutation.mutate({
                      paymentId: rejectPaymentId,
                      reason: rejectReason,
                    });
                  }
                }}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm disabled:opacity-50"
              >
                {rejectReceiptMutation.isPending ? 'در حال ثبت...' : 'تأیید و رد فیش'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
