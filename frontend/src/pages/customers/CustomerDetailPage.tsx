import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '../../api/customers';
import { followupsApi } from '../../api/followups';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import {
  ArrowRight,
  Instagram,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  ShoppingBag,
  Plus,
  Clock,
  History,
  Send,
} from 'lucide-react';

const STATUS_OPTIONS = [
  'New',
  'Contacted',
  'Interested',
  'ProductSelected',
  'WaitingPayment',
  'Purchased',
  'RepeatCustomer',
  'VIP',
  'Inactive',
  'Lost',
];

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [followupReason, setFollowupReason] = useState('');
  const [followupDays, setFollowupDays] = useState(2);
  const [followupNote, setFollowupNote] = useState('');

  // Fetch customer
  const { data: customer, isLoading: custLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const res = await customersApi.get(id!);
      return res.data;
    },
    enabled: !!id,
  });

  // Fetch timeline
  const { data: timelineData, isLoading: timelineLoading } = useQuery({
    queryKey: ['customerTimeline', id],
    queryFn: async () => {
      const res = await customersApi.timeline(id!);
      return res.data;
    },
    enabled: !!id,
  });

  // Status update mutation
  const statusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return customersApi.update(id!, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', id] });
      queryClient.invalidateQueries({ queryKey: ['customerTimeline', id] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  // Add Followup mutation
  const followupMutation = useMutation({
    mutationFn: async () => {
      const scheduled = new Date();
      scheduled.setDate(scheduled.getDate() + followupDays);
      return followupsApi.create({
        customer_id: id,
        reason: followupReason,
        scheduled_at: scheduled.toISOString(),
        notes: followupNote,
        priority: 'normal',
      });
    },
    onSuccess: () => {
      setFollowupReason('');
      setFollowupNote('');
      queryClient.invalidateQueries({ queryKey: ['customerTimeline', id] });
      queryClient.invalidateQueries({ queryKey: ['followups'] });
    },
  });

  if (custLoading) {
    return (
      <div className="space-y-6" dir="rtl">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-12" dir="rtl">
        <p className="text-slate-500">مشتری یافت نشد.</p>
        <Link to="/customers" className="text-indigo-600 text-xs mt-2 inline-block">
          بازگشت به فهرست مشتریان
        </Link>
      </div>
    );
  }

  const events = timelineData?.events || [];

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      {/* Back button and title */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/customers')}
          className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">{customer.full_name}</h1>
          <p className="text-xs text-slate-500 mt-0.5">پرونده مشتری و سوابق تعاملات</p>
        </div>
      </div>

      {/* Main Info Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Details & Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Overview */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-bold text-slate-900">{customer.full_name}</h2>
                  <StatusBadge status={customer.status} type="customer" />
                </div>
                {customer.city && (
                  <p className="text-xs text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{customer.city}</span>
                  </p>
                )}
              </div>

              {/* Change Status Dropdown */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500 font-medium">تغییر وضعیت:</label>
                <select
                  value={customer.status}
                  onChange={(e) => statusMutation.mutate(e.target.value)}
                  disabled={statusMutation.isPending}
                  className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-400 block">تعداد کل سفارش‌ها</span>
                <span className="text-lg font-bold text-slate-800 mt-1 block">
                  {customer.total_orders}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-400 block">مجموع خرید</span>
                <span className="text-lg font-bold text-slate-800 mt-1 block">
                  {formatCurrency(customer.total_spent)}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-400 block">میانگین سفارش</span>
                <span className="text-lg font-bold text-slate-800 mt-1 block">
                  {formatCurrency(customer.avg_order_value)}
                </span>
              </div>
            </div>

            {/* Notes */}
            {customer.notes && (
              <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl text-xs text-slate-600">
                <span className="font-semibold text-amber-900 block mb-1">یادداشت داخلی:</span>
                <p className="leading-relaxed">{customer.notes}</p>
              </div>
            )}
          </div>

          {/* Timeline of interactions */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-6 text-slate-800">
              <History className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-base">تاریخچه و تایم‌لاین تعاملات</h3>
            </div>

            {timelineLoading ? (
              <LoadingSkeleton rows={3} />
            ) : events.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">رویدادی ثبت نشده است.</p>
            ) : (
              <div className="relative border-r border-slate-200 mr-3 pr-6 space-y-6">
                {events.map((ev: any, index: number) => (
                  <div key={index} className="relative group">
                    <div className="absolute -right-[31px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-700">
                          {ev.type === 'order'
                            ? `سفارش ${ev.data.order_number}`
                            : ev.type === 'followup'
                            ? `پیگیری: ${ev.data.reason}`
                            : ev.data.action || 'رویداد'}
                        </span>
                        <span className="text-slate-400 text-[11px]">
                          {formatDateTime(ev.date)}
                        </span>
                      </div>
                      {ev.data.description && (
                        <p className="text-xs text-slate-500 mt-1">{ev.data.description}</p>
                      )}
                      {ev.data.total && (
                        <p className="text-xs font-semibold text-emerald-600 mt-1">
                          مبلغ: {formatCurrency(ev.data.total)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Contact details & Add Follow-up */}
        <div className="space-y-6">
          {/* Contact Details Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-3">
              اطلاعات ارتباطی
            </h3>
            <div className="space-y-3 text-xs">
              {customer.instagram_username && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Instagram className="w-3.5 h-3.5 text-pink-500" />
                    اینستاگرام
                  </span>
                  <a
                    href={`https://instagram.com/${customer.instagram_username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-indigo-600 hover:underline"
                    dir="ltr"
                  >
                    @{customer.instagram_username}
                  </a>
                </div>
              )}

              {customer.phone && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" />
                    تلفن همراه
                  </span>
                  <a href={`tel:${customer.phone}`} className="font-medium text-slate-700" dir="ltr">
                    {customer.phone}
                  </a>
                </div>
              )}

              {customer.email && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-blue-500" />
                    ایمیل
                  </span>
                  <span className="font-medium text-slate-700" dir="ltr">
                    {customer.email}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  عضویت
                </span>
                <span className="text-slate-600">{formatDateTime(customer.created_at)}</span>
              </div>
            </div>
          </div>

          {/* Quick Schedule Follow-up */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-indigo-600">
              <Clock className="w-4 h-4" />
              <h3 className="font-bold text-sm text-slate-900">تنظیم یادآور پیگیری</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (followupReason) followupMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-slate-500 mb-1">علت پیگیری *</label>
                <input
                  type="text"
                  required
                  value={followupReason}
                  onChange={(e) => setFollowupReason(e.target.value)}
                  placeholder="مثال: پیگیری فاکتور یا معرفی کالای جدید"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">زمان‌بندی</label>
                <select
                  value={followupDays}
                  onChange={(e) => setFollowupDays(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50"
                >
                  <option value={1}>فردا (۱ روز بعد)</option>
                  <option value={2}>۲ روز بعد</option>
                  <option value={3}>۳ روز بعد</option>
                  <option value={7}>یک هفته بعد</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={followupMutation.isPending || !followupReason}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{followupMutation.isPending ? 'در حال ثبت...' : 'ثبت پیگیری'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
