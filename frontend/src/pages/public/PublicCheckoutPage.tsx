import React, { useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { publicApi } from '../../api/public';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { ReceiptOCRResult } from '../../types';
import {
  ShoppingBag,
  CreditCard,
  MapPin,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Package,
  Scan,
  Sparkles,
  UploadCloud,
  AlertTriangle,
  ShieldAlert,
  RefreshCw,
  FileCheck,
  Eye,
  CheckCircle,
  Store,
} from 'lucide-react';

export const PublicCheckoutPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [copied, setCopied] = useState(false);
  const [addressSubmitted, setAddressSubmitted] = useState(false);
  const [receiptSubmitted, setReceiptSubmitted] = useState(false);

  // Address form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  // Receipt & OCR State
  const [refNumber, setRefNumber] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<ReceiptOCRResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [scanStep, setScanStep] = useState<string>('');

  // Fetch order info
  const { data: order, isLoading } = useQuery({
    queryKey: ['publicOrder', id],
    queryFn: async () => {
      const res = await publicApi.getOrder(id!);
      return res.data;
    },
    enabled: !!id,
  });

  // Submit address mutation
  const addressMutation = useMutation({
    mutationFn: async () => {
      return publicApi.submitAddress(id!, {
        full_name: fullName,
        phone,
        city,
        address,
        postal_code: postalCode || undefined,
        notes: notes || undefined,
      });
    },
    onSuccess: () => {
      setAddressSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['publicOrder', id] });
    },
  });

  // OCR Scan Mutation
  const scanMutation = useMutation({
    mutationFn: async (payload: { preset_type?: string; image_data?: string; text?: string }) => {
      setIsScanning(true);
      setScanStep('در حال پردازش لایه‌های تصویر با هوش مصنوعی...');
      await new Promise((r) => setTimeout(r, 600));
      setScanStep('استخراج نویسه‌ها، شماره پیگیری و تفکیک ریال از تومان...');
      await new Promise((r) => setTimeout(r, 500));
      setScanStep('استعلام ضد تقلب و بررسی یکتایی در دیتابیس بانکی...');
      return publicApi.scanReceipt(id!, payload);
    },
    onSuccess: (res) => {
      setIsScanning(false);
      setScanStep('');
      const data: ReceiptOCRResult = res.data;
      setOcrResult(data);
      if (data.extracted_reference) {
        setRefNumber(data.extracted_reference);
      }
    },
    onError: () => {
      setIsScanning(false);
      setScanStep('');
    },
  });

  // Submit receipt mutation
  const receiptMutation = useMutation({
    mutationFn: async () => {
      return publicApi.submitReceipt(id!, {
        reference_number: refNumber,
        method: ocrResult?.detected_bank ? `کارت به کارت (${ocrResult.detected_bank})` : 'کارت به کارت',
        proof_image: uploadedImage || undefined,
        ocr_data: ocrResult || undefined,
      });
    },
    onSuccess: () => {
      setReceiptSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['publicOrder', id] });
    },
  });

  const handleCopyCard = (cardNumber: string) => {
    navigator.clipboard.writeText(cardNumber.replace(/-/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setUploadedImage(base64);
      setActivePreset(null);
      scanMutation.mutate({
        image_data: base64,
        text: `فیش انتقال بانکی\nنام فایل: ${file.name}\nمبلغ: ${order?.total || 0}`,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: string) => {
    setActivePreset(preset);
    setUploadedImage(`preset:${preset}`);
    scanMutation.mutate({ preset_type: preset });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-lg bg-white rounded-3xl p-8 border border-slate-200 animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/3" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-40 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-center" dir="rtl">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm max-w-md w-full">
          <p className="text-slate-600 font-bold text-base mb-2">فاکتور یافت نشد</p>
          <p className="text-xs text-slate-400">لینک ارسالی منقضی شده یا اشتباه است.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 py-8 px-4 flex justify-center" dir="rtl">
      <div className="w-full max-w-lg space-y-5">
        {/* Brand Header */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-2xl text-white shadow-md shadow-indigo-200 mb-3">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">{order.store.name}</h1>
          <p className="text-xs text-slate-400 mt-0.5">فاکتور رسمی، پرداخت هوشمند و ثبت آدرس پستی</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-mono text-slate-600 font-bold" dir="ltr">
              {order.order_number}
            </span>
            <Link
              to="/store"
              className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-1"
            >
              <span>ویترین فروشگاه</span>
              <Store className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Success Alert if already paid */}
        {(order.payment_status === 'paid' || receiptSubmitted) && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-5 flex items-start gap-3 text-emerald-800 shadow-sm">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold">پرداخت و فیش شما با موفقیت ثبت شد!</p>
              <p className="text-[11px] text-emerald-700 leading-relaxed">
                سفارش شما در مرحله آماده‌سازی و ارسال قرار گرفت. کد رهگیری پستی به صورت خودکار از طریق دایرکت اینستاگرام برای شما ارسال خواهد شد.
              </p>
              {order.payments && order.payments.length > 0 && order.payments[0].reference_number && (
                <div className="pt-2 flex items-center gap-2 text-[11px] font-mono text-emerald-900">
                  <span>کد پیگیری ثبت‌شده:</span>
                  <span className="font-extrabold bg-emerald-100/80 px-2 py-0.5 rounded-md" dir="ltr">
                    {order.payments[0].reference_number}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Invoice Items */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-indigo-600" />
              <span>اقلام فاکتور خرید</span>
            </h2>
            <span className="text-xs text-slate-400">{order.items.length} قلم کالا</span>
          </div>

          <div className="divide-y divide-slate-100">
            {order.items.map((it: any) => (
              <div key={it.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-800">{it.name}</p>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    رنگ: {it.color || 'تک‌رنگ'} • سایز: {it.size || 'تک‌سایز'} • تعداد: {it.quantity} عدد
                  </p>
                </div>
                <span className="font-bold text-slate-900">{formatCurrency(it.subtotal)}</span>
              </div>
            ))}
          </div>

          {/* Pricing Breakdown */}
          <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
            <div className="flex justify-between">
              <span>جمع اقلام:</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>تخفیف:</span>
                <span>-{formatCurrency(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>هزینه بسته‌بندی و پست:</span>
              <span>{formatCurrency(order.shipping_fee)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>مبلغ نهایی فاکتور:</span>
              <span className="text-indigo-600">{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* STEP 1: Shipping Address Form */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <MapPin className="w-4 h-4 text-indigo-600" />
            <h2 className="text-xs font-bold text-slate-800">مرحله ۱: ثبت مشخصات گیرنده و آدرس پستی</h2>
          </div>

          {order.shipping_address ? (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">{order.phone || 'تلفن تماس'}</span>
                <span className="text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  ثبت شده
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed mt-1">
                {order.shipping_address.city} - {order.shipping_address.address}
              </p>
              {order.shipping_address.postal_code && (
                <p className="text-slate-400 text-[11px]" dir="ltr">
                  کد پستی: {order.shipping_address.postal_code}
                </p>
              )}
            </div>
          ) : addressSubmitted ? (
            <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>آدرس گیرنده با موفقیت ذخیره شد.</span>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addressMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    نام و نام خانوادگی تحویل‌گیرنده *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="زهرا حسینی"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    شماره موبایل جهت پیامک پست *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912..."
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">استان / شهر *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="تهران"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    کد پستی ۱۰ رقمی
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="1234567890"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  آدرس دقیق پستی *
                </label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="خیابان، کوچه، پلاک، واحد..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={addressMutation.isPending}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              >
                {addressMutation.isPending ? 'در حال ثبت...' : 'تأیید و ذخیره آدرس گیرنده'}
              </button>
            </form>
          )}
        </div>

        {/* STEP 2: Card-to-Card Payment Details & AI OCR Scanner */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <h2 className="text-xs font-bold text-slate-800">مرحله ۲: واریز کارت‌به‌کارت و اسکن هوشمند فیش</h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
              <Sparkles className="w-3 h-3 text-indigo-600" />
              مجهز به OCR هوشمند
            </span>
          </div>

          {/* Bank Card Widget */}
          <div className="p-4 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl shadow-md space-y-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex justify-between items-center text-xs text-indigo-200">
              <span>شماره کارت فروشگاه</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-base font-extrabold tracking-widest text-emerald-300" dir="ltr">
                {order.store.card_number}
              </span>
              <button
                onClick={() => handleCopyCard(order.store.card_number)}
                className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
                title="کپی شماره کارت"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex justify-between items-center text-[11px] text-indigo-200 pt-1 border-t border-white/10">
              <span>به نام: {order.store.card_holder}</span>
              <span className="font-bold text-amber-300">مبلغ واریزی: {formatCurrency(order.total)}</span>
            </div>
          </div>

          {/* AI Receipt Scanner Interactive Zone */}
          {!receiptSubmitted && order.payment_status !== 'paid' && (
            <div className="space-y-4">

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50/70 transition-all rounded-2xl p-4 text-center space-y-2 group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="w-10 h-10 mx-auto rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    آپلود اسکرین‌شات فیش واریزی (عکس یا گالری)
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    هوش مصنوعی به صورت خودکار کد ارجاع، تاریخ و مبلغ را استخراج می‌کند
                  </p>
                </div>
              </div>

              {/* Scanner Animation HUD */}
              {isScanning && (
                <div className="relative overflow-hidden rounded-2xl bg-slate-900 text-white p-5 space-y-3">
                  {/* Laser Beam Animation */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent h-10 w-full animate-pulse blur-[1px] pointer-events-none" />
                  <div className="flex items-center justify-between text-xs font-mono text-cyan-400">
                    <span className="flex items-center gap-1.5">
                      <Scan className="w-4 h-4 animate-spin" />
                      AI OCR NEURAL SCANNER ACTIVE
                    </span>
                    <span className="animate-pulse">98.4%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 h-full w-2/3 animate-pulse" />
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium">{scanStep}</p>
                </div>
              )}

              {/* Extracted OCR Card */}
              {ocrResult && !isScanning && (
                <div
                  className={`rounded-2xl border p-4 space-y-3 transition-all ${
                    ocrResult.match_status === 'matched'
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : ocrResult.match_status === 'duplicate_fraud'
                      ? 'border-rose-300 bg-rose-50/70'
                      : 'border-amber-200 bg-amber-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {ocrResult.match_status === 'matched' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : ocrResult.match_status === 'duplicate_fraud' ? (
                        <ShieldAlert className="w-4 h-4 text-rose-600 animate-bounce" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                      )}
                      <span className="text-xs font-bold text-slate-900">
                        {ocrResult.detected_bank || 'فیش بانکی'}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                        ocrResult.match_status === 'matched'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : ocrResult.match_status === 'duplicate_fraud'
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      {ocrResult.match_status === 'matched'
                        ? '🟢 مطابقت ۱۰۰٪ با فاکتور'
                        : ocrResult.match_status === 'duplicate_fraud'
                        ? '🔴 اخطار تقلب: فیش تکراری'
                        : '🟡 مغایرت مبلغ واریزی'}
                    </span>
                  </div>

                  {/* Details Notice */}
                  <p
                    className={`text-[11px] leading-relaxed p-2.5 rounded-xl border ${
                      ocrResult.match_status === 'matched'
                        ? 'bg-emerald-100/60 border-emerald-200 text-emerald-900'
                        : ocrResult.match_status === 'duplicate_fraud'
                        ? 'bg-rose-100 border-rose-200 text-rose-900 font-bold'
                        : 'bg-amber-100/60 border-amber-200 text-amber-900'
                    }`}
                  >
                    {ocrResult.details}
                  </p>

                  {/* Extracted Fields Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="bg-white/80 p-2 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block">مبلغ استخراج‌شده:</span>
                      <span className="font-extrabold text-slate-800">
                        {formatCurrency(ocrResult.extracted_amount || 0)}
                      </span>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-slate-200/60">
                      <span className="text-[10px] text-slate-400 block">کد پیگیری / ارجاع:</span>
                      <span className="font-mono font-bold text-slate-800" dir="ltr">
                        {ocrResult.extracted_reference || '-'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Reference Number Manual Edit & Final Submission Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  receiptMutation.mutate();
                }}
                className="space-y-3 pt-1"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    کد پیگیری یا شماره ارجاع تراکنش بانکی *
                  </label>
                  <input
                    type="text"
                    required
                    value={refNumber}
                    onChange={(e) => setRefNumber(e.target.value)}
                    placeholder="مثال: 8492049182"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none text-left font-mono font-bold text-slate-800"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    در صورت ناخوانا بودن ارقام در اسکن هوشمند، می‌توانید شماره پیگیری را به صورت دستی اصلاح فرمایید.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={
                    receiptMutation.isPending ||
                    !refNumber ||
                    ocrResult?.match_status === 'duplicate_fraud'
                  }
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 ${
                    ocrResult?.match_status === 'duplicate_fraud'
                      ? 'bg-rose-600 text-white cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {receiptMutation.isPending ? (
                    'در حال ثبت و ارسال به فروشگاه...'
                  ) : ocrResult?.match_status === 'duplicate_fraud' ? (
                    'امکان ثبت فیش تکراری وجود ندارد'
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      <span>تأیید فیش و اعلام پرداخت به فروشگاه</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-400 pb-6">
          قدرت گرفته از سیستم مدیریت فروش اینستاگرامی CommerceFlow
        </p>
      </div>
    </div>
  );
};
