import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { billingApi, PlanFeature } from '../../api/billing';
import { PageHeader } from '../../components/shared/PageHeader';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  CreditCard,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Sparkles,
  Clock,
  FileText,
  AlertCircle,
  Calendar,
  Crown,
  Building2,
  RefreshCw,
  X,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export const BillingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Checkout modal state
  const [selectedPlan, setSelectedPlan] = useState<PlanFeature | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [paymentGateway, setPaymentGateway] = useState<'zarinpal'>('zarinpal');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Invoice modal preview state
  const [activeInvoice, setActiveInvoice] = useState<any | null>(null);

  // Queries
  const { data: statusData, isLoading: isStatusLoading } = useQuery({
    queryKey: ['billing-status'],
    queryFn: async () => (await billingApi.getStatus()).data,
  });

  const { data: plansData, isLoading: isPlansLoading } = useQuery({
    queryKey: ['billing-plans'],
    queryFn: async () => (await billingApi.getPlans()).data,
  });

  const { data: invoicesData, isLoading: isInvoicesLoading } = useQuery({
    queryKey: ['billing-invoices'],
    queryFn: async () => (await billingApi.getInvoices()).data,
  });

  // Upgrade / Renew Mutation
  const upgradeMutation = useMutation({
    mutationFn: async ({ planId, cycle, gateway }: { planId: string; cycle: string; gateway: string }) => {
      return (await billingApi.upgrade({ plan: planId, cycle, gateway })).data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['billing-status'] });
      queryClient.invalidateQueries({ queryKey: ['billing-invoices'] });
      setIsModalOpen(false);
      setSuccessMessage(data.message || 'پلن فروشگاه با موفقیت به‌روزرسانی شد.');
      setTimeout(() => setSuccessMessage(null), 5000);
    },
  });

  const handleOpenUpgrade = (plan: PlanFeature) => {
    setSelectedPlan(plan);
    setIsModalOpen(true);
  };

  const handleConfirmPayment = () => {
    if (!selectedPlan) return;
    upgradeMutation.mutate({
      planId: selectedPlan.id,
      cycle: billingCycle,
      gateway: paymentGateway,
    });
  };

  const isLoading = isStatusLoading || isPlansLoading;

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        <PageHeader title="اشتراک و صورت‌حساب" subtitle="در حال دریافت اطلاعات پلن‌ها..." />
        <LoadingSkeleton />
      </div>
    );
  }

  const currentPlanId = statusData?.current_plan || 'free';
  const plans = plansData?.plans || [];
  const invoices = invoicesData?.invoices || [];

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {/* Page Title & Breadcrumb */}
      <PageHeader
        title="مدیریت اشتراک و صورت‌حساب فروشگاه"
        subtitle="مشاهده سهمیه مصرفی ماهانه، تمدید اشتراک یا ارتقا به پلن‌های پیشرفته‌تر اینستاگرام"
      />

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between animate-in fade-in slide-in-from-top-3 duration-300">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
            <p className="text-sm font-semibold">{successMessage}</p>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="p-1 rounded-lg hover:bg-emerald-500/20 text-emerald-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Current Subscription Status Banner */}
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950/70 border border-slate-700/60 shadow-xl relative overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-slate-700/60">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-indigo-400" />
                وضعیت اشتراک فروشگاه
              </span>
              <span
                className={cn(
                  'text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5',
                  statusData?.is_active
                    ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                    : 'bg-rose-500/15 border border-rose-500/30 text-rose-400'
                )}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {statusData?.is_active ? 'فعال و عملیاتی' : 'منقضی شده'}
              </span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-3">
              {statusData?.plan_title}
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
                {statusData?.plan_badge}
              </span>
            </h2>
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>
                اعتبار باقیمانده:{' '}
                <strong className="text-amber-300 font-extrabold text-base">
                  {statusData?.days_remaining ?? 14} روز
                </strong>
              </span>
              {statusData?.expires_at && (
                <span className="text-xs text-slate-400">
                  (تا {new Date(statusData.expires_at).toLocaleDateString('fa-IR')})
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => {
                const proPlan = plans.find((p) => p.id === 'pro') || plans[1];
                if (proPlan) handleOpenUpgrade(proPlan);
              }}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              {currentPlanId === 'free' ? 'ارتقا به پلن حرفه‌ای' : 'تمدید اشتراک'}
            </button>
          </div>
        </div>

        {/* 3 Metric Progress Bars */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5 pt-6">
          {/* Orders Quota */}
          <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/50">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-medium">
              <span>سفارشات این ماه</span>
              <span className="text-slate-200 font-bold">
                {statusData?.orders_used.toLocaleString('fa-IR')} از{' '}
                {statusData?.orders_limit === 999999
                  ? 'نامحدود'
                  : statusData?.orders_limit.toLocaleString('fa-IR')}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, statusData?.orders_percent || 0)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-2 text-left" dir="ltr">
              {statusData?.orders_percent}% used
            </p>
          </div>

          {/* AI Comment/DM Automation */}
          <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/50">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-medium">
              <span>دایرکت‌ها و پاسخ‌های خودکار</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                {statusData?.automations_limit}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full w-full" />
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {statusData?.automations_used.toLocaleString('fa-IR')} بار پردازش خودکار ثبت شده
            </p>
          </div>

          {/* Team Members */}
          <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/50">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-medium">
              <span>کاربران و ادمین‌های فعال</span>
              <span className="text-slate-200 font-bold">
                {statusData?.team_members_count} از {statusData?.team_members_limit} کاربر
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    ((statusData?.team_members_count || 1) / (statusData?.team_members_limit || 1)) *
                      100
                  )}%`,
                }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-2">دسترسـی مدیریتی و اپراتوری فعال</p>
          </div>
        </div>
      </div>

      {/* Plan Billing Cycle Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
        <div>
          <h3 className="text-xl font-black text-slate-100">پلن‌های اشتراک کامرس‌فلو</h3>
          <p className="text-xs text-slate-400 mt-1">
            با پرداخت سالانه از ۳۰٪ تخفیف ویژه بهره‌مند شوید
          </p>
        </div>

        {/* Toggle Switch */}
        <div className="flex items-center p-1 rounded-2xl bg-slate-900 border border-slate-800 p-1">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all',
              billingCycle === 'monthly'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            )}
          >
            پرداخت ماهانه
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5',
              billingCycle === 'yearly'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200'
            )}
          >
            پرداخت سالانه
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
              ۳۰٪ تخفیف
            </span>
          </button>
        </div>
      </div>

      {/* 3 Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const price =
            billingCycle === 'yearly'
              ? plan.price_yearly === 0
                ? 'رایگان'
                : (plan.price_yearly / 12).toLocaleString('fa-IR')
              : plan.price_monthly === 0
              ? 'رایگان'
              : plan.price_monthly.toLocaleString('fa-IR');

          return (
            <div
              key={plan.id}
              className={cn(
                'rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 relative',
                plan.is_popular
                  ? 'bg-gradient-to-b from-slate-800/90 to-slate-900/90 border-2 border-indigo-500 shadow-xl shadow-indigo-500/10 scale-[1.02]'
                  : 'bg-slate-900/70 border border-slate-800/80 hover:border-slate-700'
              )}
            >
              {/* Popular Badge */}
              {plan.is_popular && (
                <div className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-extrabold text-[11px] shadow-md shadow-indigo-500/30 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  محبوب‌ترین و به‌صرفه‌ترین
                </div>
              )}

              {/* Card Header */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-lg font-black text-white">{plan.name}</h4>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-semibold">
                    {plan.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-400 min-h-[34px] leading-relaxed mb-6">
                  {plan.description}
                </p>

                {/* Price Display */}
                <div className="mb-6 p-4 rounded-2xl bg-slate-950/60 border border-slate-800/60">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white tracking-tight">{price}</span>
                    {price !== 'رایگان' && (
                      <span className="text-xs text-slate-400 font-normal">تومان / ماه</span>
                    )}
                  </div>
                  {billingCycle === 'yearly' && plan.price_yearly > 0 && (
                    <p className="text-[11px] text-amber-400 mt-1.5 font-medium">
                      مبلغ کل سالانه: {plan.price_yearly.toLocaleString('fa-IR')} تومان (۳۰٪ سود خرید)
                    </p>
                  )}
                </div>

                {/* Features List */}
                <div className="space-y-3 mb-8">
                  <p className="text-xs font-bold text-slate-300">امکانات اختصاصی این پلن:</p>
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div>
                {isCurrent ? (
                  <button
                    onClick={() => handleOpenUpgrade(plan)}
                    className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
                    تمدید پلن فعلی
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenUpgrade(plan)}
                    className={cn(
                      'w-full py-3 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2',
                      plan.is_popular
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    ارتقا به این پلن
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment & Upgrade Checkout Modal */}
      {isModalOpen && selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 left-5 p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-black text-white">صدور فاکتور و تمدید اشتراک</h4>
                <p className="text-xs text-slate-400">فروشگاه: {statusData?.plan_title}</p>
              </div>
            </div>

            {/* Invoice Breakdown */}
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-5 space-y-3 mb-6">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">پلن انتخابی:</span>
                <span className="font-bold text-slate-200">{selectedPlan.name}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">دوره اشتراک:</span>
                <span className="font-bold text-slate-200">
                  {billingCycle === 'yearly' ? 'یک‌ساله (۱۲ ماه - ۳۰٪ تخفیف)' : 'یک‌ماهه (۳۰ روز)'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">مالیات بر ارزش افزوده:</span>
                <span className="font-bold text-emerald-400">۰ تومان (رایگان)</span>
              </div>
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-sm">
                <span className="font-black text-slate-200">مبلغ قابل پرداخت:</span>
                <span className="font-black text-emerald-400 text-lg">
                  {(billingCycle === 'yearly'
                    ? selectedPlan.price_yearly
                    : selectedPlan.price_monthly
                  ).toLocaleString('fa-IR')}{' '}
                  تومان
                </span>
              </div>
            </div>

            {/* Gateway Selection */}
            <div className="space-y-3 mb-6">
              <p className="text-xs font-bold text-slate-300">انتخاب روش پرداخت:</p>
              <div className="grid grid-cols-1 gap-3">
                <div className="p-3 rounded-2xl border bg-indigo-600/15 border-indigo-500 text-indigo-300 flex flex-col justify-between">
                  <span className="text-xs font-bold block mb-1">درگاه اینترنتی زرین‌پال</span>
                  <span className="text-[10px] text-indigo-300/70">پرداخت امن از طریق شاپرک - کلیه کارت‌های عضو شبکه شتاب</span>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center gap-3">
              <button
                disabled={upgradeMutation.isPending}
                onClick={handleConfirmPayment}
                className="flex-1 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
              >
                {upgradeMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    در حال اتصال به درگاه و صدور فاکتور...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    پرداخت امن و ارتقای آنی
                  </>
                )}
              </button>
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setActiveInvoice(null)}
              className="absolute top-5 left-5 p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-white">رسید پرداخت فاکتور</h4>
                <p className="text-xs text-slate-400">{activeInvoice.invoice_number}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs mb-6">
              <div className="flex justify-between">
                <span className="text-slate-400">پلن:</span>
                <span className="font-bold text-white">{activeInvoice.plan_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">دوره پرداخت:</span>
                <span className="font-bold text-white">{activeInvoice.cycle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">مبلغ پرداختی:</span>
                <span className="font-bold text-emerald-400">
                  {activeInvoice.amount.toLocaleString('fa-IR')} تومان
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">تاریخ پرداخت:</span>
                <span className="text-slate-300">{activeInvoice.created_at}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">کد رهگیری بانکی:</span>
                <span className="font-mono text-slate-300" dir="ltr">
                  {activeInvoice.tracking_code}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">درگاه پرداخت:</span>
                <span className="text-slate-300">{activeInvoice.gateway}</span>
              </div>
            </div>

            <button
              onClick={() => setActiveInvoice(null)}
              className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
            >
              بستن رسید
            </button>
          </div>
        </div>
      )}

      {/* Invoices History Table */}
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800/80 p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-black text-slate-100">سوابق مالی و فاکتورهای رسمی</h3>
          </div>
          <span className="text-xs text-slate-400">
            مجموع {invoices.length.toLocaleString('fa-IR')} تراکنش ثبت شده
          </span>
        </div>

        {invoices.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">
            هنوز تراکنشی برای این فروشگاه ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-3">شماره فاکتور</th>
                  <th className="py-3 px-3">پلن و دوره</th>
                  <th className="py-3 px-3">مبلغ پرداختی</th>
                  <th className="py-3 px-3">کد رهگیری</th>
                  <th className="py-3 px-3">تاریخ پرداخت</th>
                  <th className="py-3 px-3">وضعیت</th>
                  <th className="py-3 px-3 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {invoices.map((inv: any) => (
                  <tr key={inv.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-slate-200">
                      {inv.invoice_number}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-300">
                      {inv.plan_name} ({inv.cycle})
                    </td>
                    <td className="py-3 px-3 font-bold text-emerald-400">
                      {inv.amount === 0 ? 'رایگان' : `${inv.amount.toLocaleString('fa-IR')} تومان`}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-400" dir="ltr">
                      {inv.tracking_code}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{inv.created_at}</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        {inv.status_title || 'موفق'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-left">
                      <button
                        onClick={() => setActiveInvoice(inv)}
                        className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-[11px] transition-colors"
                      >
                        مشاهده رسید
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
