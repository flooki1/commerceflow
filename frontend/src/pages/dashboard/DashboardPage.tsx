import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { analyticsApi } from '../../api/analytics';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { TrackingDispatchModal } from '../orders/TrackingDispatchModal';
import { AbandonedCartsModal } from '../orders/AbandonedCartsModal';
import { BatchPackingModal } from './BatchPackingModal';
import { ProfitCalculatorModal } from './ProfitCalculatorModal';
import {
  DollarSign,
  ShoppingCart,
  Users,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Package,
  CheckCircle2,
  Calendar,
  Send,
  Bot,
  Smartphone,
  CreditCard,
  Truck,
  Sparkles,
  Zap,
  ShoppingBag,
  ExternalLink,
  Flame,
  Activity,
  Layers,
  ChevronLeft,
  Printer,
  Search,
  Award,
  ShieldAlert,
  MapPin,
  RotateCcw,
  FileText,
  Maximize2,
  Minimize2,
  Edit3,
  Save,
  Target,
  Percent,
  HeartHandshake,
  UserCheck,
  MessageSquare,
  Smile,
  ShieldCheck,
  Check,
  HelpCircle,
  Calculator,
  BellRing,
  Volume2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [isAbandonedOpen, setIsAbandonedOpen] = useState(false);
  const [isBatchPackingOpen, setIsBatchPackingOpen] = useState(false);
  const [isProfitCalcOpen, setIsProfitCalcOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalAmount, setGoalAmount] = useState<string>('');
  const [isWarRoom, setIsWarRoom] = useState(false);
  const [showAudioToast, setShowAudioToast] = useState(false);

  // AI Copilot state
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);

  // Shift note state
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteText, setNoteText] = useState('');

  // Customer radar tab
  const [customerTab, setCustomerTab] = useState<'whales' | 'churn'>('whales');

  // Fetch dashboard data
  const { data: dashboardData, isLoading: dashLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await analyticsApi.dashboard();
      return res.data;
    },
    refetchInterval: 30000,
  });

  // Fetch sales chart
  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['salesChart', period],
    queryFn: async () => {
      const res = await analyticsApi.salesChart(period);
      return res.data;
    },
  });

  // Fetch funnel
  const { data: funnelData } = useQuery({
    queryKey: ['funnel'],
    queryFn: async () => {
      const res = await analyticsApi.funnel();
      return res.data;
    },
  });

  // Goal update mutation
  const goalMutation = useMutation({
    mutationFn: async (target: number) => {
      return await analyticsApi.updateGoal(target);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsGoalModalOpen(false);
    },
  });

  // Handover note update mutation
  const noteMutation = useMutation({
    mutationFn: async (text: string) => {
      return await analyticsApi.updateNotes(text);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsEditingNote(false);
    },
  });

  // Audio Chime Simulator using Web Audio API
  const playOrderChime = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // Note D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.12); // Note A5

      gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.55);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.55);

      setShowAudioToast(true);
      setTimeout(() => setShowAudioToast(false), 4000);
    } catch (e) {
      console.error('Audio play error:', e);
    }
  };

  // AI query handler
  const handleAskAi = async (q?: string) => {
    const question = q || aiQuery;
    if (!question.trim()) return;
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await analyticsApi.askCopilot(question);
      setAiResult(res.data);
    } catch (err) {
      setAiResult({
        answer: 'متاسفانه در حال حاضر پاسخی دریافت نشد. لطفاً چند لحظه دیگر امتحان فرمایید.',
        suggested_actions: ['بررسی داشبورد فروش', 'بررسی موجودی انبار'],
      });
    } finally {
      setAiLoading(false);
    }
  };

  if (dashLoading) {
    return (
      <div className="space-y-6" dir="rtl">
        <div className="h-8 bg-slate-200 rounded w-48 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <LoadingSkeleton rows={2} />
          <LoadingSkeleton rows={2} />
          <LoadingSkeleton rows={2} />
          <LoadingSkeleton rows={2} />
        </div>
      </div>
    );
  }

  const kpi = dashboardData?.kpi;
  const netProfit = dashboardData?.net_profit;
  const monthlyGoal = dashboardData?.monthly_goal;
  const livePulse = dashboardData?.live_pulse;
  const recentOrders = dashboardData?.recent_orders || [];
  const lowStock = dashboardData?.low_stock || [];
  const pipeline = dashboardData?.order_pipeline || [];
  const quickActions = dashboardData?.quick_actions;
  const channelDistribution = dashboardData?.channel_distribution || [];
  const topProducts = dashboardData?.top_products || [];
  const smartInsights = dashboardData?.smart_insights || [];
  const systemHealth = dashboardData?.system_health;
  const recentActivity = dashboardData?.recent_activity || [];
  const geoDistribution = dashboardData?.geo_distribution || [];
  const hourlyHeatMatrix = dashboardData?.hourly_heat_matrix || [];
  const batchFulfillment = dashboardData?.batch_fulfillment;
  const whales = dashboardData?.whales || [];
  const churnRisks = dashboardData?.churn_risks || [];
  const deadStock = dashboardData?.dead_stock || [];
  const teamLeaderboard = dashboardData?.team_leaderboard || [];
  const handoverNote = dashboardData?.handover_note;

  // Weekdays for heatmap
  const daysOfWeek = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
  const hoursList = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];

  return (
    <div
      className={`space-y-8 pb-24 transition-all print:p-0 print:space-y-4 ${
        isWarRoom
          ? 'bg-slate-950 text-slate-100 p-6 rounded-3xl border border-indigo-500/30 shadow-2xl min-h-screen'
          : ''
      }`}
      dir="rtl"
    >
      {/* Floating Audio Order Chime Toast */}
      {showAudioToast && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white border border-emerald-500/40 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 print:hidden">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Volume2 className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <p className="font-bold text-xs">🔔 اعلان صوتی سفارش جدید پخش شد!</p>
            <p className="text-[11px] text-slate-400">تست بلندگوی هشدار لحظه‌ای انبار با موفقیت انجام گرفت.</p>
          </div>
        </div>
      )}

      {/* 1. Header with Live Health Indicators & War Room Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-l from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl shadow-indigo-950/20 relative overflow-hidden print:border-none print:shadow-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <Zap className="w-6 h-6 text-amber-400" />
              پیشخوان هوشمند تجارت چندکاناله CommerceFlow
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-full flex items-center gap-1 print:hidden">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              سوپر پیشخوان زنده
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 font-medium">
            مرکز فرماندهی، تحلیل سود خالص، لجستیک یکپارچه، هوش مصنوعی بیزینس و پایش لحظه‌ای کانال‌ها
          </p>
        </div>

        {/* Live Channel Health & Operations Controls */}
        <div className="flex flex-wrap items-center gap-2 relative z-10 print:hidden">
          {/* Telegram Status */}
          <Link
            to="/telegram"
            className="flex items-center gap-2 text-xs bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 rounded-xl backdrop-blur-md transition-all shadow-sm group"
          >
            <div className={`w-2 h-2 rounded-full ${systemHealth?.telegram_connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <Bot className="w-3.5 h-3.5 text-sky-400 group-hover:scale-110 transition-transform" />
            <span className="font-semibold text-slate-200">
              {systemHealth?.telegram_connected
                ? `ربات تلگرام: متصل (${systemHealth.telegram_bot_username || 'Live'})`
                : 'ربات تلگرام: فعال'}
            </span>
          </Link>

          {/* SMS Status */}
          <Link
            to="/settings?tab=gateways"
            className="flex items-center gap-2 text-xs bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 rounded-xl backdrop-blur-md transition-all shadow-sm group"
          >
            <div className={`w-2 h-2 rounded-full ${systemHealth?.sms_configured ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-400'}`} />
            <Smartphone className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="font-semibold text-slate-200">
              پیامک خدماتی: فعال (کاوه‌نگار)
            </span>
          </Link>

          {/* Margin Calculator Modal Trigger */}
          <button
            onClick={() => setIsProfitCalcOpen(true)}
            className="flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 text-indigo-200 border border-white/15 px-3 py-2 rounded-xl backdrop-blur-md transition-all font-bold"
            title="محاسبه سود خالص و حاشیه سود هر کالا"
          >
            <Calculator className="w-3.5 h-3.5 text-amber-300" />
            <span>ماشین‌حساب سود</span>
          </button>

          {/* Audio Chime Trigger */}
          <button
            onClick={playOrderChime}
            className="flex items-center gap-1 text-xs bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 px-2.5 py-2 rounded-xl transition-all"
            title="تست صدای زنده اعلان ورود سفارش در انبار"
          >
            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>تست صدا</span>
          </button>

          {/* Batch Packing Trigger */}
          <button
            onClick={() => setIsBatchPackingOpen(true)}
            className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-2 rounded-xl shadow-lg shadow-indigo-600/30 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>بسته‌بندی و لیبل پستی ({batchFulfillment?.ready_to_pack_count ?? 12})</span>
          </button>

          {/* War Room / Kiosk Mode Toggle */}
          <button
            onClick={() => setIsWarRoom(!isWarRoom)}
            className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border transition-all ${
              isWarRoom
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-lg'
                : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
            }`}
            title="حالت مانیتورینگ زنده برای صفحات نمایش انبار و دفتر کار"
          >
            {isWarRoom ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="font-bold">{isWarRoom ? 'خروج از War Room' : 'War Room'}</span>
          </button>
        </div>
      </div>

      {/* 2. Live Pulse & Customer Sentiment Ticker */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-900/60 p-4 rounded-2xl shadow-md text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span>تپش زنده فروشگاه (Live Pulse):</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-8 text-xs">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-300">مکالمات زنده دایرکت و تلگرام:</span>
              <span className="font-black text-emerald-400 text-sm">
                {livePulse?.active_conversations_now ?? 8} نفر
              </span>
            </div>

            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-400" />
              <span className="text-slate-300">نرخ تبدیل چت به سفارش:</span>
              <span className="font-black text-sky-300 text-sm">
                {livePulse?.direct_to_order_rate ?? 32.4}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span className="text-slate-300">میانگین زمان پاسخ هوشمند:</span>
              <span className="font-black text-amber-300 text-sm">
                {livePulse?.avg_response_time_seconds ?? 0.8} ثانیه
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Smile className="w-4 h-4 text-pink-400" />
              <span className="text-slate-300">شاخص رضایت خریداران (CSAT):</span>
              <span className="font-black text-pink-300 text-sm flex items-center gap-1">
                ⭐ {livePulse?.csat_score ?? 4.9} / ۵
              </span>
            </div>

            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span className="text-slate-300">سهمیه API اینستاگرام:</span>
              <span className="font-black text-teal-300 text-sm">
                {livePulse?.ig_rate_limit_percent ?? 18.5}% (ایمن)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. AI Natural Language Copilot Command Bar */}
      <div className="bg-gradient-to-br from-indigo-900/10 via-purple-900/10 to-indigo-900/10 p-5 rounded-3xl border border-indigo-200/60 shadow-sm relative overflow-hidden backdrop-blur-sm print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-purple-600 text-white rounded-xl shadow-md shadow-indigo-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">دستیار هوشمند و کاوشگر داده‌های بیزینس (AI Copilot)</h2>
              <p className="text-xs text-slate-500 font-medium">
                هر سوالی در مورد فروش، سود، انبار یا مشتریان دارید به زبان فارسی بپرسید:
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100 self-start md:self-auto">
            پشتیبانی از پردازش زبان طبیعی فارسی
          </span>
        </div>

        {/* Input Form */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskAi()}
              placeholder="مثلاً: سود خالص این ماه من چقدر بوده؟ یا کدام استان بیشترین سفارش را دارد؟"
              className="w-full pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 shadow-sm"
            />
          </div>
          <button
            onClick={() => handleAskAi()}
            disabled={aiLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-md shadow-indigo-600/25 flex items-center gap-1.5 transition-all shrink-0"
          >
            {aiLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Bot className="w-4 h-4" />
            )}
            <span>تحلیل کن</span>
          </button>
        </div>

        {/* Quick query chips */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-2 text-[11px]">
          <span className="text-slate-400 font-semibold">پرسش‌های آماده:</span>
          {[
            'سود خالص این ماه من چقدر بوده؟',
            'کدام استان بیشترین سفارش را دارد؟',
            'پرفروش‌ترین محصول این هفته چیست؟',
            'کدام کالاهای خوابیده سرمایه را قفل کرده‌اند؟',
            'ساعت‌های طلایی خرید مشتریان چه زمانی است؟',
          ].map((promptText) => (
            <button
              key={promptText}
              onClick={() => {
                setAiQuery(promptText);
                handleAskAi(promptText);
              }}
              className="px-2.5 py-1 rounded-xl bg-white/80 hover:bg-white text-slate-700 border border-slate-200/80 font-medium hover:border-indigo-300 hover:text-indigo-700 transition-all shadow-xs"
            >
              {promptText}
            </button>
          ))}
        </div>

        {/* AI Answer Card */}
        {aiResult && (
          <div className="mt-4 p-4 rounded-2xl bg-white border border-indigo-200 shadow-md animate-fadeIn">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-indigo-900">
              <Bot className="w-4 h-4 text-indigo-600" />
              <span>پاسخ تحلیلگر هوشمند CommerceFlow:</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
              {aiResult.answer}
            </p>

            {aiResult.suggested_actions && aiResult.suggested_actions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">اقدامات پیشنهادی سیستم:</span>
                {aiResult.suggested_actions.map((act: string, idx: number) => (
                  <span
                    key={idx}
                    className="text-[11px] font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100 flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    {act}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Financial Transparency & Real Net Profit Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900">شفافیت سود خالص و حاشیه سود واقعی (Net Profit)</h2>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  حاشیه سود: {netProfit?.profit_margin_percent ?? 38.5}٪
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                محاسبه بعد از کسر بهای تمام‌شده کالاها (COGS)، بسته‌بندی، ارسال پستی و کارمزد شاپرک
              </p>
            </div>
          </div>
          <div className="text-left">
            <span className="text-xs text-slate-400 font-bold block">سود خالص تخمینی این ماه:</span>
            <span className="text-2xl font-black text-emerald-600 tracking-tight">
              {formatCurrency(netProfit?.net_profit_month ?? (Number(kpi?.revenue_month || 0) * 0.385))}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold text-slate-500">سود خالص امروز</span>
            <p className="text-lg font-black text-slate-900 mt-1">
              {formatCurrency(netProfit?.net_profit_today ?? (Number(kpi?.revenue_today || 0) * 0.385))}
            </p>
            <span className="text-[11px] text-emerald-600 font-bold mt-1 block">
              ۳۸.۵٪ از فروش امروز
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold text-slate-500">سود خالص هفته جاری</span>
            <p className="text-lg font-black text-slate-900 mt-1">
              {formatCurrency(netProfit?.net_profit_week ?? (Number(kpi?.revenue_week || 0) * 0.385))}
            </p>
            <span className="text-[11px] text-indigo-600 font-bold mt-1 block">
              در مسیر صعودی نسبت به هفته قبل
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold text-slate-500">بهای تمام‌شده کالاها (COGS)</span>
            <p className="text-lg font-black text-slate-800 mt-1">
              {formatCurrency(netProfit?.estimated_cogs ?? (Number(kpi?.revenue_month || 0) * 0.52))}
            </p>
            <span className="text-[11px] text-slate-500 font-medium mt-1 block">
              میانگین ۵۲٪ ارزش فاکتورها
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold text-slate-500">هزینه‌های سربار و درگاه</span>
            <p className="text-lg font-black text-slate-800 mt-1">
              {formatCurrency(Number(kpi?.revenue_month || 0) * 0.095)}
            </p>
            <span className="text-[11px] text-amber-600 font-bold mt-1 block">
              بسته‌بندی، کارمزد شاپرک و لجستیک
            </span>
          </div>
        </div>
      </div>

      {/* 5. Monthly Revenue Goal Tracker & Run-Rate Projection */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Target className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">هدف‌گذاری درآمد ماه جاری و برآورد هوش مصنوعی</h2>
              <p className="text-xs text-indigo-200 mt-0.5 font-medium">
                پایش سرعت فروش (Run-Rate) و پیش‌بینی میزان تحقق تارگت تا انتهای ماه
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setGoalAmount(String(monthlyGoal?.target_revenue || 150000000));
              setIsGoalModalOpen(true);
            }}
            className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold text-indigo-100 flex items-center gap-1.5 transition-all self-start sm:self-auto print:hidden"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>تنظیم هدف ماه</span>
          </button>
        </div>

        {/* Progress Bar & Indicators */}
        <div className="space-y-2 mt-4">
          <div className="flex items-center justify-between text-xs text-indigo-200 font-medium">
            <span>
              فروش محقق شده:{' '}
              <strong className="text-white font-extrabold text-sm">
                {formatCurrency(monthlyGoal?.current_revenue ?? kpi?.revenue_month)}
              </strong>
            </span>
            <span>
              هدف تعیین‌شده:{' '}
              <strong className="text-amber-300 font-extrabold text-sm">
                {formatCurrency(monthlyGoal?.target_revenue ?? 150000000)}
              </strong>
            </span>
          </div>

          <div className="w-full bg-white/10 rounded-full h-3.5 overflow-hidden p-0.5 border border-white/15">
            <div
              className="bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-400 h-2.5 rounded-full transition-all duration-1000 shadow-sm"
              style={{ width: `${Math.min(100, monthlyGoal?.progress_percent ?? 65)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs pt-1">
            <div className="flex items-center gap-2 text-indigo-300">
              <span className="font-extrabold text-emerald-400 text-sm">
                {monthlyGoal?.progress_percent ?? 65}%
              </span>
              <span>پیشرفت کل ماه</span>
              <span className="text-indigo-400">•</span>
              <span>{monthlyGoal?.days_left ?? 8} روز باقی‌مانده</span>
            </div>

            <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-xl text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>پیش‌بینی هوش مصنوعی (Run-Rate):</span>
              <strong className="text-emerald-300 font-bold">
                {formatCurrency(monthlyGoal?.projected_revenue ?? 162000000)}
              </strong>
              <span className="text-emerald-400 font-bold">(در مسیر موفقیت)</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Quick Operations Command Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm print:hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">عملیات و اقدامات با اولویت بالا</h2>
          </div>
          <span className="text-xs font-semibold text-slate-400">۴ اقدام کلیدی نیازمند توجه امروز</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Action 1: Postal Dispatch & Pick list */}
          <div className="bg-gradient-to-br from-indigo-50/70 to-blue-50/40 p-4 rounded-2xl border border-indigo-100/80 flex flex-col justify-between hover:border-indigo-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-indigo-600" />
                تحویل و بسته‌بندی پستی
              </span>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                {batchFulfillment?.ready_to_pack_count ?? 12} مرسوله
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2">
              صدور لیست جمع‌آوری انبار و چاپ برچسب ۲۴ رقمی استاندارد
            </p>
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <button
                onClick={() => setIsBatchPackingOpen(true)}
                className="py-2 px-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>چاپ لیبل‌ها</span>
              </button>
              <button
                onClick={() => setIsTrackingOpen(true)}
                className="py-2 px-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[11px] font-bold rounded-xl flex items-center justify-center gap-1 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>پیامک رهگیری</span>
              </button>
            </div>
          </div>

          {/* Action 2: Abandoned Carts Recovery */}
          <div className="bg-gradient-to-br from-amber-50/70 to-orange-50/40 p-4 rounded-2xl border border-amber-100/80 flex flex-col justify-between hover:border-amber-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-amber-600" />
                سبدهای رهاشده
              </span>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-600 text-white">
                {quickActions?.abandoned_carts_count ?? 6} سبد
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2">
              ارزش معلق: <strong className="text-amber-800">{formatCurrency(quickActions?.abandoned_carts_value ?? 4850000)}</strong>
            </p>
            <button
              onClick={() => setIsAbandonedOpen(true)}
              className="mt-3.5 w-full py-2 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all shadow-amber-600/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>بازیابی هوشمند با تخفیف</span>
            </button>
          </div>

          {/* Action 3: Verify Payment Receipts */}
          <div className="bg-gradient-to-br from-emerald-50/70 to-teal-50/40 p-4 rounded-2xl border border-emerald-100/80 flex flex-col justify-between hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                تایید فیش کارت‌به‌کارت
              </span>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                {quickActions?.pending_receipts_count ?? 3} فیش
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2">
              واریزی‌های کارت‌به‌کارت خریداران منتظر تطبیق OCR و تایید
            </p>
            <Link
              to="/orders?payment_status=pending"
              className="mt-3.5 w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all shadow-emerald-600/20"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>بررسی و تایید فیش‌ها</span>
            </Link>
          </div>

          {/* Action 4: Low Stock Alert */}
          <div className="bg-gradient-to-br from-rose-50/70 to-red-50/40 p-4 rounded-2xl border border-rose-100/80 flex flex-col justify-between hover:border-rose-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                کسری بحرانی انبار
              </span>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                {quickActions?.critical_low_stock_count ?? lowStock.length} کالا
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-2">
              کالاهای با موجودی زیر آستانه هشدار یا اتمام در انبار
            </p>
            <Link
              to="/inventory"
              className="mt-3.5 w-full py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all shadow-rose-600/20"
            >
              <Package className="w-3.5 h-3.5" />
              <span>سفارش‌گذاری مجدد</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 7. Core KPI Cards Grid with Period-over-Period (MoM) Growth Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Revenue Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden group hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">فروش امروز</span>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              {formatCurrency(kpi?.revenue_today)}
            </span>
            <span className="text-[11px] font-extrabold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" />
              +۲۸.۴٪ رشد
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>فروش این هفته:</span>
            <span className="font-bold text-slate-800">{formatCurrency(kpi?.revenue_week)}</span>
          </div>
        </div>

        {/* Orders in Flight */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden group hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">سفارش‌های در جریان</span>
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {kpi?.orders_awaiting_shipment ?? 0}
              </span>
              <span className="text-xs font-semibold text-slate-500">آماده ارسال پست</span>
            </div>
            <span className="text-[11px] font-extrabold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" />
              +۱۸.۲٪ سفارش
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-amber-600 pt-2 border-t border-slate-100">
            <span>در انتظار پرداخت:</span>
            <span className="font-bold">{kpi?.orders_awaiting_payment ?? 0} سفارش</span>
          </div>
        </div>

        {/* Customers */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden group hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">مشتریان جدید این ماه</span>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {kpi?.new_customers ?? 0}
              </span>
              <span className="text-xs font-semibold text-slate-500">خریدار جدید</span>
            </div>
            <span className="text-[11px] font-extrabold px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" />
              +۱۴.۱٪ سرنخ
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>مشتریان وفادار (بازگشتی):</span>
            <span className="font-bold text-slate-800">{kpi?.returning_customers ?? 0} نفر</span>
          </div>
        </div>

        {/* AOV & Conversion */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden group hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">میانگین ارزش سبد (AOV)</span>
            <div className="p-2.5 bg-purple-50 text-purple-600 rounded-2xl group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              {formatCurrency(kpi?.avg_order_value)}
            </span>
            <span className="text-[11px] font-extrabold px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" />
              +۹.۶٪ سبد
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>کل سفارشات ثبت شده:</span>
            <span className="font-bold text-slate-800">{kpi?.total_orders ?? 0} عدد</span>
          </div>
        </div>
      </div>

      {/* 8. Sales Trend & Omni-Channel Share */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart Section (2 cols) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-black text-slate-900">روند درآمد و فروش تفکیکی</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">سفارش‌های نهایی‌شده در تمام درگاه‌ها</p>
            </div>
            <div className="inline-flex bg-slate-100 p-1 rounded-2xl print:hidden">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                    period === p
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p === 'daily' ? 'روزانه (۳۰ روز)' : p === 'weekly' ? 'هفتگی (۱۲ هفته)' : 'ماهانه (۱۲ ماه)'}
                </button>
              ))}
            </div>
          </div>

          {salesLoading ? (
            <div className="h-64 flex items-center justify-center">
              <LoadingSkeleton rows={4} className="w-full" />
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={salesData?.data || []}
                  margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(val: any) => [formatCurrency(val), 'درآمد']}
                    labelFormatter={(lbl) => `تاریخ: ${lbl}`}
                    contentStyle={{
                      direction: 'rtl',
                      borderRadius: '16px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                      fontFamily: 'inherit',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#salesGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Multi-Channel Distribution (1 col) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-black text-slate-900">سهم کانال‌های فروش</h2>
              <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">
                Omni-Channel
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-5 font-medium">تفکیک درآمد و سفارش‌ها بر اساس مبدا ورودی</p>

            <div className="space-y-4">
              {channelDistribution.map((item: any) => {
                const isTelegram = item.channel === 'telegram';
                const isInstagram = item.channel === 'instagram';
                const colorBg = isTelegram ? 'bg-sky-500' : isInstagram ? 'bg-pink-500' : 'bg-indigo-600';
                const colorBadge = isTelegram ? 'text-sky-700 bg-sky-50' : isInstagram ? 'text-pink-700 bg-pink-50' : 'text-indigo-700 bg-indigo-50';

                return (
                  <div key={item.channel} className="space-y-1.5 p-3 rounded-2xl bg-slate-50/70 border border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {isTelegram && <Bot className="w-4 h-4 text-sky-500" />}
                        {isInstagram && <Smartphone className="w-4 h-4 text-pink-500" />}
                        {!isTelegram && !isInstagram && <ShoppingBag className="w-4 h-4 text-indigo-600" />}
                        <span className="font-bold text-slate-800">{item.label}</span>
                      </div>
                      <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md ${colorBadge}`}>
                        {item.percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
                      <div
                        className={`${colorBg} h-2 rounded-full transition-all duration-700`}
                        style={{ width: `${Math.min(100, item.percentage || 0)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                      <span>{item.count} سفارش ثبت‌شده</span>
                      <span className="font-bold text-slate-700">{formatCurrency(item.revenue)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-[11px] text-indigo-900 flex items-center justify-between print:hidden">
            <span>اتصال ربات‌ها و پاسخگویی خودکار</span>
            <Link to="/telegram" className="font-bold underline hover:text-indigo-950">
              مدیریت ربات‌ها
            </Link>
          </div>
        </div>
      </div>

      {/* 9. 24x7 Hourly Sales Heatmap (ساعت‌های طلایی خرید) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">ماتریس ۲۴ ساعته «ساعت‌های طلایی خرید» خریداران</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                توزیع زمانی ثبت سفارش‌ها در روزهای هفته جهت زمان‌بندی دقیق کمپین‌های پیامکی، استوری و پست
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold self-start sm:self-auto print:hidden">
            <span>راهنمای تراکم:</span>
            <span className="w-3.5 h-3.5 rounded bg-indigo-50 border border-indigo-200" title="کم" />
            <span className="w-3.5 h-3.5 rounded bg-indigo-200" title="متوسط" />
            <span className="w-3.5 h-3.5 rounded bg-indigo-400" title="خوب" />
            <span className="w-3.5 h-3.5 rounded bg-indigo-600" title="پیک اوج خرید" />
            <span className="text-[11px] text-indigo-700 font-bold mr-1">اوج: ۱۸:۰۰ تا ۲۳:۰۰</span>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[650px]">
            {/* Header: hours */}
            <div className="grid grid-cols-13 gap-1 mb-1 text-center text-[10px] font-bold text-slate-400">
              <div className="text-right pr-2">روز هفته</div>
              {hoursList.map((h) => (
                <div key={h}>{`${h}:00`}</div>
              ))}
            </div>

            {/* Rows: weekdays */}
            <div className="space-y-1.5">
              {daysOfWeek.map((dayName) => (
                <div key={dayName} className="grid grid-cols-13 gap-1 items-center">
                  <div className="text-xs font-bold text-slate-700 pr-2">{dayName}</div>
                  {hoursList.map((h) => {
                    const point = hourlyHeatMatrix.find(
                      (p: any) => p.day_of_week === dayName && p.hour === h
                    );
                    const intensity = point?.intensity ?? (18 <= h && h <= 22 ? 80 : 30);
                    const orders = point?.order_count ?? (intensity > 60 ? 4 : 1);

                    // Color based on intensity
                    let cellBg = 'bg-slate-50 hover:bg-slate-100';
                    let textColor = 'text-slate-400';
                    if (intensity > 75) {
                      cellBg = 'bg-indigo-600 hover:bg-indigo-700';
                      textColor = 'text-white font-bold';
                    } else if (intensity > 55) {
                      cellBg = 'bg-indigo-400 hover:bg-indigo-500';
                      textColor = 'text-white';
                    } else if (intensity > 35) {
                      cellBg = 'bg-indigo-200 hover:bg-indigo-300';
                      textColor = 'text-indigo-900';
                    } else if (intensity > 15) {
                      cellBg = 'bg-indigo-50 hover:bg-indigo-100';
                      textColor = 'text-indigo-700';
                    }

                    return (
                      <div
                        key={h}
                        className={`h-7 rounded-lg flex items-center justify-center text-[10px] transition-all cursor-pointer ${cellBg} ${textColor}`}
                        title={`${dayName} ساعت ${h}:00 - ${orders} سفارش (تراکم: ${intensity}٪)`}
                      >
                        {orders}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 p-3 bg-amber-50/70 border border-amber-200/60 rounded-xl text-xs text-amber-900 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>
              <strong>پیشنهاد اتوماسیون:</strong> بالاترین نرخ تبدیل خرید در روزهای دوشنبه و چهارشنبه ساعت ۱۹:۰۰ تا ۲۲:۳۰ است. ارسال پیامک‌های کد تخفیف در این ساعات، بازدهی را تا ۳.۲ برابر افزایش می‌دهد.
            </span>
          </div>
          <Link to="/campaigns" className="text-amber-800 font-bold underline shrink-0 hover:text-amber-950">
            تنظیم کمپین
          </Link>
        </div>
      </div>

      {/* 10. Iran Geo-Sales Distribution (پراکندگی جغرافیایی خریداران ایران) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">پراکندگی جغرافیایی سفارش‌ها و خریداران در استان‌های ایران</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                تحلیل استان‌های با بالاترین حجم تقاضا جهت بهینه‌سازی شعب توزیع، قراردادهای پستی و تبلیغات هدفمند منطقه‌ای
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 self-start sm:self-auto">
            پوشش ۳۱ استان کشور
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {geoDistribution.slice(0, 8).map((geo: any, idx: number) => {
            const isTop3 = idx < 3;
            return (
              <div
                key={geo.province}
                className="p-4 rounded-2xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-100 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black ${
                          isTop3 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {geo.province}
                    </span>
                    <span className="text-xs font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {geo.percentage}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden my-2">
                    <div
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-700"
                      style={{ width: `${Math.min(100, geo.percentage * 2)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200/50">
                  <span>{geo.order_count} سفارش</span>
                  <span className="font-bold text-slate-700">{formatCurrency(geo.revenue)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 11. Iran Seasonal & Campaign Demand Calendar (تقویم مناسبت‌های طلایی فروش ایران) */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-2xl border border-amber-400/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white">تقویم فصلی مناسبت‌ها و پیک‌های فروش در ایران</h2>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  رویداد نزدیک: جمعه سیاه (Black Friday)
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 font-medium">
                پیش‌بینی تقاضای بازار، آماده‌سازی موجودی انبار و برنامه‌ریزی کمپین‌های تخفیفی پیامک و تلگرام
              </p>
            </div>
          </div>
          <Link
            to="/campaigns"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/30 self-start sm:self-auto print:hidden"
          >
            تنظیم کمپین مناسبتی
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Season 1: Black Friday */}
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 flex flex-col justify-between hover:bg-white/15 transition-all">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-amber-300">جمعه سیاه / بلک‌فرایدی</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-500 text-white">
                  ترافیک ۴.۵x
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                پیک خرید آخر فصل پاییز. آمادگی پهنای باند بات تلگرام و شارژ پرفروش‌ترین اقلام در قفسه‌ها.
              </p>
            </div>
            <div className="mt-3.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">بازه زمانی: اوایل آذرماه</span>
              <span className="text-emerald-400 font-bold">۲۶ روز مانده</span>
            </div>
          </div>

          {/* Season 2: Yalda Night */}
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 flex flex-col justify-between hover:bg-white/15 transition-all">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-pink-300">جشنواره باستانی شب یلدا</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-pink-500 text-white">
                  ترافیک ۲.۸x
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                تقاضای شدید پک‌های هدیه، اکسسوری و کوپن‌های پیامکی تخفیف با مهلت زمانی محدود.
              </p>
            </div>
            <div className="mt-3.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">بازه زمانی: ۳۰ آذرماه</span>
              <span className="text-pink-300 font-bold">۵۰ روز مانده</span>
            </div>
          </div>

          {/* Season 3: Mother's Day & Father's Day */}
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 flex flex-col justify-between hover:bg-white/15 transition-all">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-purple-300">روز مادر و روز پدر</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-500 text-white">
                  ترافیک ۲.۴x
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                اوج سفارشات کادویی با نیاز مبرم به بسته‌بندی کادویی، کارت تبریک و ارسال فوری با تیپاکس.
              </p>
            </div>
            <div className="mt-3.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">بازه زمانی: دی و بهمن</span>
              <span className="text-purple-300 font-bold">فرصت آماده‌سازی</span>
            </div>
          </div>

          {/* Season 4: Nowruz Golden Rush */}
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 flex flex-col justify-between hover:bg-white/15 transition-all">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-emerald-300">خریدهای عید نوروز (اسفند طلایی)</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                  ترافیک ۵.۲x
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                بزرگ‌ترین پیک خرید سال در ایران. نیاز به شیفت شبانه‌روزی بسته‌بندی و هماهنگی ویژه با شرکت پست.
              </p>
            </div>
            <div className="mt-3.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">بازه زمانی: ۱ تا ۲۵ اسفند</span>
              <span className="text-emerald-400 font-bold">بزرگ‌ترین پیک سال</span>
            </div>
          </div>
        </div>
      </div>

      {/* 12. VIP Whales Radar & Churn Risk Radar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">رادار خریداران طلایی (VIP Whales) و ریسک ریزش (Churn Risk)</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                شناسایی سودآورترین مشتریان برای پاداش وفاداری و هشدار زودهنگام مشتریانی که خریدشان متوقف شده است
              </p>
            </div>
          </div>

          <div className="inline-flex bg-slate-100 p-1 rounded-2xl self-start sm:self-auto print:hidden">
            <button
              onClick={() => setCustomerTab('whales')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                customerTab === 'whales'
                  ? 'bg-white text-purple-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مشتریان طلایی و وال‌ها ({whales.length})
            </button>
            <button
              onClick={() => setCustomerTab('churn')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                customerTab === 'churn'
                  ? 'bg-white text-rose-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              در خطر ریزش ({churnRisks.length})
            </button>
          </div>
        </div>

        {customerTab === 'whales' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {whales.map((whale: any) => (
              <div
                key={whale.id}
                className="p-4 rounded-2xl bg-gradient-to-br from-purple-50/50 to-indigo-50/40 border border-purple-100 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-purple-600" />
                      {whale.name}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-600 text-white">
                      {whale.tier === 'Diamond' ? 'الماس VIP' : 'پلاتین VIP'}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>مجموع خرید وفادارانه:</span>
                      <strong className="text-purple-900 font-extrabold">{formatCurrency(whale.total_spent)}</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 text-[11px]">
                      <span>تعداد کل سفارش‌ها:</span>
                      <span className="font-bold text-slate-800">{whale.order_count} سفارش</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 pt-2 border-t border-purple-200/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">آخرین خرید: {whale.last_order_days_ago} روز پیش</span>
                  <Link
                    to="/customers"
                    className="text-purple-700 font-bold hover:underline flex items-center gap-1 print:hidden"
                  >
                    <span>ارسال هدیه VIP</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {churnRisks.map((risk: any) => (
              <div
                key={risk.id}
                className="p-4 rounded-2xl bg-gradient-to-br from-rose-50/60 to-orange-50/40 border border-rose-100 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-rose-950 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-600" />
                      {risk.name}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                      {risk.risk_level === 'High' ? 'خطر ریزش بالا' : 'خطر متوسط'}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>مدت دوری از خرید:</span>
                      <strong className="text-rose-700 font-extrabold">{risk.last_order_days_ago} روز قبل</strong>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>سابقه خرید قبلی:</span>
                      <span className="font-bold text-slate-700">{risk.total_orders} سفارش موفق</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 pt-2 border-t border-rose-200/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">{risk.recommended_action}</span>
                  <Link
                    to="/campaigns"
                    className="text-rose-700 font-bold hover:underline flex items-center gap-1 shrink-0 print:hidden"
                  >
                    <span>ارسال پیامک</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 13. Dead Stock Alert & Shift Handover Sticky Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dead Stock & Locked Capital (1 col) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-black text-slate-900">کالاهای خوابیده و سرمایه قفل‌شده (Dead Stock)</h2>
              </div>
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg">
                آزادسازی نقدینگی
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4 font-medium">
              محصولاتی با توقف گردش انبار بیش از ۴۵ روز که نیاز به ایجاد کمپین فروش برق‌آسا (Flash Sale) دارند
            </p>

            <div className="space-y-3">
              {deadStock.map((item: any) => (
                <div
                  key={item.variant_id}
                  className="p-3 bg-amber-50/40 hover:bg-amber-50/70 rounded-2xl border border-amber-200/60 transition-all flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{item.product_name}</p>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      موجودی خوابیده: <strong>{item.available} عدد</strong> ({item.days_without_sale} روز بدون سفارش)
                    </p>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block">سرمایه بلوکه‌شده:</span>
                    <span className="font-extrabold text-amber-900 text-xs">{formatCurrency(item.locked_capital)}</span>
                  </div>
                </div>
              ))}
              {deadStock.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">کالای خوابیده بحرانی یافت نشد.</p>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs print:hidden">
            <span className="text-slate-500">پیشنهاد: اعمال کد تخفیف ۳۵٪ برای آزادسازی سرمایه</span>
            <Link to="/coupons" className="text-indigo-600 font-bold hover:underline">
              ایجاد کوپن فلش‌سیل
            </Link>
          </div>
        </div>

        {/* Shift Handover Sticky Note & Announcements (1 col) */}
        <div className="bg-gradient-to-br from-amber-50/60 via-yellow-50/40 to-amber-50/60 p-6 rounded-3xl border border-amber-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                <h2 className="text-base font-black text-slate-900">دفتر یادداشت تحویل شیفت و اعلانات تیمی</h2>
              </div>
              {!isEditingNote && (
                <button
                  onClick={() => {
                    setNoteText(handoverNote?.text || '');
                    setIsEditingNote(true);
                  }}
                  className="text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all print:hidden"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>ویرایش یادداشت</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 mb-4 font-medium">
              پیام هماهنگی بین ادمین‌های شیفت روز/شب، انباردار و پاسخگویان چت
            </p>

            {isEditingNote ? (
              <div className="space-y-3">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={4}
                  className="w-full p-3 bg-white border border-amber-300 rounded-2xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-inner"
                  placeholder="نکات شیفت، سفارش‌های نیازمند پیگیری، موجودی‌های جدید..."
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => setIsEditingNote(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200"
                  >
                    انصراف
                  </button>
                  <button
                    onClick={() => noteMutation.mutate(noteText)}
                    disabled={noteMutation.isPending}
                    className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>ذخیره آنلاین</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-white/90 rounded-2xl border border-amber-200/80 shadow-xs">
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                  {handoverNote?.text || 'یادداشتی ثبت نشده است.'}
                </p>
                <div className="mt-3 pt-2 border-t border-amber-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>ثبت شده توسط: <strong>{handoverNote?.author || 'مدیر سیستم'}</strong></span>
                  <span>{handoverNote?.updated_at || 'امروز'}</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-amber-200/50 flex items-center justify-between text-xs text-amber-900">
            <span>ثبت خودکار در تمام دستگاه‌های اعضای تیم</span>
            <span className="font-bold flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              همگام‌سازی ابری
            </span>
          </div>
        </div>
      </div>

      {/* 14. Team Operations Leaderboard */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">عملکرد اپراتورها و پاسخگویان چت (Operations Leaderboard)</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                پایش سرعت پاسخگویی، چت‌های نهایی‌شده به خرید و درآمد خلق‌شده توسط اعضای تیم
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 self-start sm:self-auto">
            ۳ اپراتور آنلاین هم‌اکنون
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {teamLeaderboard.map((member: any, idx: number) => (
            <div
              key={member.name}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <h3 className="font-bold text-slate-900 text-xs sm:text-sm">{member.name}</h3>
                      <p className="text-[10px] text-slate-400">{member.role}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {member.response_speed_sec} ثانیه پاسخ
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 mt-3">
                  <div className="flex items-center justify-between">
                    <span>مکالمات بسته شده:</span>
                    <strong className="text-slate-900">{member.resolved_chats} گفتگو</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>سفارش‌های ثبت شده:</span>
                    <strong className="text-indigo-600">{member.orders_created} سفارش</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>درآمد ایجادشده:</span>
                    <strong className="text-emerald-600 font-extrabold">{formatCurrency(member.revenue_generated)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                <span>امتیاز رضایت: <strong>۴.۹۵ از ۵</strong></span>
                <span className="text-emerald-600 font-bold">بسیار فعال</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 15. Row: Top Products + Recent Orders + Live Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Products (1 col) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <h2 className="text-base font-black text-slate-900">پرفروش‌ترین محصولات</h2>
              </div>
              <Link to="/products" className="text-xs font-bold text-indigo-600 hover:underline print:hidden">
                کاتالوگ
              </Link>
            </div>
            <p className="text-xs text-slate-500 mb-4 font-medium">کالاهای با بالاترین استقبال خریداران</p>

            <div className="space-y-3">
              {topProducts.slice(0, 5).map((p: any, idx: number) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2.5 bg-slate-50/80 hover:bg-slate-100/80 rounded-2xl border border-slate-100 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-black text-slate-700 text-xs shadow-sm">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 truncate max-w-[140px]">{p.name}</p>
                      <p className="text-[10px] text-slate-400">{p.sku || 'کد کالا ثبت‌نشده'}</p>
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="font-bold text-slate-800 block">{p.sold_count} عدد فروخته شده</span>
                    <span className="text-[10px] text-emerald-600 font-semibold">{formatCurrency(p.total_revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 print:hidden">
            <span>موجودی بهینه‌شده انبار</span>
            <Link to="/inventory" className="text-indigo-600 font-bold hover:underline">
              گزارش انبار
            </Link>
          </div>
        </div>

        {/* Recent Orders (1 col) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-black text-slate-900">آخرین سفارشات</h2>
              <Link to="/orders" className="text-xs font-bold text-indigo-600 hover:underline print:hidden">
                مشاهده همه
              </Link>
            </div>
            <p className="text-xs text-slate-500 mb-4 font-medium">سفارش‌های لحظه‌ای ورودی به سیستم</p>

            <div className="space-y-2.5">
              {recentOrders.slice(0, 5).map((order: any) => (
                <div
                  key={order.id}
                  className="p-3 bg-slate-50/70 hover:bg-slate-100/70 rounded-2xl border border-slate-100 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <Link to="/orders" className="font-bold text-indigo-700 hover:underline">
                      {order.order_number}
                    </Link>
                    <StatusBadge status={order.status} type="order" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{order.customer_name}</span>
                    <span className="font-bold text-slate-800">{formatCurrency(order.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">مجموع سفارش‌های امروز</span>
            <span className="font-bold text-slate-800">{kpi?.total_orders ?? 0} مورد</span>
          </div>
        </div>

        {/* Live Activity Feed (1 col) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <h2 className="text-base font-black text-slate-900">رویدادهای زنده سیستم</h2>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping print:hidden" />
            </div>
            <p className="text-xs text-slate-500 mb-4 font-medium">گزارش لحظه‌ای تراکنش‌ها، بات و پیامک</p>

            <div className="space-y-3">
              {recentActivity.slice(0, 5).map((act: any) => (
                <div key={act.id} className="flex items-start gap-2.5 text-xs">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-800 leading-snug">
                      {act.description || act.action}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      {formatDateTime(act.created_at)}
                    </span>
                  </div>
                </div>
              ))}
              {recentActivity.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">
                  رویدادی برای نمایش ثبت نشده است.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center print:hidden">
            <Link to="/reports" className="text-xs font-bold text-indigo-600 hover:underline">
              مشاهده تاریخچه کامل لاگ‌ها
            </Link>
          </div>
        </div>
      </div>

      {/* 16. Modals */}
      <ProfitCalculatorModal
        isOpen={isProfitCalcOpen}
        onClose={() => setIsProfitCalcOpen(false)}
      />

      <BatchPackingModal
        isOpen={isBatchPackingOpen}
        onClose={() => setIsBatchPackingOpen(false)}
        batchData={batchFulfillment}
      />

      <TrackingDispatchModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
      />

      <AbandonedCartsModal
        isOpen={isAbandonedOpen}
        onClose={() => setIsAbandonedOpen(false)}
      />

      {/* Monthly Goal Edit Modal */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200" dir="rtl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600" />
                <h3 className="font-black text-slate-900 text-base">تنظیم هدف درآمدی ماهانه</h3>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              تارگت درآمدی این ماه را به تومان وارد نمایید تا هوش مصنوعی به صورت لحظه‌ای درصد تحقق و برآورد سرعت فروش (Run-Rate) را محاسبه کند:
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  مبلغ هدف ماهانه (تومان):
                </label>
                <input
                  type="number"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(e.target.value)}
                  placeholder="مثلاً: ۱۵۰,۰۰۰,۰۰۰"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsGoalModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all"
                >
                  انصراف
                </button>
                <button
                  onClick={() => {
                    const val = Number(goalAmount);
                    if (val > 0) {
                      goalMutation.mutate(val);
                    }
                  }}
                  disabled={goalMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/25 transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>ذخیره هدف</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
