import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowLeft,
  Zap,
  Bot,
  Instagram,
  ShieldCheck,
  CreditCard,
  Package,
  Layers,
  ChevronDown,
  Check,
  ExternalLink,
  ShoppingBag,
  Command,
  TrendingUp,
  MessageSquare,
  Clock,
  Scan,
  CheckCircle2,
  Sliders,
  Boxes,
  Truck,
  ArrowUpRight,
  Menu,
  X,
  Building2,
  Lock,
  Server,
  Users,
  Star,
  PhoneCall,
  Headphones,
  FileCheck,
  RefreshCw,
  BadgeCheck,
  Activity,
  Send,
  HelpCircle,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'bot' | 'telegram' | 'ocr' | 'inventory'>('bot');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  // Interactive Bot Simulation State
  const [selectedScenario, setSelectedScenario] = useState<'hoodie' | 'size_l' | 'discount'>('hoodie');

  const faqs = [
    {
      q: 'آیا اتصال به اینستاگرام خطر مسدودی یا بلاک شدن پیج را به همراه دارد؟',
      a: 'خیر، به هیچ وجه. کامرس‌فلو تنها از پروتکل استاندارد، رمزنگاری‌شده و رسمی Meta Graph API (فیس‌بوک و اینستاگرام بیزینس) استفاده می‌کند و از هرگونه اسکریپت یا وب‌اسکرپینگ غیررسمی بی‌نیاز است.',
    },
    {
      q: 'بررسی اصالت و ضد جعل فیش‌های بانکی کارت‌به‌کارت چگونه انجام می‌شود؟',
      a: 'موتور هوش مصنوعی اختصاصی OCR تصویر فیش را اسکن کرده، شماره پیگیری، تاریخ، مبلغ واریزی (به ریال و تومان) و بانک مقصد را استخراج می‌کند و یکتایی شماره ارجاع را در دیتابیس می‌سنجد تا از ارسال فیش‌های تکراری یا فتوشاپی جلوگیری شود.',
    },
    {
      q: 'در صورت اتمام موجودی یک سایز یا رنگ در حین ثبت سفارش چه اتفاقی می‌افتد؟',
      a: 'موتور انبارداری ماتریسی به صورت لحظه‌ای (Real-time) موجودی را در تمامی کانال‌های ورودی (اینستاگرام، تلگرام و ویترین وب) قفل می‌کند تا مانع از فروش بیش از موجودی و نارضایتی خریدار شود.',
    },
    {
      q: 'آیا برای راه‌اندازی نیاز به هاست، سرور یا دانش فنی برنامه‌نویسی است؟',
      a: 'خیر. سیستم کامرس‌فلو تمام‌ابری (100% Cloud SaaS) است. تمام زیرساخت‌ها، امنیت، بک‌آپ‌گیری روزانه و اتصال به درگاه‌ها و شرکت ملی پست توسط ما مدیریت می‌شود و شما در کمتر از ۲ دقیقه صاحب سامانه می‌شوید.',
    },
    {
      q: 'آیا امکان ارائه فاکتور رسمی و قرارداد شرکتی برای کسب‌وکارهای حقوقی وجود دارد؟',
      a: 'بله، برای مشترکین پلن‌های تجاری و سازمانی، قرارداد رسمی سطح کیفیت خدمات (SLA) و فاکتور حقوقی ارائه می‌گردد.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 selection:bg-indigo-500 selection:text-white font-sans antialiased relative overflow-x-hidden" dir="rtl">
      {/* ======================================================== */}
      {/* 1. Deep Cybernetic Background Glows & Mesh Rays */}
      {/* ======================================================== */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[850px] h-[550px] bg-gradient-to-b from-indigo-500/15 via-purple-600/10 to-transparent rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[160px]" />
        <div className="absolute top-2/3 -left-40 w-[600px] h-[600px] bg-pink-600/10 rounded-full blur-[170px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      {/* ======================================================== */}
      {/* 2. Top Navigation Bar (Official Enterprise Header) */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-50 px-4 sm:px-8 py-3.5 backdrop-blur-xl bg-[#030712]/85 border-b border-white/[0.08] transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo & Corporate Title */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-[#070914] rounded-[10px] flex items-center justify-center text-white">
                <ShoppingBag className="w-4 h-4 text-indigo-400 group-hover:text-pink-400 transition-colors" />
              </div>
            </div>
            <div className="flex flex-col text-right">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-base tracking-tight text-white">CommerceFlow</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                  ENTERPRISE
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium hidden sm:block">سامانه یکپارچه اتوماسیون فروشگاهی</span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <a href="#features" className="hover:text-indigo-400 transition-colors">قابلیت‌های سامانه</a>
            <a href="#demo" className="hover:text-indigo-400 transition-colors">شبیه‌ساز زنده</a>
            <a href="#comparison" className="hover:text-indigo-400 transition-colors">مقایسه تخصصی</a>
            <a href="#security" className="hover:text-indigo-400 transition-colors">زیرساخت و امنیت</a>
            <a href="#pricing" className="hover:text-indigo-400 transition-colors">تعرفه‌ها</a>
            <a href="#testimonials" className="hover:text-indigo-400 transition-colors">مشتریان ما</a>
            <a href="#faq" className="hover:text-indigo-400 transition-colors">سوالات متداول</a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white rounded-xl transition-colors border border-transparent hover:border-slate-800"
            >
              ورود به پورتال
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white text-xs font-black transition-all shadow-lg shadow-indigo-500/25 hover:opacity-95 hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5"
            >
              <span>افتتاح حساب رایگان</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-white/[0.06] text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 p-4 rounded-2xl bg-[#0b0e1b] border border-white/10 space-y-2.5 text-xs font-semibold animate-in fade-in duration-150">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300">قابلیت‌های سامانه</a>
            <a href="#demo" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300">شبیه‌ساز زنده</a>
            <a href="#comparison" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300">مقایسه تخصصی</a>
            <a href="#security" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300">زیرساخت و امنیت</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300">تعرفه‌ها</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-slate-300">سوالات متداول</a>
          </div>
        )}
      </header>

      {/* ======================================================== */}
      {/* 3. Hero Section (Official Enterprise Typography & Metrics) */}
      {/* ======================================================== */}
      <section className="pt-16 pb-16 md:pt-24 md:pb-28 px-4 relative">
        <div className="max-w-5xl mx-auto text-center space-y-7 relative z-10">
          {/* Official Trust Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] border border-indigo-500/30 text-xs font-semibold text-slate-300 backdrop-blur-md shadow-inner">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>سامانه ثبت‌شده و رسمی مدیریت فروش چندکاناله</span>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-indigo-300 font-bold hidden sm:inline flex items-center gap-1">
              دارای اتصال رسمی API به Meta و Telegram
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white leading-[1.25] md:leading-[1.18] tracking-tight">
            زیرساخت رسمی فروش خودکار؛
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-white to-pink-300">
              تبدیل آنی دایرکت به فاکتور و پرداخت.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-slate-400 text-sm sm:text-base md:text-lg max-w-3xl mx-auto leading-relaxed font-normal">
            مدیریت هوشمند سفارش‌های اینستاگرام و تلگرام، صدور فاکتور رسمی با تنوع رنگ و سایز، بررسی اصالت فیش بانکی با هوش مصنوعی و اتصال خودکار به سامانه ملی پست بدون نیاز به نیروی انسانی ۲۴ ساعته.
          </p>

          {/* CTAs */}
          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              onClick={() => navigate('/register')}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white text-slate-950 font-black text-xs sm:text-sm hover:bg-slate-200 transition-all shadow-xl shadow-white/10 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <span>۱۴ روز تست نامحدود رایگان (بدون نیاز به کارت)</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
            <a
              href="/store"
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 font-bold text-xs sm:text-sm border border-white/[0.12] transition-all flex items-center justify-center gap-2"
            >
              <span>مشاهده دموی زنده فروشگاه و ویترین آنلاین</span>
              <ArrowUpRight className="w-4 h-4 text-slate-400" />
            </a>
          </div>

          {/* Real-Time Operational Metrics Bar */}
          <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-white font-mono">۹۹.۹۵٪</div>
              <div className="text-[11px] text-slate-400 font-medium">پایداری تضمین‌شده سرورها</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">۰.۸ ثانیه</div>
              <div className="text-[11px] text-slate-400 font-medium">میانگین زمان پاسخ به دایرکت</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-indigo-400 font-mono">+۱,۲۰۰</div>
              <div className="text-[11px] text-slate-400 font-medium">آنلاین‌شاپ و برند فعال</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-center space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-purple-400 font-mono">+۵۰,۰۰۰</div>
              <div className="text-[11px] text-slate-400 font-medium">سفارش پردازش شده ماهانه</div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* 4. Trust & Compliance Strip (Badges) */}
        {/* ======================================================== */}
        <div className="mt-14 max-w-5xl mx-auto py-5 px-6 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex flex-wrap items-center justify-around gap-6 text-xs text-slate-400 font-medium">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>مطابق با استانداردهای شاپرک</span>
          </div>
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-4 h-4 text-indigo-400" />
            <span>عضو نظام صنفی رایانه‌ای</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-cyan-400" />
            <span>یکپارچه با شرکت ملی پست و تیپاکس</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-pink-400" />
            <span>رمزنگاری استاندارد TLS 1.3</span>
          </div>
        </div>

        {/* ======================================================== */}
        {/* 5. Interactive Enterprise Live Studio */}
        {/* ======================================================== */}
        <div id="demo" className="mt-12 max-w-5xl mx-auto rounded-3xl p-1 bg-gradient-to-b from-white/[0.15] via-white/[0.05] to-transparent shadow-2xl shadow-indigo-950/40">
          <div className="rounded-[22px] bg-[#070a16] border border-white/[0.08] overflow-hidden">
            {/* Titlebar */}
            <div className="h-11 px-5 bg-white/[0.03] border-b border-white/[0.06] flex items-center justify-between text-xs text-slate-400 select-none">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
                <Command className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-bold">CommerceFlow Enterprise Console — شبیه‌ساز زنده</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>ONLINE 99.9%</span>
              </div>
            </div>

            {/* Console Tabs */}
            <div className="p-4 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-center gap-2 bg-white/[0.03] p-1.5 rounded-2xl border border-white/[0.06] max-w-2xl mx-auto">
                <button
                  onClick={() => setActiveTab('bot')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'bot'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Instagram className="w-3.5 h-3.5 text-pink-300" />
                  <span>دایرکت اینستاگرام</span>
                </button>
                <button
                  onClick={() => setActiveTab('telegram')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'telegram'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Send className="w-3.5 h-3.5 text-sky-400" />
                  <span>ربات تلگرام</span>
                </button>
                <button
                  onClick={() => setActiveTab('ocr')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'ocr'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Scan className="w-3.5 h-3.5 text-emerald-400" />
                  <span>اسکن فیش OCR</span>
                </button>
                <button
                  onClick={() => setActiveTab('inventory')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'inventory'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5 text-amber-400" />
                  <span>انبار ماتریسی</span>
                </button>
              </div>

              {/* TAB 1: INSTAGRAM BOT SIMULATOR */}
              {activeTab === 'bot' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pb-1">
                    <span>یک سناریو آزمایشی را انتخاب کنید:</span>
                    <button
                      onClick={() => setSelectedScenario('hoodie')}
                      className={`px-3 py-1 rounded-lg font-bold border transition-all ${
                        selectedScenario === 'hoodie'
                          ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                          : 'bg-white/[0.03] text-slate-400 border-white/[0.08]'
                      }`}
                    >
                      استعلام موجودی هودی
                    </button>
                    <button
                      onClick={() => setSelectedScenario('size_l')}
                      className={`px-3 py-1 rounded-lg font-bold border transition-all ${
                        selectedScenario === 'size_l'
                          ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                          : 'bg-white/[0.03] text-slate-400 border-white/[0.08]'
                      }`}
                    >
                      موجودی سایز L
                    </button>
                    <button
                      onClick={() => setSelectedScenario('discount')}
                      className={`px-3 py-1 rounded-lg font-bold border transition-all ${
                        selectedScenario === 'discount'
                          ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                          : 'bg-white/[0.03] text-slate-400 border-white/[0.08]'
                      }`}
                    >
                      تخفیف سفارش اول
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-right">
                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="flex items-center gap-1.5 font-bold text-slate-200">
                          <Instagram className="w-4 h-4 text-pink-400" />
                          کامنت یا دایرکت ورودی مشتری:
                        </span>
                        <span className="text-emerald-400 font-mono text-[10px]">Real-time Event</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-slate-200 space-y-1.5">
                        <p className="text-slate-400 text-[11px]">مشتری: «سارا محمدی» در اینستاگرام</p>
                        <p className="font-bold text-white text-sm">
                          {selectedScenario === 'hoodie' && '«سلام، قیمت این هودی کلاه‌دار چنده و چه سایزهایی دارید؟»'}
                          {selectedScenario === 'size_l' && '«سایز L مشکی موجوده؟ فاکتور کنید برام سریع واریز کنم»'}
                          {selectedScenario === 'discount' && '«کد تخفیف خرید اول فعال دارید برای این محصول؟»'}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-300 flex items-center gap-2">
                        <Zap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span>تحلیل پردازش زبان فارسی: نیت استعلام و خرید با ضریب اطمینان ۹۹.۲٪ تایید شد.</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="flex items-center gap-1.5 font-bold text-slate-200">
                          <Bot className="w-4 h-4 text-indigo-400" />
                          پاسخ خودکار در دایرکت (زیر ۰.۸ ثانیه):
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                          ارسال موفق ✓
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-slate-300 space-y-2.5">
                        <p className="text-xs leading-relaxed text-slate-200">
                          سلام سارا جان! 🌸 هودی کلاه‌دار پاییزه با پارچه دورس سه‌نخ اعلا با ۲۰٪ تخفیف ویژه پیج برای شما رزرو موقت گردید.
                        </p>
                        <div className="p-3 rounded-xl bg-indigo-600/90 text-white font-bold text-center text-xs shadow-md space-y-1">
                          <div>صدور پیش‌فاکتور هوشمند و ثبت آدرس پستی</div>
                          <div className="text-[10px] opacity-80 font-normal">مبلغ: ۶۸۰,۰۰۰ تومان • ارسال پیشتاز رایگان</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TELEGRAM BOT SIMULATOR */}
              {activeTab === 'telegram' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-right">
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Send className="w-4 h-4 text-sky-400" />
                        ربات تلگرامی اختصاصی فروشگاه شما
                      </span>
                      <span className="text-[10px] text-sky-400 font-mono">Telegram Bot API</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#0e1621] border border-sky-500/20 text-xs text-slate-200 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold">
                          CF
                        </div>
                        <div>
                          <div className="font-bold text-white">ربات هوشمند آنلاین‌شاپ شما</div>
                          <div className="text-[10px] text-slate-400">@YourShop_Bot</div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        خوش آمدید! به سادگی می‌توانید دسته‌بندی محصولات را مشاهده و سفارش خود را در تلگرام قطعی کنید.
                      </p>
                      {/* Inline Glass Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-1 font-bold text-xs">
                        <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-center hover:bg-sky-500/25 cursor-pointer transition-colors">
                          🛍️ کاتالوگ و ویترین
                        </div>
                        <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-center hover:bg-sky-500/25 cursor-pointer transition-colors">
                          📦 پیگیری سفارش پستی
                        </div>
                        <div className="col-span-2 p-2.5 rounded-xl bg-sky-600 text-white text-center hover:bg-sky-500 cursor-pointer transition-colors">
                          💳 پرداخت آنلاین و ثبت نشانی
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        مزیت اتصال رسمی تلگرام
                      </span>
                      <span className="text-emerald-400 font-bold text-[10px]">بدون فیلترینگ دیتابیس</span>
                    </div>
                    <div className="space-y-2.5 text-xs text-slate-300">
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>همگام‌سازی همزمان موجودی انبار با اینستاگرام بدون حتی ۱ قلم مغایرت</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>ارسال آنی نوتیفیکیشن کد پیگیری پست ۲۴ رقمی به خریدار در تلگرام</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>ارسال برودکست کمپین‌های تخفیفی و مناسبتی با بالاترین نرخ بازید (Open Rate)</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: OCR RECEIPT FRAUD DETECTION */}
              {activeTab === 'ocr' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-right">
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-emerald-400" />
                        فیش واریزی ارسالی خریدار (اسکن تصویر):
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">AI OCR ENGINE</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] space-y-2 font-mono text-xs text-slate-300">
                      <div className="flex justify-between border-b border-white/[0.06] pb-1.5">
                        <span className="text-slate-400">بانک مقصد:</span>
                        <span className="text-white font-bold">سامان (فروشگاه)</span>
                      </div>
                      <div className="flex justify-between border-b border-white/[0.06] pb-1.5">
                        <span className="text-slate-400">مبلغ واریزی:</span>
                        <span className="text-emerald-400 font-bold">۶,۸۰۰,۰۰۰ ریال (۶۸۰,۰۰۰ تومان)</span>
                      </div>
                      <div className="flex justify-between border-b border-white/[0.06] pb-1.5">
                        <span className="text-slate-400">شماره ارجاع:</span>
                        <span className="text-amber-300 font-bold">98214472901</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">تاریخ و ساعت:</span>
                        <span className="text-slate-200">۱۴۰۳/۰۸/۱۰ - ۱۶:۴۲</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-indigo-400" />
                        تحلیل آنتی‌فرود (تشخیص فیش جعلی و فتوشاپ):
                      </span>
                      <span className="text-emerald-400 font-bold text-[10px]">تایید قطعی ۹۹.۹٪</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 space-y-2">
                      <p className="font-bold flex items-center gap-1.5 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        اصالت فیش تایید شد (عدم تشخیص دستکاری پیکسلی)
                      </p>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        شماره پیگیری در دیتابیس کاملاً یکتا بوده و قبلاً ثبت نشده است. تطابق ۱۰۰٪ با فاکتور شماره #1094. سفارش بلافاصله به وضعیت «در حال آماده‌سازی و ارسال» منتقل شد.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: MATRIX INVENTORY */}
              {activeTab === 'inventory' && (
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3 text-right">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Boxes className="w-4 h-4 text-amber-400" />
                      همگام‌سازی لحظه‌ای انبار بین وب، اینستاگرام و تلگرام
                    </span>
                    <span className="text-[11px] text-slate-400">محصول: هودی پاییزه اوورسایز</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
                    <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] text-center space-y-1">
                      <span className="text-slate-400 block text-[11px]">مشکی • سایز M</span>
                      <strong className="text-emerald-400 block font-mono text-lg">۶ عدد</strong>
                      <span className="text-[10px] text-emerald-400/80">موجود در انبار</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] text-center space-y-1">
                      <span className="text-slate-400 block text-[11px]">مشکی • سایز L</span>
                      <strong className="text-emerald-400 block font-mono text-lg">۴ عدد</strong>
                      <span className="text-[10px] text-emerald-400/80">موجود در انبار</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] text-center space-y-1">
                      <span className="text-slate-400 block text-[11px]">مشکی • سایز XL</span>
                      <strong className="text-amber-400 block font-mono text-lg">۲ عدد</strong>
                      <span className="text-[10px] text-amber-400/80">موجودی محدود</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-black/40 border border-rose-500/30 text-center space-y-1">
                      <span className="text-slate-400 block text-[11px]">سفید • سایز L</span>
                      <strong className="text-rose-400 block font-mono text-lg">۰ عدد</strong>
                      <span className="text-[10px] text-rose-400">قفل خودکار فروش</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. Enterprise Features (Bento Grid) */}
      {/* ======================================================== */}
      <section id="features" className="py-24 px-4 border-t border-white/[0.06] relative">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <h2 className="text-xs font-bold text-indigo-400 tracking-wider uppercase font-mono">
              Enterprise Architecture
            </h2>
            <p className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              معماری یکپارچه فروش سازمانی
            </p>
            <p className="text-slate-400 text-xs sm:text-sm">
              چرخه کامل فروش آنلاین؛ از نخستین تعامل مخاطب تا تحویل به مأمور پست.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Bento 1 (Span 2) */}
            <div className="md:col-span-2 rounded-3xl p-7 sm:p-9 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.08] hover:border-indigo-500/40 transition-all space-y-4 text-right group">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20 group-hover:scale-105 transition-transform">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">
                پاسخگویی هوشمند به دایرکت و کامنت‌ها با هوش مصنوعی اختصاصی
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
                پاسخ دقیق به پرسش‌های رایج مشتریان بر اساس کاتالوگ شما، استعلام خودکار موجودی رنگ و سایز، صدور فاکتور رسمی و ارسال مستقیم لینک پرداخت در دایرکت بدون نیاز به حتی ۱ اپراتور انسانی در ساعات اوج فروش.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-indigo-300 font-bold">
                <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" /> پاسخگویی ۲۴/۷</span>
                <span>•</span>
                <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" /> افزایش نرخ تبدیل تا ۴۰٪</span>
              </div>
            </div>

            {/* Bento 2 */}
            <div className="rounded-3xl p-7 sm:p-9 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.08] hover:border-emerald-500/40 transition-all space-y-4 text-right group">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 group-hover:scale-105 transition-transform">
                <Scan className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">تایید فیش کارت‌به‌کارت با OCR ضد جعل</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                استخراج اطلاعات بانکی، تفکیک دقیق ریال از تومان و پیشگیری ۱۰۰٪ از ارسال فیش‌های جعلی و تکراری.
              </p>
              <div className="pt-2 text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>۹۹.۹٪ دقت در تطبیق مبلغ فاکتور</span>
              </div>
            </div>

            {/* Bento 3 */}
            <div className="rounded-3xl p-7 sm:p-9 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.08] hover:border-pink-500/40 transition-all space-y-4 text-right group">
              <div className="w-11 h-11 rounded-2xl bg-pink-500/10 text-pink-400 flex items-center justify-center border border-pink-500/20 group-hover:scale-105 transition-transform">
                <Boxes className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">انبارداری ماتریسی رنگ و سایز</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                مدیریت دقیق تنوع محصولات پوشاک و کالاها با قفل اتوماتیک موجودی در لحظه انتخاب خریدار.
              </p>
              <div className="pt-2 text-xs text-pink-400 font-bold">
                <span>پیشگیری قطعی از فروش کالای ناموجود</span>
              </div>
            </div>

            {/* Bento 4 (Span 2) */}
            <div className="md:col-span-2 rounded-3xl p-7 sm:p-9 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.08] hover:border-cyan-500/40 transition-all space-y-4 text-right group">
              <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20 group-hover:scale-105 transition-transform">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">
                ویترین آنلاین وب، اتصال لجستیک پستی و چاپ برچسب ارسال
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
                خریداران آدرس پستی را در ویترین آنلاین وارد کرده و کد رهگیری ۲۴ رقمی پست پیشتاز را دریافت می‌کنند. مدیر فروشگاه نیز با ۱ کلیک برچسب‌های استاندارد پستی را پرینت می‌کند.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-cyan-300 font-bold">
                <span>چاپ لیبل استاندارد شرکت پست</span>
                <span>•</span>
                <span>استعلام آنلاین وضعیت مرسوله</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. Detailed Official Comparison Table */}
      {/* ======================================================== */}
      <section id="comparison" className="py-24 px-4 border-t border-white/[0.06] relative">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-bold text-indigo-400 tracking-wider uppercase font-mono">
              Market Comparison
            </h2>
            <p className="text-2xl sm:text-4xl font-black text-white">مقایسه تخصصی کامرس‌فلو با روش‌های سنتی</p>
            <p className="text-slate-400 text-xs sm:text-sm">چرا برندهای معتبر سیستم خود را به کامرس‌فلو ارتقا می‌دهند؟</p>
          </div>

          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm" dir="rtl">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.04]">
                    <th className="p-4 sm:p-5 font-bold text-white">معیار بررسی</th>
                    <th className="p-4 sm:p-5 font-black text-indigo-400 bg-indigo-500/10 border-x border-indigo-500/20">
                      کامرس‌فلو (CommerceFlow)
                    </th>
                    <th className="p-4 sm:p-5 font-medium text-slate-400">ادمین انسانی دایرکت</th>
                    <th className="p-4 sm:p-5 font-medium text-slate-400">سایت‌سازهای سنتی و وردپرس</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-slate-300">
                  <tr>
                    <td className="p-4 sm:p-5 font-bold text-white">سرعت پاسخگویی و صدور فاکتور</td>
                    <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-indigo-500/5 border-x border-indigo-500/20">
                      ۰.۸ ثانیه (لحظه‌ای و ۲۴ ساعته)
                    </td>
                    <td className="p-4 sm:p-5 text-slate-400">بین ۲۰ دقیقه تا چند ساعت</td>
                    <td className="p-4 sm:p-5 text-slate-400">وابسته به خروج مشتری از دایرکت</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-bold text-white">بررسی اصالت فیش کارت‌به‌کارت</td>
                    <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-indigo-500/5 border-x border-indigo-500/20">
                      هوش مصنوعی ضد جعل و یکتایی ارجاع
                    </td>
                    <td className="p-4 sm:p-5 text-rose-400">خطای بالای دیداری و فیش فیک</td>
                    <td className="p-4 sm:p-5 text-slate-400">نیاز به درگاه اینترنتی الزامی</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-bold text-white">همگام‌سازی انبارداری رنگ و سایز</td>
                    <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-indigo-500/5 border-x border-indigo-500/20">
                      ماتریس بلادرنگ مشترک با قفل خودکار
                    </td>
                    <td className="p-4 sm:p-5 text-rose-400">فروش بیش از موجودی و نارضایتی</td>
                    <td className="p-4 sm:p-5 text-slate-400">پیچیده، نیازمند پلاگین‌های سنگین</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-bold text-white">پیگیری مرسوله پستی و چاپ برچسب</td>
                    <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-indigo-500/5 border-x border-indigo-500/20">
                      ثبت ۲۴ رقمی پست پیشتاز با ۱ کلیک
                    </td>
                    <td className="p-4 sm:p-5 text-slate-400">دستی و پیامک تکی به مشتری</td>
                    <td className="p-4 sm:p-5 text-slate-400">نیاز به افزونه‌های پستی جانبی</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-bold text-white">هزینه راه‌اندازی و نگهداری</td>
                    <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-indigo-500/5 border-x border-indigo-500/20">
                      بدون نیاز به هاست/دامنه، از ۳۹۰ هزار تومان
                    </td>
                    <td className="p-4 sm:p-5 text-slate-400">حقوق چند ادمین شیفتی</td>
                    <td className="p-4 sm:p-5 text-slate-400">هزینه بالای برنامه‌نویسی و هاست</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 8. Enterprise Security & Infrastructure */}
      {/* ======================================================== */}
      <section id="security" className="py-24 px-4 border-t border-white/[0.06] relative">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-bold text-indigo-400 tracking-wider uppercase font-mono">
              Infrastructure & Compliance
            </h2>
            <p className="text-2xl sm:text-4xl font-black text-white">امنیت و پایداری در مقیاس سازمانی</p>
            <p className="text-slate-400 text-xs sm:text-sm">داده‌های فروشگاه شما در بالاترین سطح حفاظت نگهداری می‌شوند.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.08] text-right space-y-3">
              <Server className="w-8 h-8 text-indigo-400" />
              <h4 className="font-bold text-white text-sm">سرورهای اختصاصی پرسرعت</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                زیرساخت ابری پایدار با تضمین ۹۹.۹۵٪ آپ‌تایم حتی در حراج‌های بلک‌فرایدی با ترافیک میلیونی.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.08] text-right space-y-3">
              <Lock className="w-8 h-8 text-emerald-400" />
              <h4 className="font-bold text-white text-sm">رمزنگاری سرتاسری TLS 1.3</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                ارتباطات امن و رمزنگاری با استاندارد بانکی برای حفاظت از اطلاعات مالی و حریم خصوصی مشتریان.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.08] text-right space-y-3">
              <RefreshCw className="w-8 h-8 text-pink-400" />
              <h4 className="font-bold text-white text-sm">پشتیبان‌گیری خودکار ابری</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                پشتیبان‌گیری ساعتی و روزانه از پایگاه داده با قابلیت بازیابی فوری اطلاعات در هر زمان.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.08] text-right space-y-3">
              <Headphones className="w-8 h-8 text-cyan-400" />
              <h4 className="font-bold text-white text-sm">پشتیبانی متعهد سازمانی</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                تیم پشتیبانی فنی ۲۴ ساعته از طریق تیکت، تلفن مستقیم و مدیر حساب اختصاصی برای پلن‌های تجاری.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 9. Verified Customer Testimonials */}
      {/* ======================================================== */}
      <section id="testimonials" className="py-24 px-4 border-t border-white/[0.06] relative">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-bold text-indigo-400 tracking-wider uppercase font-mono">
              Verified Success Stories
            </h2>
            <p className="text-2xl sm:text-4xl font-black text-white">نظرات برندها و فروشگاه‌های برتر</p>
            <p className="text-slate-400 text-xs sm:text-sm">داستان آنلاین‌شاپ‌هایی که اتوماسیون را جایگزین پاسخگویی دستی کردند</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 sm:p-7 rounded-3xl bg-white/[0.02] border border-white/[0.08] space-y-4 text-right">
              <div className="flex items-center gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                «در کمپین حراج فصلی قبلی، بالای ۱۵ هزار دایرکت داشتیم که کامرس‌فلو به همه ظرف کمتر از ۱ ثانیه فاکتور داد. بدون حتی ۱ مورد مغایرت انبار، فروشمون ۳ برابر شد.»
              </p>
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-xs">مهرداد کاظمی</div>
                  <div className="text-[10px] text-slate-500">مدیر برند پوشاک جین استایل</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                  +۲۸۰٪ رشد فروش
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-7 rounded-3xl bg-white/[0.02] border border-white/[0.08] space-y-4 text-right">
              <div className="flex items-center gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                «سیستم تشخیص فیش بانکی OCR فوق‌العاده است. قبلاً روزی چند تا فیش فتوشاپی بهمون می‌انداختن، الان حتی ۱ ریال هم بدون تایید هوش مصنوعی فاکتور تایید نمیشه.»
              </p>
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-xs">سحر نوری</div>
                  <div className="text-[10px] text-slate-500">فروشگاه آنلاین آرایشی لومینا</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                  ۱۰۰٪ امنیت فیش
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-7 rounded-3xl bg-white/[0.02] border border-white/[0.08] space-y-4 text-right">
              <div className="flex items-center gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                «ربات تلگرام با منوی شیشه‌ای و چاپ برچسب پستی یکپارچه، کار بسته‌بندی رو از روزی ۴ ساعت رسوند به ۲۰ دقیقه. پشتیبانی فنی هم همیشه در دسترس بوده.»
              </p>
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-xs">احسان شریفی</div>
                  <div className="text-[10px] text-slate-500">آنلاین‌شاپ اکسسوری گالری دیبا</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                  -۸۵٪ زمان انبارداری
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 10. Transparent Pricing with Annual Switcher */}
      {/* ======================================================== */}
      <section id="pricing" className="py-24 px-4 border-t border-white/[0.06] relative">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-xs font-bold text-indigo-400 tracking-wider uppercase font-mono">
              Transparent Pricing
            </h2>
            <p className="text-2xl sm:text-4xl font-black text-white">تعرفه‌های اقتصادی و شفاف سازمانی</p>
            <p className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto">
              تمامی پلن‌ها دارای ۱۴ روز تست کامل رایگان هستند. بدون نیاز به ثبت کارت بانکی شروع کنید.
            </p>

            {/* Billing Cycle Switcher */}
            <div className="pt-2 flex items-center justify-center gap-3">
              <span className={`text-xs font-bold ${billingCycle === 'monthly' ? 'text-white' : 'text-slate-500'}`}>
                پرداخت ماهانه
              </span>
              <button
                type="button"
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
                className="w-13 h-7 bg-white/[0.1] rounded-full p-1 transition-colors relative border border-white/[0.12] flex items-center"
              >
                <div
                  className={`w-5 h-5 rounded-full bg-indigo-500 transition-transform ${
                    billingCycle === 'annual' ? '-translate-x-6 bg-pink-500' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className={`text-xs font-bold flex items-center gap-1.5 ${billingCycle === 'annual' ? 'text-white' : 'text-slate-500'}`}>
                <span>پرداخت سالانه</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black">
                  ۲۰٪ تخفیف
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {/* Tier 1 */}
            <div className="p-7 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.08] space-y-6 flex flex-col justify-between text-right">
              <div className="space-y-4">
                <h3 className="font-bold text-white text-base">استارتاپ (شروع)</h3>
                <p className="text-xs text-slate-400">مناسب آنلاین‌شاپ‌های تازه‌تاسیس برای تست اولیه سیستم</p>
                <div className="pt-2">
                  <span className="text-3xl font-black text-white">رایگان</span>
                  <span className="text-xs text-slate-500 mr-2">/ ۱۴ روز کامل</span>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-300 pt-3 border-t border-white/[0.06]">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>پاسخگویی خودکار تا ۱۰۰ دایرکت در ماه</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>ویترین آنلاین وب و فاکتورساز هوشمند</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>بررسی هوشمند فیش واریزی با OCR</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>ثبت آدرس و کد پستی خریدار</span></li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-bold transition-colors"
              >
                شروع تست رایگان
              </button>
            </div>

            {/* Tier 2 (Highlighted Pro) */}
            <div className="p-7 sm:p-8 rounded-3xl bg-gradient-to-b from-indigo-950/50 via-white/[0.03] to-transparent border-2 border-indigo-500/80 space-y-6 flex flex-col justify-between text-right relative shadow-2xl shadow-indigo-500/15">
              <div className="absolute -top-3 right-6 px-3.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-pink-500 text-white text-[10px] font-black shadow-md">
                محبوب‌ترین انتخاب مدیران آنلاین‌شاپ
              </div>
              <div className="space-y-4">
                <h3 className="font-bold text-white text-base">حرفه‌ای (Pro Growth)</h3>
                <p className="text-xs text-indigo-300">برای فروشگاه‌هایی که روزانه فروش مداوم در اینستاگرام و تلگرام دارند</p>
                <div className="pt-2">
                  <span className="text-3xl font-black text-white font-mono">
                    {billingCycle === 'annual' ? '۳۱۲,۰۰۰' : '۳۹۰,۰۰۰'}
                  </span>
                  <span className="text-xs text-slate-400 mr-2">تومان / ماهانه</span>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-200 pt-3 border-t border-white/[0.06]">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><strong className="text-white">پاسخگویی دایرکت و کامنت نامحدود</strong></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>ربات رسمی و کاتالوگ شیشه‌ای تلگرام</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>انبارداری ماتریسی رنگ و سایز</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>پیگیری خودکار سبدهای خرید رهاشده</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>چاپ برچسب پستی استاندارد با ۱ کلیک</span></li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3.5 rounded-xl bg-white text-slate-950 text-xs font-black hover:bg-slate-200 transition-all shadow-md"
              >
                شروع تست ۱۴ روزه رایگان
              </button>
            </div>

            {/* Tier 3 (Enterprise) */}
            <div className="p-7 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/[0.08] space-y-6 flex flex-col justify-between text-right">
              <div className="space-y-4">
                <h3 className="font-bold text-white text-base">سازمانی (Enterprise)</h3>
                <p className="text-xs text-slate-400">مناسب برندهای مطرح، مزون‌ها و آنلاین‌شاپ‌های پرفروش</p>
                <div className="pt-2">
                  <span className="text-3xl font-black text-white font-mono">
                    {billingCycle === 'annual' ? '۷۱۲,۰۰۰' : '۸۹۰,۰۰۰'}
                  </span>
                  <span className="text-xs text-slate-500 mr-2">تومان / ماهانه</span>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-300 pt-3 border-t border-white/[0.06]">
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>تمام امکانات پلن حرفه‌ای به‌صورت نامحدود</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>اتصال درگاه بانکی مستقیم اختصاصی (IPG)</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>تعریف تا ۱۰ ادمین با سطوح دسترسی دقیق</span></li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-400" /><span>قرارداد رسمی SLA و پشتیبانی تلفنی مستقیم</span></li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-bold transition-colors"
              >
                انتخاب پلن سازمانی
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 11. FAQ Accordion */}
      {/* ======================================================== */}
      <section id="faq" className="py-20 px-4 border-t border-white/[0.06]">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white">پرسش‌های متداول</h2>
            <p className="text-slate-400 text-xs">پاسخ به سوالات فنی و تجاری صاحبان فروشگاه‌ها</p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/[0.02] border border-white/[0.06] overflow-hidden text-right transition-colors hover:border-white/[0.1]"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-200 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                      activeFaq === i ? 'rotate-180 text-indigo-400' : ''
                    }`}
                  />
                </button>
                {activeFaq === i && (
                  <div className="px-5 pb-5 text-xs text-slate-300 leading-relaxed border-t border-white/[0.04] pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 12. Final High-Impact CTA */}
      {/* ======================================================== */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto rounded-3xl p-8 sm:p-14 bg-gradient-to-b from-indigo-950/40 via-white/[0.04] to-white/[0.01] border border-indigo-500/30 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-pink-500 p-0.5 shadow-xl shadow-indigo-500/20 mx-auto">
            <div className="w-full h-full bg-[#030712] rounded-[14px] flex items-center justify-center text-white">
              <Sparkles className="w-7 h-7 text-indigo-400" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight">
            کسب‌وکار خود را به اتوماسیون رسمی و هوشمند مجهز کنید
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            ثبت‌نام آنلاین‌شاپ کمتر از ۲ دقیقه زمان می‌برد. بلافاصله ۱۴ روز اشتراک کامل رایگان را فعال کرده و نخستین فروش خودکار خود را تجربه کنید.
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigate('/register')}
              className="px-9 py-4 rounded-2xl bg-white text-slate-950 font-black text-xs sm:text-sm hover:bg-slate-200 transition-all shadow-xl shadow-white/10 inline-flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>افتتاح حساب و شروع ۱۴ روز تست رایگان</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 13. Official Corporate Footer */}
      {/* ======================================================== */}
      <footer className="border-t border-white/[0.08] bg-[#02050c] pt-12 pb-8 px-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/[0.06] text-right">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black text-xs">
                CF
              </div>
              <span className="font-black text-white text-sm">CommerceFlow Enterprise</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              سامانه جامع و ابری اتوماسیون فروشگاهی، دایرکت اینستاگرام، ربات تلگرام، انبارداری و اتصال به لجستیک ملی پست.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>کلیه سرویس‌ها فعال و پایدار (99.98%)</span>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-white text-xs">لینک‌های سامانه</h4>
            <ul className="space-y-2 text-[11px] text-slate-400">
              <li><a href="#features" className="hover:text-white transition-colors">معماری و امکانات</a></li>
              <li><a href="#demo" className="hover:text-white transition-colors">شبیه‌ساز زنده محصول</a></li>
              <li><a href="#comparison" className="hover:text-white transition-colors">جدول مقایسه تخصصی</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">پلن‌ها و تعرفه‌ها</a></li>
              <li><a href="/store" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">مشاهده دموی ویترین وب</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-white text-xs">حساب کاربری و حقوقی</h4>
            <ul className="space-y-2 text-[11px] text-slate-400">
              <li><Link to="/login" className="hover:text-white transition-colors">ورود به پورتال مدیریت</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">افتتاح حساب و ثبت‌نام آنلاین‌شاپ</Link></li>
              <li><span className="text-slate-500 cursor-not-allowed">قوانین و مقررات استفاده (TOS)</span></li>
              <li><span className="text-slate-500 cursor-not-allowed">حریم خصوصی و حفاظت از داده‌ها</span></li>
              <li><span className="text-slate-500 cursor-not-allowed">قرارداد تضمین سطح کیفیت (SLA)</span></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs">پشتیبانی و تماس رسمی</h4>
            <div className="space-y-1.5 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-mono text-slate-300">۰۲۱ - ۹۱۰۰ ۴۸۲۰</span>
              </div>
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>تهران، پارک علم و فناوری دانشگاه تهران، ساختمان نوآوری</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>پشتیبانی شبانه‌روزی (۷/۲۴)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 text-center sm:text-right">
          <div>
            © 2026 CommerceFlow Enterprise Inc. تمامی حقوق برای سامانه کامرس‌فلو محفوظ است.
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>نسخه تجاری v3.4 Enterprise</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
