import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders';
import { Order } from '../../types';
import {
  X,
  Send,
  Package,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  FileText,
  UploadCloud,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface TrackingDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  singleOrder?: Order | null;
}

export const TrackingDispatchModal: React.FC<TrackingDispatchModalProps> = ({
  isOpen,
  onClose,
  singleOrder,
}) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>(singleOrder ? 'single' : 'bulk');

  // Single dispatch state
  const [singleTrackingCode, setSingleTrackingCode] = useState(singleOrder?.tracking_code || '');
  const [singleCarrier, setSingleCarrier] = useState(singleOrder?.shipping_carrier || 'پست پیشتاز');
  const [notifyTelegram, setNotifyTelegram] = useState(true);
  const [notifySms, setNotifySms] = useState(true);

  // Bulk dispatch state
  const [bulkText, setBulkText] = useState('');
  const [bulkCarrier, setBulkCarrier] = useState('پست پیشتاز');

  // Result state
  const [resultMsg, setResultMsg] = useState<{ type: 'success' | 'error'; text: string; details?: any } | null>(null);

  // Single mutation
  const singleMutation = useMutation({
    mutationFn: async () => {
      if (!singleOrder) return;
      return ordersApi.dispatchTracking(singleOrder.id, {
        tracking_code: singleTrackingCode.trim(),
        shipping_carrier: singleCarrier,
        notify_telegram: notifyTelegram,
        notify_sms: notifySms,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setResultMsg({
        type: 'success',
        text: res.data?.message || 'کد رهگیری پستی با موفقیت ثبت و ارسال شد.',
        details: res.data,
      });
    },
    onError: (err: any) => {
      setResultMsg({
        type: 'error',
        text: err.response?.data?.detail || 'خطا در ثبت و ارسال کد رهگیری.',
      });
    },
  });

  // Bulk mutation
  const bulkMutation = useMutation({
    mutationFn: async () => {
      // Parse bulk lines: format "ORDER_NUMBER, TRACKING_CODE" or "ORDER_NUMBER TRACKING_CODE"
      const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean);
      const items = lines.map((line) => {
        const parts = line.split(/[,\t\s]+/).filter(Boolean);
        return {
          order_number: parts[0] || '',
          tracking_code: parts[1] || parts[0] || '',
          shipping_carrier: bulkCarrier,
        };
      });

      return ordersApi.bulkTrackingUpload({
        items,
        notify_telegram: notifyTelegram,
        notify_sms: notifySms,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setResultMsg({
        type: 'success',
        text: res.data?.message || 'کدهای رهگیری با موفقیت ثبت و ارسال شدند.',
        details: res.data,
      });
      setBulkText('');
    },
    onError: (err: any) => {
      setResultMsg({
        type: 'error',
        text: err.response?.data?.detail || 'خطا در پردازش لیست کدهای رهگیری.',
      });
    },
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in" dir="rtl">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-sky-50/70 to-indigo-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">ثبت و ارسال کدهای رهگیری پستی به خریداران</h3>
              <p className="text-xs text-slate-500">ارسال مستقیم از طریق پیامک خدماتی و تلگرام به خریدار</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher (if not restricted to single order) */}
        {!singleOrder && (
          <div className="flex border-b border-slate-100 bg-slate-50/50 p-2 gap-2">
            <button
              onClick={() => { setActiveTab('bulk'); setResultMsg(null); }}
              className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
                activeTab === 'bulk'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ثبت گروهی (اکسل / لیست پستی)
            </button>
            <button
              onClick={() => { setActiveTab('single'); setResultMsg(null); }}
              className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all ${
                activeTab === 'single'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ثبت تکی سفارش
            </button>
          </div>
        )}

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Channel Toggles */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
            <span className="text-xs font-bold text-slate-700 block">کانال‌های اطلاع‌رسانی به خریدار:</span>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyTelegram}
                  onChange={(e) => setNotifyTelegram(e.target.checked)}
                  className="rounded w-4 h-4 text-sky-600 focus:ring-sky-500"
                />
                <span className="flex items-center gap-1 font-semibold">
                  <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
                  ارسال به تلگرام خریدار (پی‌وی / بات)
                </span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifySms}
                  onChange={(e) => setNotifySms(e.target.checked)}
                  className="rounded w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="flex items-center gap-1 font-semibold">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  ارسال پیامک پترن خدماتی (SMS)
                </span>
              </label>
            </div>
          </div>

          {/* SINGLE ORDER MODE */}
          {activeTab === 'single' && (
            <div className="space-y-4">
              {singleOrder && (
                <div className="p-3 bg-sky-50/60 rounded-xl text-xs text-sky-900 border border-sky-100 flex items-center justify-between">
                  <span>سفارش: <strong>{singleOrder.order_number}</strong></span>
                  <span>مشتری: <strong>{singleOrder.customer?.full_name || 'نامشخص'}</strong></span>
                  <span>موبایل: <strong>{singleOrder.customer?.phone || singleOrder.phone || '-'}</strong></span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  کد رهگیری پستی (۲۴ رقمی پست پیشتاز یا کد تیپاکس) *
                </label>
                <input
                  type="text"
                  value={singleTrackingCode}
                  onChange={(e) => setSingleTrackingCode(e.target.value)}
                  placeholder="مثال: 198273645019283746501928"
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  شرکت حامل و روش ارسال
                </label>
                <select
                  value={singleCarrier}
                  onChange={(e) => setSingleCarrier(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                >
                  <option value="پست پیشتاز">پست پیشتاز (شرکت ملی پست)</option>
                  <option value="پست سفارشی">پست سفارشی</option>
                  <option value="تیپاکس">تیپاکس (Tipax)</option>
                  <option value="چاپار">چاپار</option>
                  <option value="اسنپ‌باکس">پیک شهری (اسنپ‌باکس / تپسی)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => singleMutation.mutate()}
                disabled={singleMutation.isPending || !singleTrackingCode.trim()}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
              >
                {singleMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>ثبت کد و ارسال پیامک + تلگرام به خریدار</span>
              </button>
            </div>
          )}

          {/* BULK DISPATCH MODE */}
          {activeTab === 'bulk' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  شرکت حامل برای این پارت ارسالی:
                </label>
                <select
                  value={bulkCarrier}
                  onChange={(e) => setBulkCarrier(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                >
                  <option value="پست پیشتاز">پست پیشتاز</option>
                  <option value="تیپاکس">تیپاکس</option>
                  <option value="چاپار">چاپار</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    لیست کدهای رهگیری (هر سطر یک سفارش):
                  </label>
                  <span className="text-[11px] text-slate-400">فرمت: شماره‌سفارش [فاصله یا کاما] کد‌رهگیری</span>
                </div>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`CF-20261012-0001, 198273645019283746501928\nCF-20261012-0002, 198273645019283746501929\nCF-20261012-0003  198273645019283746501930`}
                  dir="ltr"
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-sky-500 focus:outline-hidden resize-none"
                />
              </div>

              <button
                type="button"
                onClick={() => bulkMutation.mutate()}
                disabled={bulkMutation.isPending || !bulkText.trim()}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
              >
                {bulkMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4" />
                )}
                <span>پردازش گروهی و ارسال انبوه به تمام خریداران</span>
              </button>
            </div>
          )}

          {/* Feedback & Result Alert */}
          {resultMsg && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-start gap-2.5 animate-in fade-in ${
                resultMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-200'
              }`}
            >
              {resultMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 flex-1">
                <span className="font-bold">{resultMsg.text}</span>
                {resultMsg.details && (
                  <div className="flex flex-wrap gap-3 text-[11px] text-emerald-700 pt-1">
                    {resultMsg.details.sms_sent !== undefined && (
                      <span>وضعیت پیامک: {resultMsg.details.sms_sent ? '✅ ارسال شد' : '❌ ارسال نشد'}</span>
                    )}
                    {resultMsg.details.telegram_sent !== undefined && (
                      <span>وضعیت تلگرام: {resultMsg.details.telegram_sent ? '✅ ارسال شد' : '❌ ارسال نشد'}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
