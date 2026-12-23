import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentsApi } from '../../api/comments';
import { settingsApi } from '../../api/settings';
import { PageHeader } from '../../components/shared/PageHeader';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatDateTime } from '../../lib/utils';
import {
  MessageCircle,
  Send,
  Instagram,
  CheckCircle,
  X,
  Sparkles,
  AlertTriangle,
  Wifi,
  WifiOff,
  Eye,
  EyeOff,
  Zap,
  Filter,
  Database,
  RefreshCw,
} from 'lucide-react';

export const CommentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedComment, setSelectedComment] = useState<any | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [replyResult, setReplyResult] = useState<any | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'replied' | 'ignored'>('all');
  const [syncResult, setSyncResult] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.syncLiveComments();
      return res.data;
    },
    onSuccess: (data) => {
      setSyncResult({
        type: 'success',
        message: data.message || `همگام‌سازی انجام شد (${data.synced_count || 0} کامنت جدید دریافت شد)`,
      });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      setTimeout(() => setSyncResult(null), 5000);
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در دریافت زنده کامنت‌ها از Meta Graph API';
      setSyncResult({ type: 'error', message: detail });
      setTimeout(() => setSyncResult(null), 6000);
    },
  });

  // Check Instagram connection status
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await settingsApi.get();
      return res.data;
    },
  });

  const igConnected = settingsData?.workspace?.instagram_connected ?? false;

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['comments', statusFilter],
    queryFn: async () => {
      const res = await commentsApi.list(statusFilter !== 'all' ? statusFilter : undefined);
      return res.data;
    },
  });

  const replyMutation = useMutation({
    mutationFn: async () => {
      if (!selectedComment || !replyMessage) return;
      const res = await commentsApi.replyDM(selectedComment.id, replyMessage);
      return res.data;
    },
    onSuccess: (data) => {
      setReplyResult(data);
      queryClient.invalidateQueries({ queryKey: ['comments'] });
    },
  });

  const ignoreMutation = useMutation({
    mutationFn: async (commentId: string) => {
      return commentsApi.ignore(commentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments'] });
    },
  });

  const statusCounts = {
    all: comments.length,
    new: comments.filter((c: any) => c.status === 'new').length,
    replied: comments.filter((c: any) => c.status === 'replied').length,
    ignored: comments.filter((c: any) => c.status === 'ignored').length,
  };

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      <PageHeader
        title="مدیریت کامنت‌های اینستاگرام"
        subtitle="مشاهده، پاسخ‌دهی و مدیریت کامنت‌های پست‌های اینستاگرام فروشگاه"
        action={
          <button
            type="button"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="flex items-center gap-2 bg-gradient-to-r from-pink-500 to-indigo-600 hover:opacity-90 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 disabled:opacity-50"
            title="دریافت زنده کامنت‌های جدید از Instagram Graph API"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            <span>{syncMutation.isPending ? 'در حال همگام‌سازی...' : 'همگام‌سازی از اینستاگرام'}</span>
          </button>
        }
      />

      {/* Sync Result Banner */}
      {syncResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between animate-in fade-in duration-200 ${
            syncResult.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold">{syncResult.message}</span>
          </div>
          <button
            onClick={() => setSyncResult(null)}
            className="text-slate-400 hover:text-slate-600 p-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Connection Status Banner */}
      <div
        className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          igConnected
            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800'
            : 'bg-amber-50/60 border-amber-200 text-amber-800'
        }`}
      >
        <div className="flex items-center gap-3">
          {igConnected ? (
            <Wifi className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <WifiOff className="w-5 h-5 text-amber-600 shrink-0" />
          )}
          <div className="text-xs">
            <p className="font-bold">
              {igConnected
                ? `✅ پیج اینستاگرام متصل و سرویس پاسخگویی خودکار فعال است.`
                : '⚠️ پیج اینستاگرام متصل نیست — برای فعال‌سازی اتوماسیون، به بخش تنظیمات بروید.'}
            </p>
            <p className="text-[11px] opacity-80 mt-0.5">
              {igConnected
                ? 'کامنت‌ها به صورت لحظه‌ای پردازش شده و ارسال خودکار لینک خرید و دایرکت هوشمند فعال است.'
                : 'جهت اتصال پیج، از بخش تنظیمات نام پیج و تنظیمات اتصال را ثبت فرمایید.'}
            </p>
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs w-fit">
        {(
          [
            { key: 'all', label: 'همه' },
            { key: 'new', label: 'جدید' },
            { key: 'replied', label: 'پاسخ داده شده' },
            { key: 'ignored', label: 'رد شده' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3 py-1.5 text-center font-medium rounded-lg transition-colors ${
              statusFilter === tab.key
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : comments.length === 0 ? (
        <EmptyState
          title="کامنتی یافت نشد"
          description={
            statusFilter !== 'all'
              ? 'کامنتی با این فیلتر وجود ندارد.'
              : 'هنوز کامنت جدیدی دریافت نشده است.'
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
          {comments.map((comm: any) => (
            <div
              key={comm.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors ${
                comm.status === 'ignored' ? 'opacity-50' : ''
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold text-sm shrink-0 border border-pink-100">
                  <Instagram className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-slate-900" dir="ltr">
                      @{comm.username}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      زیر پست: {comm.post_title}
                    </span>
                    {/* Source badge */}
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                        comm.source === 'webhook'
                          ? 'bg-emerald-100 text-emerald-700'
                          : comm.source === 'simulation'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {comm.source === 'webhook'
                        ? '🔗 وب‌هوک'
                        : comm.source === 'simulation'
                        ? '🧪 شبیه‌سازی'
                        : '💾 دیتابیس'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 font-medium leading-relaxed">
                    «{comm.content}»
                  </p>
                  <span className="text-[10px] text-slate-400 block">
                    {formatDateTime(comm.created_at)}
                  </span>
                  {/* Show reply text if replied */}
                  {comm.status === 'replied' && comm.reply_text && (
                    <div className="mt-1.5 p-2 bg-emerald-50/50 rounded-lg border border-emerald-100 text-[11px] text-emerald-700">
                      <span className="font-bold">پاسخ ارسال‌شده: </span>
                      <span className="text-emerald-600">
                        {comm.reply_text.substring(0, 80)}
                        {comm.reply_text.length > 80 ? '...' : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {comm.status === 'replied' ? (
                  <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 border border-emerald-100">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{comm.auto_replied ? 'پاسخ خودکار' : 'پاسخ داده شد'}</span>
                  </span>
                ) : comm.status === 'ignored' ? (
                  <span className="px-3 py-1.5 bg-slate-100 text-slate-500 text-xs font-semibold rounded-xl flex items-center gap-1.5 border border-slate-200">
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>رد شده</span>
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setSelectedComment(comm);
                        setReplyResult(null);
                        setReplyMessage(
                          `سلام @${comm.username} عزیز! در مورد کامنت شما برای «${comm.post_title}»: خدمت شما دایرکت دادیم.`
                        );
                      }}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Send className="w-3.5 h-3.5 rotate-180" />
                      <span>پاسخ در دایرکت</span>
                    </button>
                    <button
                      onClick={() => ignoreMutation.mutate(comm.id)}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs rounded-xl transition-colors"
                      title="رد کردن"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reply in DM Modal */}
      {selectedComment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Instagram className="w-4 h-4 text-pink-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  ارسال دایرکت به @{selectedComment.username}
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedComment(null);
                  setReplyResult(null);
                }}
                className="text-slate-400 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Connection warning in modal */}
            {!igConnected && (
              <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  پیج اینستاگرام متصل نیست. پاسخ فعلاً فقط لوکال ذخیره می‌شود و به دایرکت اینستاگرام ارسال
                  نمی‌شود.
                </span>
              </div>
            )}

            <div className="py-3 text-xs text-slate-500">
              متن کامنت کاربر: <strong className="text-slate-800">«{selectedComment.content}»</strong>
            </div>

            {/* Show reply result */}
            {replyResult ? (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                    replyResult.dm_sent_to_instagram
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-blue-50 border border-blue-200 text-blue-800'
                  }`}
                >
                  <Database className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{replyResult.notice}</p>
                    <p className="mt-1 text-[11px] opacity-80">متن ارسال‌شده: «{replyResult.sent_text?.substring(0, 60)}...»</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedComment(null);
                    setReplyResult(null);
                  }}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                >
                  بستن
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  replyMutation.mutate();
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    متن پیام ارسالی به دایرکت *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedComment(null);
                      setReplyResult(null);
                    }}
                    className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={replyMutation.isPending || !replyMessage}
                    className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5 rotate-180" />
                    <span>
                      {replyMutation.isPending
                        ? 'در حال ارسال...'
                        : igConnected
                        ? 'ارسال در دایرکت اینستاگرام'
                        : 'ذخیره پاسخ (ارسال لوکال)'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
