import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '../../api/customers';
import { Customer, CustomerStatus } from '../../types';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { SearchInput } from '../../components/shared/SearchInput';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatCurrency, formatDate, downloadBlob } from '../../lib/utils';
import { reportsApi } from '../../api/settings';
import {
  UserPlus,
  Instagram,
  Phone,
  Eye,
  X,
  ChevronRight,
  ChevronLeft,
  ShoppingBag,
  FileSpreadsheet,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CUSTOMER_STATUSES: { key: string; label: string }[] = [
  { key: '', label: 'همه وضعیت‌ها' },
  { key: 'New', label: 'جدید' },
  { key: 'Contacted', label: 'تماس اولیه' },
  { key: 'Interested', label: 'علاقه‌مند' },
  { key: 'ProductSelected', label: 'انتخاب محصول' },
  { key: 'WaitingPayment', label: 'در انتظار پرداخت' },
  { key: 'Purchased', label: 'خریدار' },
  { key: 'RepeatCustomer', label: 'مشتری وفادار' },
  { key: 'VIP', label: 'مشتری VIP' },
];

export const CustomersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Form state for creating customer
  const [formData, setFormData] = useState({
    full_name: '',
    instagram_username: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    notes: '',
  });
  const [createError, setCreateError] = useState<string | null>(null);

  // Fetch customers
  const { data, isLoading } = useQuery({
    queryKey: ['customers', { page, search, status: selectedStatus }],
    queryFn: async () => {
      const res = await customersApi.list({
        page,
        size: 15,
        search: search || undefined,
        status: selectedStatus || undefined,
      });
      return res.data;
    },
  });

  // Create customer mutation
  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      return customersApi.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setIsCreateModalOpen(false);
      setFormData({
        full_name: '',
        instagram_username: '',
        phone: '',
        email: '',
        city: '',
        address: '',
        notes: '',
      });
    },
    onError: (err: any) => {
      setCreateError(err.response?.data?.detail || 'خطا در ثبت مشتری جدید');
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    createMutation.mutate({
      ...formData,
      status: 'New',
    });
  };

  const [isExporting, setIsExporting] = useState(false);

  // Handle Export Customers to Excel
  const handleExportCustomers = async () => {
    try {
      setIsExporting(true);
      const res = await reportsApi.exportCustomers();
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      downloadBlob(res.data, `customers_export_${dateStr}.csv`);
    } catch (err) {
      console.error('Failed to export customers:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const customers: Customer[] = data?.items || [];
  const totalPages = data?.pages || 1;
  const totalCount = data?.total || 0;

  return (
    <div className="space-y-6" dir="rtl">
      <PageHeader
        title="مدیریت مشتریان"
        subtitle={`مجموعاً ${totalCount} مشتری ثبت شده است`}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCustomers}
              disabled={isExporting}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xs transition-colors active:scale-95 disabled:opacity-50"
              title="دانلود فایل اکسل کامل مشتریان"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              )}
              <span>خروجی اکسل</span>
            </button>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              <span>ثبت مشتری جدید</span>
            </button>
          </div>
        }
      />

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="جستجوی نام، آیدی اینستاگرام، شماره تماس..."
            className="w-full sm:w-80"
          />

          {/* Status filter buttons */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {CUSTOMER_STATUSES.map((s) => (
              <button
                key={s.key}
                onClick={() => {
                  setSelectedStatus(s.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs rounded-xl font-medium whitespace-nowrap transition-colors ${
                  selectedStatus === s.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : customers.length === 0 ? (
          <div className="p-12">
            <EmptyState
              title="مشتری با این مشخصات یافت نشد"
              description="می‌توانید عبارت جستجو را تغییر دهید یا وضعیت دیگری را فیلتر کنید."
              action={
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  ثبت مشتری جدید
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">مشتری</th>
                  <th className="py-3 px-4">اطلاعات تماس</th>
                  <th className="py-3 px-4">وضعیت</th>
                  <th className="py-3 px-4">تعداد سفارش</th>
                  <th className="py-3 px-4">مجموع خرید</th>
                  <th className="py-3 px-4">آخرین سفارش</th>
                  <th className="py-3 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>
                        <span>{c.full_name}</span>
                        {c.city && (
                          <span className="text-[11px] text-slate-400 block font-normal mt-0.5">
                            {c.city}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div className="space-y-1">
                        {c.instagram_username && (
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <Instagram className="w-3.5 h-3.5 text-pink-500" />
                            <span dir="ltr">@{c.instagram_username}</span>
                          </div>
                        )}
                        {c.phone && (
                          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                            <Phone className="w-3 h-3" />
                            <span dir="ltr">{c.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={c.status} type="customer" />
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {c.total_orders} سفارش
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {formatCurrency(c.total_spent)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {formatDate(c.last_order_at)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Link
                        to={`/customers/${c.id}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="مشاهده پرونده مشتری"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              صفحه {page} از {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Customer Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">ثبت مشتری جدید</h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">نام کامل *</label>
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="مثال: زهرا احمدی"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">آیدی اینستاگرام</label>
                  <input
                    type="text"
                    value={formData.instagram_username}
                    onChange={(e) => setFormData({ ...formData, instagram_username: e.target.value })}
                    placeholder="zahra_style"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">شماره تماس</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="09123456789"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">شهر</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="تهران"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">ایمیل (اختیاری)</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="user@example.com"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">یادداشت داخلی</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="نکات خاص درباره مشتری (سایز، سلیقه و...)"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
                >
                  {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت مشتری'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
