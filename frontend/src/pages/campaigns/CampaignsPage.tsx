import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { campaignsApi } from '../../api/settings';
import { PageHeader } from '../../components/shared/PageHeader';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  Megaphone,
  Plus,
  Send,
  Users,
  TrendingUp,
  X,
  Calendar,
  CheckCircle,
} from 'lucide-react';

export const CampaignsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [segment, setSegment] = useState('مشتریان VIP');
  const [message, setMessage] = useState('');

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => {
      const res = await campaignsApi.list();
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      return campaignsApi.create({
        name,
        target_segment: segment,
        message_content: message,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setIsModalOpen(false);
      setName('');
      setMessage('');
    },
  });

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      <PageHeader
        title="کمپین‌های فروش و بازاریابی دایرکت"
        subtitle="ارسال پیام‌های هدفمند به گروه‌های مختلف مشتریان (تخفیف فصلی، شارژ مجدد و فعال‌سازی)"
        action={
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>ایجاد کمپین جدید</span>
          </button>
        }
      />

      {/* Campaigns Grid */}
      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : campaigns.length === 0 ? (
        <EmptyState title="کمپینی یافت نشد" description="اولین کمپین پیامکی یا دایرکت خود را بسازید." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {campaigns.map((c: any) => (
            <div
              key={c.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      c.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : c.status === 'scheduled'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {c.status === 'active' ? 'در حال اجرا' : c.status === 'scheduled' ? 'زمان‌بندی شده' : 'پایان یافته'}
                  </span>
                  <Megaphone className="w-4 h-4 text-indigo-500" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 leading-tight mb-1">{c.name}</h3>
                <p className="text-xs text-slate-500">گروه هدف: {c.target_segment}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs">
                <div className="p-2 bg-slate-50 rounded-xl">
                  <span className="text-[10px] text-slate-400 block">ارسال شده</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">{c.sent_count} نفر</span>
                </div>
                <div className="p-2 bg-indigo-50/50 rounded-xl">
                  <span className="text-[10px] text-indigo-600 block">نرخ تبدیل خرید</span>
                  <span className="font-bold text-indigo-700 text-sm mt-0.5 block">{c.conversion_rate}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">طراحی کمپین جدید</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-3 mt-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نام کمپین *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: حراج آخر هفته پاییزی"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">جامعه هدف</label>
                <select
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none"
                >
                  <option value="مشتریان VIP">مشتریان ویژه (VIP)</option>
                  <option value="مشتریان وفادار">مشتریان وفادار (Repeat)</option>
                  <option value="مشتریان علاقه‌مند">خریداران بالقوه (Interested)</option>
                  <option value="مشتریان غیرفعال">مشتریان بدون خرید در ۳۰ روز اخیر</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">متن پیام ارسالی *</label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="سلام {{name}} عزیز! به مناسبت..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || !name || !message}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
                >
                  {createMutation.isPending ? 'در حال ثبت...' : 'شروع کمپین'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
