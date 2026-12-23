import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../components/shared/PageHeader';
import { reportsApi } from '../../api/settings';
import { downloadBlob, formatCurrency } from '../../lib/utils';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  FileSpreadsheet,
  Download,
  Users,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Table,
  Check,
  Sparkles,
  TrendingUp,
  Percent,
  DollarSign,
  Award,
  ShieldAlert,
  Calendar,
  Layers,
  Printer,
  ChevronLeft,
  ArrowUpRight,
  Receipt,
  Package,
  Megaphone,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export const ReportsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'exports' | 'pnl' | 'rfm' | 'roi'>('exports');
  const [pnlPeriod, setPnlPeriod] = useState<'weekly' | 'monthly' | 'quarterly' | 'yearly'>('monthly');

  // Download states
  const [downloadingType, setDownloadingType] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Fetch Financial P&L Summary
  const { data: pnlData, isLoading: pnlLoading } = useQuery({
    queryKey: ['financialSummary', pnlPeriod],
    queryFn: async () => {
      const res = await reportsApi.getFinancialSummary(pnlPeriod);
      return res.data;
    },
  });

  // Fetch RFM Analysis
  const { data: rfmData, isLoading: rfmLoading } = useQuery({
    queryKey: ['rfmAnalysis'],
    queryFn: async () => {
      const res = await reportsApi.getRfmAnalysis();
      return res.data;
    },
  });

  // Fetch Channel ROI
  const { data: roiData, isLoading: roiLoading } = useQuery({
    queryKey: ['channelRoi'],
    queryFn: async () => {
      const res = await reportsApi.getChannelRoi();
      return res.data;
    },
  });

  const handleDownload = async (type: 'customers' | 'orders' | 'tax' | 'inventory') => {
    try {
      setDownloadingType(type);
      setDownloadError(null);
      let res;
      let filename = '';
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');

      if (type === 'customers') {
        res = await reportsApi.exportCustomers();
        filename = `customers_export_${dateStr}.csv`;
      } else if (type === 'orders') {
        res = await reportsApi.exportOrders();
        filename = `orders_export_${dateStr}.csv`;
      } else if (type === 'tax') {
        res = await reportsApi.exportTax();
        filename = `tax_declaration_${dateStr}.csv`;
      } else if (type === 'inventory') {
        res = await reportsApi.exportInventory();
        filename = `inventory_valuation_${dateStr}.csv`;
      }

      if (res?.data) {
        downloadBlob(res.data, filename);
        setDownloadSuccess(type);
        setTimeout(() => setDownloadSuccess(null), 4000);
      }
    } catch (err: any) {
      console.error('Download error:', err);
      setDownloadError('خطا در دریافت فایل خروجی. لطفاً اتصال اینترنت خود را بررسی نمایید.');
    } finally {
      setDownloadingType(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-20 print:p-0 print:space-y-4" dir="rtl">
      {/* Header with Print & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-indigo-600" />
            مرکز گزارشات و هوش تجاری (Business Intelligence)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
            صورت‌های مالی سود و زیان (P&L)، بخش‌بندی RFM مشتریان، نرخ بازگشت تبلیغات و خروجی‌های رسمی اکسل
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all self-start sm:self-auto"
        >
          <Printer className="w-4 h-4 text-slate-500" />
          <span>چاپ / خروجی PDF رسمی</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 print:hidden overflow-x-auto">
        {[
          { key: 'exports', label: 'خروجی‌های اکسل و مالیات', icon: Download },
          { key: 'pnl', label: 'صورت سود و زیان (P&L)', icon: DollarSign },
          { key: 'rfm', label: 'بخش‌بندی RFM مشتریان', icon: Users },
          { key: 'roi', label: 'بازدهی تبلیغات و کانال‌ها (ROI)', icon: TrendingUp },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Status Notifications */}
      {downloadSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 text-xs sm:text-sm animate-in fade-in slide-in-from-top-2 print:hidden">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>فایل اکسل با موفقیت تولید و در دستگاه شما ذخیره گردید.</span>
        </div>
      )}

      {downloadError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center gap-3 text-xs sm:text-sm animate-in fade-in slide-in-from-top-2 print:hidden">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{downloadError}</span>
        </div>
      )}

      {/* TAB 1: EXCEL & CSV EXPORTS */}
      {activeTab === 'exports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Customers Export */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-5 hover:border-slate-300 transition-all">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">فهرست و سوابق مشتریان</h3>
                    <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      مشتریان و ارزش طول عمر (LTV)
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  گزارش مشخصات کامل خریداران، آیدی اینستاگرام، شماره تماس، مجموع مبالغ خرید و میانگین سفارشات.
                </p>
                <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1">
                  <span className="font-bold text-slate-700 block mb-1">ستون‌های کلیدی:</span>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">نام و موبایل</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">وضعیت VIP</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">مجموع خرید</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">تاریخ اولین عضویت</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">فرمت: CSV استاندارد UTF-8 BOM</span>
                <button
                  onClick={() => handleDownload('customers')}
                  disabled={downloadingType === 'customers'}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                >
                  {downloadingType === 'customers' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>دانلود فایل اکسل</span>
                </button>
              </div>
            </div>

            {/* 2. Orders & Invoices Export */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-5 hover:border-slate-300 transition-all">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">سفارشات و اقلام فاکتورها</h3>
                    <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      مالی و فروش
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ریز تمامی سفارش‌ها، اقلام با تفکیک رنگ و سایز، تخفیف‌های کوپن، مبالغ پرداختی و کدهای رهگیری پستی.
                </p>
                <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1">
                  <span className="font-bold text-slate-700 block mb-1">ستون‌های کلیدی:</span>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">شماره سفارش</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">اقلام (رنگ/سایز)</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">کد رهگیری پست</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">مبلغ خالص</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">فرمت: CSV استاندارد UTF-8 BOM</span>
                <button
                  onClick={() => handleDownload('orders')}
                  disabled={downloadingType === 'orders'}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                >
                  {downloadingType === 'orders' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>دانلود فایل اکسل</span>
                </button>
              </div>
            </div>

            {/* 3. Seasonal Tax Report (ماده ۱۶۹ مکرر) */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-5 hover:border-slate-300 transition-all">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
                    <Receipt className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">گزارش معاملات فصلی مالیات</h3>
                    <span className="text-[11px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                      ماده ۱۶۹ مکرر و ارزش افزوده
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  خروجی استاندارد فاکتورهای فروش مطابق با ضوابط سامانه مودیان و گزارش فصلی اداره امور مالیاتی با تفکیک مالیات ۱۰٪ ارزش افزوده.
                </p>
                <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1">
                  <span className="font-bold text-slate-700 block mb-1">ستون‌های کلیدی:</span>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">شناسه اقتصادی / ملی</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">مبلغ قبل مالیات</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">ارزش افزوده ۱۰٪</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">مجموع با مالیات</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">سازگار با نرم‌افزارهای حسابداری</span>
                <button
                  onClick={() => handleDownload('tax')}
                  disabled={downloadingType === 'tax'}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                >
                  {downloadingType === 'tax' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>دانلود گزارش مالیاتی</span>
                </button>
              </div>
            </div>

            {/* 4. Inventory Audit & Stock Valuation */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-5 hover:border-slate-300 transition-all">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">کاردکس و ارزش ریالی انبار</h3>
                    <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                      ارزش‌گذاری دارایی و موجودی
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  گزارش حسابرسی موجودی انبار به همراه ارزش ریالی کالاها بر مبنای قیمت خرید عمده و قیمت فروش روز.
                </p>
                <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1">
                  <span className="font-bold text-slate-700 block mb-1">ستون‌های کلیدی:</span>
                  <div className="flex flex-wrap gap-1">
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">کد کالا SKU</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">موجودی عددی</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">ارزش کل بهای تمام‌شده</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">هشدار کسری</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">انبارگردانی و پایان سال</span>
                <button
                  onClick={() => handleDownload('inventory')}
                  disabled={downloadingType === 'inventory'}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                >
                  {downloadingType === 'inventory' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>دانلود ارزش‌گذاری انبار</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FINANCIAL P&L (INCOME STATEMENT) */}
      {activeTab === 'pnl' && (
        <div className="space-y-6">
          {/* Period selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <div>
              <h2 className="text-base font-black text-slate-900">صورت سود و زیان دوره‌ای (Income Statement)</h2>
              <p className="text-xs text-slate-500 mt-0.5">شفافیت کامل درآمد ناخالص، هزینه‌های واقعی و سود خالص عملیاتی</p>
            </div>

            <div className="inline-flex bg-slate-100 p-1 rounded-2xl self-start sm:self-auto">
              {[
                { key: 'weekly', label: 'هفتگی (۷ روز)' },
                { key: 'monthly', label: 'ماه جاری (۳۰ روز)' },
                { key: 'quarterly', label: 'فصلی (۹۰ روز)' },
                { key: 'yearly', label: 'سالانه (۱۲ ماه)' },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPnlPeriod(p.key as any)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                    pnlPeriod === p.key ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {pnlLoading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
              <p className="text-xs text-slate-500 mt-2">در حال بارگذاری صورت مالی دوره‌ای...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* P&L KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-xs font-bold text-slate-500">فروش ناخالص دوره</span>
                  <p className="text-xl font-black text-slate-900 mt-1.5">
                    {formatCurrency(pnlData?.net_revenue)}
                  </p>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    تعداد: {pnlData?.order_count} سفارش موفق
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-xs font-bold text-slate-500">سود ناخالص (Gross Profit)</span>
                  <p className="text-xl font-black text-indigo-600 mt-1.5">
                    {formatCurrency(pnlData?.gross_profit)}
                  </p>
                  <span className="text-[11px] text-indigo-600 font-bold mt-1 block">
                    حاشیه ناخالص: {pnlData?.gross_margin_percentage}٪
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <span className="text-xs font-bold text-slate-500">هزینه‌های سربار و درگاه</span>
                  <p className="text-xl font-black text-amber-600 mt-1.5">
                    {formatCurrency(
                      (Number(pnlData?.packaging_costs || 0) +
                        Number(pnlData?.gateway_fees || 0) +
                        Number(pnlData?.marketing_and_software || 0))
                    )}
                  </p>
                  <span className="text-[11px] text-slate-400 mt-1 block">بسته‌بندی، شاپرک، هاست و پیامک</span>
                </div>

                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-5 rounded-2xl text-white shadow-md shadow-emerald-500/20">
                  <span className="text-xs font-bold text-emerald-100">سود خالص عملیاتی (Net Profit)</span>
                  <p className="text-xl font-black text-white mt-1.5">
                    {formatCurrency(pnlData?.net_operating_profit)}
                  </p>
                  <span className="text-[11px] text-emerald-100 font-bold mt-1 block">
                    حاشیه سود خالص نهایی: {pnlData?.net_margin_percentage}٪
                  </span>
                </div>
              </div>

              {/* Detailed Accounting Statement Table */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-black text-slate-900 text-sm">جدول حسابداری استاندارد سود و زیان (P&L Breakdown)</h3>
                  <span className="text-xs font-bold text-slate-400">واحد مبالغ: تومان</span>
                </div>

                <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {/* Revenue Section */}
                  <div className="p-4 bg-slate-50/70 font-bold text-slate-800 flex justify-between">
                    <span>۱. درآمدهای عملیاتی فروش</span>
                    <span>{formatCurrency(pnlData?.gross_sales)}</span>
                  </div>
                  <div className="p-3.5 pr-8 flex justify-between text-slate-600 text-xs">
                    <span>کسر می‌شود: تخفیف‌ها و کوپن‌های اعمال‌شده</span>
                    <span className="text-rose-600 font-bold">- {formatCurrency(pnlData?.total_discounts)}</span>
                  </div>
                  <div className="p-3.5 pr-8 flex justify-between font-bold text-slate-800 bg-slate-50/40">
                    <span>درآمد خالص فروش (Net Sales)</span>
                    <span>{formatCurrency(pnlData?.net_revenue)}</span>
                  </div>

                  {/* COGS */}
                  <div className="p-4 bg-slate-50/70 font-bold text-slate-800 flex justify-between">
                    <span>۲. بهای تمام‌شده کالای فروش‌رفته (COGS)</span>
                    <span className="text-rose-600 font-bold">- {formatCurrency(pnlData?.cogs)}</span>
                  </div>
                  <div className="p-3.5 pr-8 flex justify-between font-bold text-indigo-700 bg-indigo-50/40">
                    <span>سود ناخالص (Gross Profit)</span>
                    <span>{formatCurrency(pnlData?.gross_profit)}</span>
                  </div>

                  {/* Operating Expenses */}
                  <div className="p-4 bg-slate-50/70 font-bold text-slate-800 flex justify-between">
                    <span>۳. هزینه‌های توزیع، لجستیک و سربار</span>
                    <span className="text-slate-500">تفکیک اقلام</span>
                  </div>
                  <div className="p-3.5 pr-8 flex justify-between text-slate-600 text-xs">
                    <span>هزینه کارتن، پاکت حباب‌دار و چاپ لیبل پستی</span>
                    <span className="text-rose-600">- {formatCurrency(pnlData?.packaging_costs)}</span>
                  </div>
                  <div className="p-3.5 pr-8 flex justify-between text-slate-600 text-xs">
                    <span>کارمزد درگاه‌های پرداخت الکترونیک بانکی (شاپرک)</span>
                    <span className="text-rose-600">- {formatCurrency(pnlData?.gateway_fees)}</span>
                  </div>
                  <div className="p-3.5 pr-8 flex justify-between text-slate-600 text-xs">
                    <span>هزینه‌های پیامک خدماتی، ربات و بازاریابی دیجیتال</span>
                    <span className="text-rose-600">- {formatCurrency(pnlData?.marketing_and_software)}</span>
                  </div>

                  {/* Final Net Operating Income */}
                  <div className="p-5 bg-gradient-to-l from-emerald-50 to-teal-50 font-black text-slate-900 text-sm sm:text-base flex justify-between border-t-2 border-emerald-500">
                    <span className="flex items-center gap-2 text-emerald-950">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      سود خالص عملیاتی نهایی (Net Operating Profit)
                    </span>
                    <span className="text-emerald-700 font-black">
                      {formatCurrency(pnlData?.net_operating_profit)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RFM CUSTOMER SEGMENTATION */}
      {activeTab === 'rfm' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900">تحلیل بخش‌بندی علمی مشتریان (RFM Segmentation)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                دسته‌بندی مبتنی بر ۳ متغیر: تازگی خرید (Recency)، دفعات تکرار خرید (Frequency) و ارزش ریالی کل (Monetary)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs bg-indigo-50 text-indigo-900 p-2 px-3.5 rounded-2xl border border-indigo-100 font-bold self-start md:self-auto">
              <span>ارزش میانگین طول عمر مشتری (CLV):</span>
              <strong className="text-indigo-700 text-sm">
                {formatCurrency(rfmData?.summary?.average_clv || 2840000)}
              </strong>
            </div>
          </div>

          {rfmLoading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(rfmData?.segments || []).map((seg: any) => {
                  const isChamp = seg.id === 'champions';
                  const isLoyal = seg.id === 'loyal';
                  const isRisk = seg.id === 'at_risk';

                  let badgeBg = 'bg-sky-100 text-sky-800';
                  let borderStyle = 'border-slate-200';
                  if (isChamp) {
                    badgeBg = 'bg-emerald-100 text-emerald-800';
                    borderStyle = 'border-emerald-200 bg-emerald-50/20';
                  } else if (isLoyal) {
                    badgeBg = 'bg-indigo-100 text-indigo-800';
                    borderStyle = 'border-indigo-200 bg-indigo-50/20';
                  } else if (isRisk) {
                    badgeBg = 'bg-rose-100 text-rose-800';
                    borderStyle = 'border-rose-200 bg-rose-50/20';
                  }

                  return (
                    <div
                      key={seg.id}
                      className={`p-5 rounded-3xl border ${borderStyle} bg-white shadow-xs flex flex-col justify-between space-y-4`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-black text-slate-900 text-sm">{seg.label}</h3>
                          <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${badgeBg}`}>
                            {seg.percentage}% مشتریان
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">{seg.description}</p>

                        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2.5 bg-slate-50 rounded-xl">
                            <span className="text-[10px] text-slate-400 block">تعداد مشتریان:</span>
                            <span className="font-extrabold text-slate-800 text-xs sm:text-sm">
                              {seg.customer_count} نفر
                            </span>
                          </div>
                          <div className="p-2.5 bg-slate-50 rounded-xl">
                            <span className="text-[10px] text-slate-400 block">درآمد حاصله:</span>
                            <span className="font-extrabold text-indigo-700 text-xs sm:text-sm">
                              {formatCurrency(seg.revenue_contribution)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 block mb-1">استراتژی بازاریابی پیشنهادی:</span>
                        <p className="text-xs font-semibold text-slate-800 leading-snug">
                          {seg.recommended_action}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MARKETING CHANNEL ROI */}
      {activeTab === 'roi' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900">تحلیل بازدهی تبلیغات و هزینه جذب مشتری (Channel ROI & CAC)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                محاسبه شاخص ROAS (چند برابری درآمد نسبت به بودجه تبلیغاتی) و هزینه تمام‌شده برای جذب هر سفارش (CAC)
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs bg-emerald-50 text-emerald-800 p-2 px-3.5 rounded-2xl border border-emerald-100 font-bold self-start md:self-auto">
              <span>میانگین بازگشت سرمایه کل فروشگاه:</span>
              <strong className="text-emerald-700 text-sm">۴.۶ برابر (ROAS: 4.6x)</strong>
            </div>
          </div>

          {roiLoading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(roiData?.channels || []).map((ch: any) => (
                <div
                  key={ch.channel}
                  className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-indigo-600" />
                        <h3 className="font-black text-slate-900 text-sm">{ch.label}</h3>
                      </div>
                      <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        ROAS: {ch.roas}x ({ch.status})
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                      <div className="p-2.5 bg-slate-50 rounded-xl">
                        <span className="text-[10px] text-slate-400 block">بودجه تبلیغات:</span>
                        <span className="font-bold text-slate-800">{formatCurrency(ch.ad_spend)}</span>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-xl">
                        <span className="text-[10px] text-slate-400 block">درآمد خلق‌شده:</span>
                        <span className="font-bold text-emerald-600">{formatCurrency(ch.revenue)}</span>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-xl">
                        <span className="text-[10px] text-slate-400 block">تعداد سفارش:</span>
                        <span className="font-bold text-slate-800">{ch.orders} سفارش</span>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-xl">
                        <span className="text-[10px] text-slate-400 block">هزینه جذب (CAC):</span>
                        <span className="font-bold text-indigo-600">{formatCurrency(ch.cac)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2 rounded-full"
                      style={{ width: `${Math.min(100, ch.roas * 14)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
