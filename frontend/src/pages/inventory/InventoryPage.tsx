import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../../api/inventory';
import { InventoryItemRow } from '../../types';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { SearchInput } from '../../components/shared/SearchInput';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  Package,
  AlertTriangle,
  PlusCircle,
  Sliders,
  CheckCircle,
  XCircle,
  X,
  Boxes,
} from 'lucide-react';

export const InventoryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Restock modal state
  const [selectedVariant, setSelectedVariant] = useState<InventoryItemRow | null>(null);
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockNote, setRestockNote] = useState<string>('');
  const [isRestockOpen, setIsRestockOpen] = useState(false);

  // Adjust modal state
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustNote, setAdjustNote] = useState<string>('');
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);

  // Fetch inventory
  const { data, isLoading } = useQuery({
    queryKey: ['inventory', { lowStockOnly }],
    queryFn: async () => {
      const res = await inventoryApi.list({ low_stock_only: lowStockOnly });
      return res.data;
    },
  });

  // Restock mutation
  const restockMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVariant) return;
      return inventoryApi.restock(selectedVariant.variant_id, restockQty, restockNote);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsRestockOpen(false);
      setRestockQty(10);
      setRestockNote('');
      setSelectedVariant(null);
    },
  });

  // Adjust mutation
  const adjustMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVariant) return;
      return inventoryApi.adjust(selectedVariant.variant_id, adjustQty, adjustNote);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsAdjustOpen(false);
      setAdjustQty(0);
      setAdjustNote('');
      setSelectedVariant(null);
    },
  });

  const stats = data?.stats || {
    total_skus: 0,
    total_available: 0,
    low_stock: 0,
    out_of_stock: 0,
  };

  const rawItems: InventoryItemRow[] = data?.items || [];
  const filteredItems = rawItems.filter((item) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      item.product_name?.toLowerCase().includes(q) ||
      item.product_sku?.toLowerCase().includes(q) ||
      item.color?.toLowerCase().includes(q) ||
      item.size?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      <PageHeader
        title="انبارداری و مدیریت موجودی"
        subtitle="مدیریت لحظه‌ای موجودی کالاها، رزرو سفارشات و هشدارهای کسری موجودی"
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">کل تنوع‌های کالا (SKU)</span>
            <span className="text-2xl font-bold text-slate-800 mt-1 block">
              {stats.total_skus}
            </span>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">موجودی آماده فروش</span>
            <span className="text-2xl font-bold text-emerald-600 mt-1 block">
              {stats.total_available} عدد
            </span>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">کالاهای در آستانه اتمام</span>
            <span className="text-2xl font-bold text-amber-600 mt-1 block">
              {stats.low_stock}
            </span>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">کالاهای ناموجود</span>
            <span className="text-2xl font-bold text-rose-600 mt-1 block">
              {stats.out_of_stock}
            </span>
          </div>
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="جستجوی محصول، کد کالا، رنگ، سایز..."
          className="w-full sm:w-80"
        />

        <div className="flex items-center gap-2">
          <button
            onClick={() => setLowStockOnly(false)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors ${
              !lowStockOnly
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            همه اقلام
          </button>
          <button
            onClick={() => setLowStockOnly(true)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 ${
              lowStockOnly
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>فقط کسری موجودی ({stats.low_stock})</span>
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12">
            <EmptyState
              title="موردی در انبار یافت نشد"
              description="می‌توانید فیلترها را حذف کنید یا عبارت جستجو را تغییر دهید."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">کالا</th>
                  <th className="py-3 px-4">مشخصات (واریانت)</th>
                  <th className="py-3 px-4 text-center">کل موجودی</th>
                  <th className="py-3 px-4 text-center">رزرو شده</th>
                  <th className="py-3 px-4 text-center">موجود برای فروش</th>
                  <th className="py-3 px-4 text-center">فروخته شده</th>
                  <th className="py-3 px-4">وضعیت</th>
                  <th className="py-3 px-4 text-center">عملیات انبار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const status =
                    item.available <= 0
                      ? 'out_of_stock'
                      : item.available <= item.low_stock_threshold
                      ? 'low_stock'
                      : 'in_stock';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div>
                          <span>{item.product_name}</span>
                          <span className="text-[11px] text-slate-400 block font-normal mt-0.5">
                            کد: {item.product_sku}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <span className="font-medium text-slate-800">{item.color}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600">سایز {item.size}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-medium text-slate-700">
                        {item.total_stock}
                      </td>
                      <td className="py-3.5 px-4 text-center text-amber-600 font-medium">
                        {item.reserved}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                        <span
                          className={`px-2 py-0.5 rounded-lg ${
                            item.available <= 0
                              ? 'bg-rose-100 text-rose-800'
                              : item.available <= item.low_stock_threshold
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {item.available}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center text-slate-500">
                        {item.sold}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={status} type="inventory" />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedVariant(item);
                              setIsRestockOpen(true);
                            }}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>شارژ</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedVariant(item);
                              setIsAdjustOpen(true);
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>تنظیم</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Restock Modal */}
      {isRestockOpen && selectedVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">شارژ موجودی کالا</h3>
              <button onClick={() => setIsRestockOpen(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">{selectedVariant.product_name}</p>
              <p className="text-slate-400 mt-0.5">
                رنگ: {selectedVariant.color} - سایز: {selectedVariant.size}
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                restockMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  تعداد اضافه شونده *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  توضیحات (اختیاری)
                </label>
                <input
                  type="text"
                  value={restockNote}
                  onChange={(e) => setRestockNote(e.target.value)}
                  placeholder="مثال: فاکتور خرید پارت جدید"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRestockOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={restockMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
                >
                  {restockMutation.isPending ? 'در حال ثبت...' : 'افزایش موجودی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Modal */}
      {isAdjustOpen && selectedVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">تنظیم دستی موجودی</h3>
              <button onClick={() => setIsAdjustOpen(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">{selectedVariant.product_name}</p>
              <p className="text-slate-400 mt-0.5">
                موجودی فعلی انبار: {selectedVariant.total_stock} عدد
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                adjustMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  میزان تغییر (مثبت برای افزودن، منفی برای کسر) *
                </label>
                <input
                  type="number"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  placeholder="مثال: 5 یا -2"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  علت تغییر (اختیاری)
                </label>
                <input
                  type="text"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="مثال: انبارگردانی یا کالای معیوب"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjustOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={adjustMutation.isPending || adjustQty === 0}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
                >
                  {adjustMutation.isPending ? 'در حال ثبت...' : 'اعمال تغییر'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
