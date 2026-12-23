import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { followupsApi } from '../../api/followups';
import { FollowUp } from '../../types';
import { PageHeader } from '../../components/shared/PageHeader';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatDateTime } from '../../lib/utils';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Instagram,
  User,
  X,
  Plus,
  AlertCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const FollowupsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending');

  // Snooze modal
  const [snoozeTargetId, setSnoozeTargetId] = useState<string | null>(null);
  const [snoozeDays, setSnoozeDays] = useState(2);

  // Fetch followups
  const { data, isLoading } = useQuery({
    queryKey: ['followups', activeTab],
    queryFn: async () => {
      const res = await followupsApi.list({
        status: activeTab,
        size: 50,
      });
      return res.data;
    },
  });

  // Complete mutation
  const completeMutation = useMutation({
    mutationFn: async (id: string) => {
      return followupsApi.complete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['followups'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  // Snooze mutation
  const snoozeMutation = useMutation({
    mutationFn: async () => {
      if (!snoozeTargetId) return;
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + snoozeDays);
      return followupsApi.snooze(snoozeTargetId, targetDate.toISOString());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['followups'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSnoozeTargetId(null);
    },
  });

  const followups: FollowUp[] = data?.items || [];

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      <PageHeader
        title="مرکز پیگیری‌ها و وظایف مشتریان"
        subtitle="یادآورهای هوشمند برای پیگیری پرداخت‌ها، اعلام موجودی سایز و تماس‌های دوره‌ای"
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors ${
            activeTab === 'pending'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          پیگیری‌های پیش‌رو و معوق
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors ${
            activeTab === 'completed'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          انجام‌شده‌ها
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingSkeleton rows={5} />
          </div>
        ) : followups.length === 0 ? (
          <div className="p-12">
            <EmptyState
              title={
                activeTab === 'pending'
                  ? 'پیگیری معوقه‌ای وجود ندارد'
                  : 'هنوز پیگیری انجام‌شده‌ای ثبت نشده است'
              }
              description={
                activeTab === 'pending'
                  ? 'آفرین! همه پیگیری‌های مشتریان را به موقع انجام داده‌اید.'
                  : 'با اتمام هر پیگیری، سابقه آن در این بخش نگهداری می‌شود.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">مشتری</th>
                  <th className="py-3 px-4">موضوع و علت پیگیری</th>
                  <th className="py-3 px-4">تاریخ برنامه‌ریزی</th>
                  <th className="py-3 px-4 text-center">اولویت</th>
                  <th className="py-3 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {followups.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>
                        <Link
                          to={`/customers/${f.customer_id}`}
                          className="hover:text-indigo-600"
                        >
                          {f.customer?.full_name || 'مشتری'}
                        </Link>
                        {f.customer?.instagram_username && (
                          <span
                            className="text-[11px] text-slate-400 block font-normal mt-0.5"
                            dir="ltr"
                          >
                            @{f.customer.instagram_username}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      <span>{f.reason}</span>
                      {f.notes && (
                        <span className="text-[11px] text-slate-400 block mt-0.5 font-normal">
                          {f.notes}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-medium">
                      {formatDateTime(f.scheduled_at)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          f.priority === 'high'
                            ? 'bg-rose-100 text-rose-800'
                            : f.priority === 'low'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {f.priority === 'high' ? 'فوری' : f.priority === 'low' ? 'کم' : 'عادی'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {activeTab === 'pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => completeMutation.mutate(f.id)}
                            disabled={completeMutation.isPending}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>انجام شد</span>
                          </button>
                          <button
                            onClick={() => setSnoozeTargetId(f.id)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>تعویق</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-emerald-600 text-[11px] font-semibold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تکمیل شده</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Snooze Modal */}
      {snoozeTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-right" dir="rtl">
            <h3 className="font-bold text-slate-900 text-base mb-1">به تعویق انداختن پیگیری</h3>
            <p className="text-xs text-slate-500 mb-4">
              پیگیری مجدد را برای چه زمانی تنظیم می‌کنید؟
            </p>

            <div className="space-y-2 mb-4">
              {[
                { days: 1, label: 'فردا (۱ روز دیگر)' },
                { days: 2, label: '۲ روز دیگر' },
                { days: 3, label: '۳ روز دیگر' },
                { days: 7, label: 'یک هفته دیگر' },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setSnoozeDays(opt.days)}
                  className={`w-full py-2 px-3 text-xs rounded-xl font-medium text-right border transition-all ${
                    snoozeDays === opt.days
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSnoozeTargetId(null)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={snoozeMutation.isPending}
                onClick={() => snoozeMutation.mutate()}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
              >
                {snoozeMutation.isPending ? 'در حال ثبت...' : 'اعمال تعویق'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
