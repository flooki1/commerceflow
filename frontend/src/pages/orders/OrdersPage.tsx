import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../../api/orders';
import { Order, OrderStatus } from '../../types';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { SearchInput } from '../../components/shared/SearchInput';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatCurrency, formatDateTime, downloadBlob } from '../../lib/utils';
import { reportsApi } from '../../api/settings';
import { PostalLabelModal } from './PostalLabelModal';
import { TrackingDispatchModal } from './TrackingDispatchModal';
import { AbandonedCartsModal } from './AbandonedCartsModal';
import {
  ShoppingBag,
  Eye,
  ChevronRight,
  ChevronLeft,
  User,
  Plus,
  Printer,
  CheckSquare,
  Square,
  PackageCheck,
  CheckCircle2,
  X,
  FileSpreadsheet,
  Loader2,
  Package,
  ShoppingCart,
  Send,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const ORDER_STATUS_TABS: { key: string; label: string }[] = [
  { key: '', label: 'همه سفارش‌ها' },
  { key: 'new', label: 'ثبت جدید' },
  { key: 'awaiting_payment', label: 'در انتظار پرداخت' },
  { key: 'paid', label: 'پرداخت شده' },
  { key: 'processing', label: 'در حال بسته‌بندی' },
  { key: 'shipped', label: 'ارسال شده' },
  { key: 'delivered', label: 'تحویل داده شده' },
  { key: 'cancelled', label: 'لغو شده' },
];

export const OrdersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);

  // Selection for bulk actions & postal printing
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isPostalModalOpen, setIsPostalModalOpen] = useState(false);
  const [modalOrders, setModalOrders] = useState<Order[]>([]);

  // Tracking & Abandoned Carts modals
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [trackingModalOrder, setTrackingModalOrder] = useState<Order | null>(null);
  const [isAbandonedModalOpen, setIsAbandonedModalOpen] = useState(false);

  // Fetch orders
  const { data, isLoading } = useQuery({
    queryKey: ['orders', { page, search, status: selectedStatus }],
    queryFn: async () => {
      const res = await ordersApi.list({
        page,
        size: 15,
        search: search || undefined,
        status: selectedStatus || undefined,
      });
      return res.data;
    },
  });

  const orders: Order[] = data?.items || [];
  const totalPages = data?.pages || 1;
  const totalCount = data?.total || 0;

  // Toggle selection
  const handleToggleSelectAll = () => {
    if (selectedOrderIds.length === orders.length && orders.length > 0) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(orders.map((o) => o.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Postal Label for Selected Orders (Bulk)
  const handleOpenBulkPrint = () => {
    const selected = orders.filter((o) => selectedOrderIds.includes(o.id));
    if (selected.length === 0) return;
    setModalOrders(selected);
    setIsPostalModalOpen(true);
  };

  const [isExporting, setIsExporting] = useState(false);

  // Handle Export Orders to Excel
  const handleExportOrders = async () => {
    try {
      setIsExporting(true);
      const res = await reportsApi.exportOrders();
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      downloadBlob(res.data, `orders_export_${dateStr}.csv`);
    } catch (err) {
      console.error('Failed to export orders:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Open Postal Label for a single order
  const handleOpenSinglePrint = (order: Order) => {
    setModalOrders([order]);
    setIsPostalModalOpen(true);
  };

  return (
    <div className="space-y-6 pb-20 relative" dir="rtl">
      <PageHeader
        title="مدیریت سفارش‌ها"
        subtitle={`مجموعاً ${totalCount} سفارش در سیستم ثبت است`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsAbandonedModalOpen(true)}
              className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs transition-all active:scale-95"
              title="بازیابی سبدهای خرید رها شده با کوپن تخفیف"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>بازیابی سبدهای رها شده</span>
            </button>

            <button
              onClick={() => {
                setTrackingModalOrder(null);
                setIsTrackingModalOpen(true);
              }}
              className="flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs transition-all active:scale-95"
              title="ثبت گروهی کدهای رهگیری و ارسال به تلگرام و پیامک خریداران"
            >
              <Package className="w-4 h-4" />
              <span>ارسال کدهای رهگیری پستی</span>
            </button>

            <button
              onClick={handleExportOrders}
              disabled={isExporting}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xs transition-colors active:scale-95 disabled:opacity-50"
              title="دانلود فایل اکسل کامل سفارشات"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              )}
              <span>خروجی اکسل</span>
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
            placeholder="جستجوی شماره سفارش (CF-...)"
            className="w-full sm:w-80"
          />

          {/* Quick Ready to Ship Button & Status filter tabs */}
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <button
              onClick={() => {
                setSelectedStatus('paid');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                selectedStatus === 'paid'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>آماده ارسال و چاپ (پرداخت‌شده)</span>
            </button>

            {ORDER_STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setSelectedStatus(tab.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs rounded-xl font-medium whitespace-nowrap transition-colors ${
                  selectedStatus === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12">
            <EmptyState
              title="سفارشی با این مشخصات یافت نشد"
              description="می‌توانید وضعیت دیگری را فیلتر کنید یا جستجو را خالی کنید."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold select-none">
                  {/* Bulk Checkbox Column */}
                  <th className="py-3 px-4 w-10 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="text-slate-400 hover:text-indigo-600 transition-colors focus:outline-none"
                      title="انتخاب همه سفارش‌های این صفحه"
                    >
                      {selectedOrderIds.length === orders.length && orders.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">شماره سفارش</th>
                  <th className="py-3 px-4">مشتری</th>
                  <th className="py-3 px-4">وضعیت سفارش</th>
                  <th className="py-3 px-4">وضعیت پرداخت</th>
                  <th className="py-3 px-4 text-center">تعداد اقلام</th>
                  <th className="py-3 px-4">مبلغ نهایی</th>
                  <th className="py-3 px-4">تاریخ ثبت</th>
                  <th className="py-3 px-4 text-center">اقدامات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const isSelected = selectedOrderIds.includes(o.id);
                  return (
                    <tr
                      key={o.id}
                      className={`transition-colors ${
                        isSelected ? 'bg-indigo-50/40' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectRow(o.id)}
                          className="text-slate-400 hover:text-indigo-600 transition-colors focus:outline-none"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-indigo-700">
                        <Link to={`/orders/${o.id}`} className="hover:underline" dir="ltr">
                          {o.order_number}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-slate-800 font-medium">
                        <div>
                          <span>{o.customer?.full_name || 'مشتری نامشخص'}</span>
                          {o.customer?.phone && (
                            <span className="text-[11px] text-slate-400 block font-normal" dir="ltr">
                              {o.customer.phone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={o.status} type="order" />
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            o.payment_status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : o.payment_status === 'requested'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {o.payment_status === 'paid'
                            ? 'پرداخت شده'
                            : o.payment_status === 'requested'
                            ? 'فاکتور صادر شده'
                            : 'در انتظار پرداخت'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-medium text-slate-600">
                        {o.item_count || o.items?.length || 1} قلم
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {formatCurrency(o.total)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {formatDateTime(o.created_at)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {/* Dispatch Postal Tracking */}
                          <button
                            type="button"
                            onClick={() => {
                              setTrackingModalOrder(o);
                              setIsTrackingModalOpen(true);
                            }}
                            className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                            title={o.tracking_code ? `کد رهگیری: ${o.tracking_code}` : 'ثبت و ارسال کد رهگیری پستی (پیامک + تلگرام)'}
                          >
                            <Package className={`w-4 h-4 ${o.tracking_code ? 'text-emerald-600' : ''}`} />
                          </button>
                          {/* Print Postal Label for this order */}
                          <button
                            type="button"
                            onClick={() => handleOpenSinglePrint(o)}
                            className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="چاپ برچسب پستی مرسوله"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {/* View details */}
                          <Link
                            to={`/orders/${o.id}`}
                            className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="مشاهده فاکتور و وضعیت"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {/* Floating Bulk Actions Bar (Appears when >= 1 orders selected) */}
      {selectedOrderIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-xl border border-slate-700 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs">
              {selectedOrderIds.length}
            </span>
            <span>سفارش انتخاب شده</span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          {/* Bulk Print Button */}
          <button
            type="button"
            onClick={handleOpenBulkPrint}
            className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/25 flex items-center gap-2 transition-all active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ برچسب پستی دسته‌جمعی ({selectedOrderIds.length})</span>
          </button>

          {/* Deselect Button */}
          <button
            type="button"
            onClick={() => setSelectedOrderIds([])}
            className="p-1.5 text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-slate-800"
            title="انصراف از انتخاب"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Postal Label Printing Modal */}
      <PostalLabelModal
        isOpen={isPostalModalOpen}
        onClose={() => setIsPostalModalOpen(false)}
        orders={modalOrders}
        onStatusUpdated={() => {
          queryClient.invalidateQueries({ queryKey: ['orders'] });
        }}
      />

      {/* Postal Tracking Dispatcher Modal */}
      <TrackingDispatchModal
        isOpen={isTrackingModalOpen}
        onClose={() => {
          setIsTrackingModalOpen(false);
          setTrackingModalOrder(null);
        }}
        singleOrder={trackingModalOrder}
      />

      {/* Abandoned Carts Recovery Modal */}
      <AbandonedCartsModal
        isOpen={isAbandonedModalOpen}
        onClose={() => setIsAbandonedModalOpen(false)}
      />
    </div>
  );
};
