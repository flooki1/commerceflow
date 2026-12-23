import React, { useState, useEffect } from 'react';
import {
  Printer,
  X,
  Settings2,
  Package,
  Layers,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  MapPin,
  Phone,
  Instagram,
  Sparkles,
} from 'lucide-react';
import { Order } from '../../types';
import { BarcodeGenerator } from '../../components/shared/BarcodeGenerator';
import { ordersApi } from '../../api/orders';

interface PostalLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  onStatusUpdated?: () => void;
}

type PrintLayout = 'thermal' | 'a4_grid' | 'a5';

interface SenderInfo {
  shopName: string;
  instagram: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
}

const DEFAULT_SENDER: SenderInfo = {
  shopName: '',
  instagram: '',
  phone: '',
  province: '',
  city: '',
  address: '',
  postalCode: '',
};

export const PostalLabelModal: React.FC<PostalLabelModalProps> = ({
  isOpen,
  onClose,
  orders,
  onStatusUpdated,
}) => {
  const [layout, setLayout] = useState<PrintLayout>('thermal');
  const [showChecklist, setShowChecklist] = useState<boolean>(true);
  const [showPostalBarcode, setShowPostalBarcode] = useState<boolean>(true);
  const [isEditingSender, setIsEditingSender] = useState<boolean>(false);
  const [activePreviewIndex, setActivePreviewIndex] = useState<number>(0);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [statusUpdatedSuccess, setStatusUpdatedSuccess] = useState<boolean>(false);

  // Load / Save Sender Config from localStorage
  const [sender, setSender] = useState<SenderInfo>(() => {
    try {
      const saved = localStorage.getItem('cf_sender_info');
      return saved ? JSON.parse(saved) : DEFAULT_SENDER;
    } catch {
      return DEFAULT_SENDER;
    }
  });

  const handleSaveSender = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('cf_sender_info', JSON.stringify(sender));
    setIsEditingSender(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleBulkMarkAsProcessing = async () => {
    if (!orders.length) return;
    setIsUpdatingStatus(true);
    try {
      const orderIds = orders.map((o) => o.id);
      await ordersApi.bulkStatus(orderIds, 'processing', 'شرکت ملی پست', 'تغییر وضعیت خودکار پس از چاپ برچسب پستی');
      setStatusUpdatedSuccess(true);
      if (onStatusUpdated) onStatusUpdated();
      setTimeout(() => setStatusUpdatedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update status', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleBulkMarkAsShipped = async () => {
    if (!orders.length) return;
    setIsUpdatingStatus(true);
    try {
      const orderIds = orders.map((o) => o.id);
      await ordersApi.bulkStatus(orderIds, 'shipped', 'شرکت ملی پست', 'تحویل مرسولات به باجه پست');
      setStatusUpdatedSuccess(true);
      if (onStatusUpdated) onStatusUpdated();
      setTimeout(() => setStatusUpdatedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update status', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (!isOpen || orders.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md overflow-y-auto" dir="rtl">
      {/* Modal Container */}
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/25">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <span>چاپ برچسب استاندارد شرکت ملی پست</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">
                  {orders.length} مرسوله
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                قالب رسمی و مصوب باجه‌های پستی کشور همراه با بارکد دوبعدی رهگیری و کدپستی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/25 flex items-center gap-2 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>ارسال به پرینتر ({orders.length} برچسب)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toolbar & Settings Controls */}
        <div className="p-4 border-b border-slate-200 bg-white grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs shrink-0">
          {/* Format Selector */}
          <div className="md:col-span-5 flex items-center gap-2">
            <span className="font-bold text-slate-700 shrink-0">قطع چاپ:</span>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl w-full">
              <button
                type="button"
                onClick={() => setLayout('thermal')}
                className={`py-1.5 px-2 rounded-lg font-bold text-center transition-all ${
                  layout === 'thermal'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                حرارتی ۱۰×۱۵
              </button>
              <button
                type="button"
                onClick={() => setLayout('a4_grid')}
                className={`py-1.5 px-2 rounded-lg font-bold text-center transition-all ${
                  layout === 'a4_grid'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                برگه A4 (چهارتایی)
              </button>
              <button
                type="button"
                onClick={() => setLayout('a5')}
                className={`py-1.5 px-2 rounded-lg font-bold text-center transition-all ${
                  layout === 'a5'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                تک برگه A5
              </button>
            </div>
          </div>

          {/* Options Checkboxes */}
          <div className="md:col-span-4 flex items-center gap-4 text-[11px] font-semibold text-slate-700">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showChecklist}
                onChange={(e) => setShowChecklist(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 accent-indigo-600"
              />
              <span>چک‌لیست اقلام انبار</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showPostalBarcode}
                onChange={(e) => setShowPostalBarcode(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 accent-indigo-600"
              />
              <span>بارکد کد پستی</span>
            </label>
          </div>

          {/* Edit Sender Toggle */}
          <div className="md:col-span-3 flex justify-end">
            <button
              type="button"
              onClick={() => setIsEditingSender(!isEditingSender)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isEditingSender ? 'بستن تنظیمات فرستنده' : 'تنظیم مشخصات فرستنده'}</span>
            </button>
          </div>
        </div>

        {/* Sender Edit Drawer / Panel */}
        {isEditingSender && (
          <form onSubmit={handleSaveSender} className="p-4 bg-indigo-50/60 border-b border-indigo-100 space-y-3 shrink-0 text-xs">
            <div className="flex items-center justify-between font-bold text-indigo-950">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-indigo-600" />
                تنظیم اطلاعات مبدا و فرستنده (در حافظه مرورگر ذخیره می‌شود):
              </span>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg font-bold shadow-sm hover:bg-indigo-700 transition-colors"
              >
                ذخیره اطلاعات فرستنده
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">نام فروشگاه / برند:</label>
                <input
                  type="text"
                  value={sender.shopName}
                  onChange={(e) => setSender({ ...sender, shopName: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">آیدی اینستاگرام:</label>
                <input
                  type="text"
                  value={sender.instagram}
                  onChange={(e) => setSender({ ...sender, instagram: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">شماره تماس پشتیبانی:</label>
                <input
                  type="text"
                  value={sender.phone}
                  onChange={(e) => setSender({ ...sender, phone: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">استان و شهر مبدا:</label>
                <input
                  type="text"
                  value={`${sender.province} - ${sender.city}`}
                  onChange={(e) => {
                    const parts = e.target.value.split('-');
                    setSender({ ...sender, province: parts[0]?.trim() || '', city: parts[1]?.trim() || '' });
                  }}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">کد پستی ۱۰ رقمی فرستنده:</label>
                <input
                  type="text"
                  value={sender.postalCode}
                  onChange={(e) => setSender({ ...sender, postalCode: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">آدرس دقیق پستی مبدا:</label>
                <input
                  type="text"
                  value={sender.address}
                  onChange={(e) => setSender({ ...sender, address: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>
          </form>
        )}

        {/* Scrollable Labels View Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70 space-y-6">
          {/* Multiple Orders Pagination / Switcher Header */}
          {orders.length > 1 && (
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 text-xs no-print">
              <span className="font-bold text-slate-700">
                مشاهده پیش‌نمایش تکی برچسب‌ها ({activePreviewIndex + 1} از {orders.length}):
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activePreviewIndex <= 0}
                  onClick={() => setActivePreviewIndex((prev) => Math.max(0, prev - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="font-mono font-bold text-indigo-700 px-2">
                  {orders[activePreviewIndex]?.order_number}
                </span>
                <button
                  type="button"
                  disabled={activePreviewIndex >= orders.length - 1}
                  onClick={() => setActivePreviewIndex((prev) => Math.min(orders.length - 1, prev + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Printable Labels Container */}
          <div
            id="all-printable-postal-labels"
            className={
              layout === 'a4_grid'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'space-y-6 max-w-xl mx-auto'
            }
          >
            {orders.map((order, orderIdx) => {
              const trackingCode = order.tracking_code || `IRPOST-${order.order_number}`;
              const recipientAddress = order.shipping_address?.address || 'ثبت نشده در فاکتور';
              const recipientCity = order.shipping_address?.city || order.shipping_address?.province || 'تهران';
              const recipientPostalCode = order.shipping_address?.postal_code || '';
              const recipientPhone = order.phone || order.customer?.phone || '۰۹xxxxxxxxx';
              const recipientName = order.customer?.full_name || 'مشتری گرامی';

              return (
                <div
                  key={order.id}
                  className="postal-label-card bg-white border-2 border-black rounded-xl p-4 sm:p-5 text-black space-y-3 font-sans shadow-md select-none relative"
                  style={{
                    pageBreakAfter: layout === 'thermal' ? 'always' : 'auto',
                    boxSizing: 'border-box',
                  }}
                >
                  {/* Top Bar: Official Post Header & Barcode */}
                  <div className="flex items-center justify-between border-b-2 border-black pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 border-2 border-black rounded-lg flex flex-col items-center justify-center font-black text-xs bg-yellow-300">
                        <span className="text-[14px] leading-none">پست</span>
                        <span className="text-[8px] font-mono leading-none">POST</span>
                      </div>
                      <div>
                        <h3 className="font-black text-sm tracking-tight">شرکت ملی پست جمهوری اسلامی ایران</h3>
                        <p className="text-[10px] text-slate-700 font-bold">سرویس پیشتاز تجاری • مرسوله فروشگاه اینترنتی</p>
                      </div>
                    </div>

                    <div className="text-left font-mono">
                      <span className="px-2 py-0.5 border border-black rounded text-[10px] font-black uppercase bg-slate-100">
                        سفارش: {order.order_number}
                      </span>
                    </div>
                  </div>

                  {/* Main Tracking Barcode */}
                  <div className="text-center py-1 bg-slate-50 border border-black rounded-lg">
                    <BarcodeGenerator
                      value={trackingCode}
                      height={42}
                      width={1.6}
                      textClassName="text-[11px] font-mono font-black text-black tracking-widest block"
                    />
                  </div>

                  {/* Sender & Recipient Two-Column Box */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* Sender Box */}
                    <div className="border border-black p-2.5 rounded-lg space-y-1 bg-slate-50/50">
                      <span className="font-black text-[11px] block border-b border-black/40 pb-1 text-slate-800">
                        فرستنده (فروشگاه):
                      </span>
                      <p className="font-black text-xs text-black">{sender.shopName}</p>
                      <p className="text-[11px] text-slate-800 leading-snug">
                        {sender.province} - {sender.city}، {sender.address}
                      </p>
                      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-700">
                        <span>تلفن: {sender.phone}</span>
                        <span className="font-mono font-bold" dir="ltr">کدپستی: {sender.postalCode}</span>
                      </div>
                    </div>

                    {/* Recipient Box (Prominent) */}
                    <div className="border-2 border-black p-2.5 rounded-lg space-y-1.5 bg-yellow-50/40">
                      <span className="font-black text-[11px] block border-b border-black/60 pb-1 text-indigo-900">
                        گیرنده (مشتری):
                      </span>
                      <p className="font-black text-sm text-black">{recipientName}</p>
                      <p className="text-[12px] font-bold text-black leading-snug">
                        {recipientCity} - {recipientAddress}
                      </p>
                      <div className="flex items-center justify-between pt-1 text-[11px] font-black text-black">
                        <span>تلفن: {recipientPhone}</span>
                        <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-black" dir="ltr">
                          کدپستی: {recipientPostalCode}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Postal Code Barcode (Optional) */}
                  {showPostalBarcode && recipientPostalCode && (
                    <div className="flex items-center justify-between px-3 py-1 border border-black/40 rounded-md bg-white">
                      <span className="text-[10px] font-bold text-slate-600">بارکد کد پستی مقصد:</span>
                      <BarcodeGenerator
                        value={recipientPostalCode.replace(/[^\d]/g, '')}
                        height={24}
                        width={1.2}
                        displayValue={false}
                      />
                      <span className="text-[11px] font-mono font-bold text-black" dir="ltr">
                        {recipientPostalCode}
                      </span>
                    </div>
                  )}

                  {/* Order Items Packing Checklist */}
                  {showChecklist && (
                    <div className="border border-black rounded-lg overflow-hidden">
                      <div className="bg-slate-100 px-2.5 py-1 text-[10px] font-black border-b border-black flex justify-between">
                        <span>محتویات مرسوله (چک‌لیست بسته‌بندی انبار)</span>
                        <span>تعداد اقلام: {order.items?.length || 1}</span>
                      </div>
                      <table className="w-full text-right text-[10px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-300 text-slate-700">
                            <th className="py-0.5 px-2">#</th>
                            <th className="py-0.5 px-2">کالا</th>
                            <th className="py-0.5 px-2">رنگ / سایز</th>
                            <th className="py-0.5 px-2 text-center">تعداد</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(order.items || []).map((item: any, idx: number) => (
                            <tr key={item.id || idx}>
                              <td className="py-1 px-2 text-slate-500">{idx + 1}</td>
                              <td className="py-1 px-2 font-bold text-black">
                                {item.product_snapshot?.product_name || 'کالای سفارشی'}
                              </td>
                              <td className="py-1 px-2 text-slate-800">
                                {item.product_snapshot?.color || '-'} / {item.product_snapshot?.size || '-'}
                              </td>
                              <td className="py-1 px-2 text-center font-black text-black">
                                {item.quantity} عدد
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Footer & Notice */}
                  <div className="flex items-center justify-between text-[9px] text-slate-700 pt-1 border-t border-black/40">
                    <span>موزع موظف است بسته را با اخذ امضا به آدرس مندرج تحویل نماید.</span>
                    <span className="font-bold">سامانه اتوماسیون CommerceFlow</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBulkMarkAsProcessing}
              disabled={isUpdatingStatus}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-50 rounded-xl text-xs font-bold border border-slate-200 flex items-center gap-1.5 transition-all"
            >
              <Package className="w-4 h-4 text-indigo-600" />
              <span>
                {isUpdatingStatus ? 'در حال ثبت...' : `«در حال بسته‌بندی» (${orders.length})`}
              </span>
            </button>
            <button
              type="button"
              onClick={handleBulkMarkAsShipped}
              disabled={isUpdatingStatus}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isUpdatingStatus ? 'در حال ثبت...' : `«ارسال شده با پست» (${orders.length})`}
              </span>
            </button>
            {statusUpdatedSuccess && (
              <span className="text-xs text-emerald-600 font-bold animate-in fade-in">
                ✓ وضعیت سفارش‌ها به‌روزرسانی شد!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              انصراف و بستن
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/25 flex items-center gap-2 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>پرینت {orders.length} برچسب</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scoped Clean Print CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #all-printable-postal-labels, #all-printable-postal-labels * {
            visibility: visible !important;
          }
          #all-printable-postal-labels {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          .postal-label-card {
            border: 2px solid black !important;
            box-shadow: none !important;
            margin-bottom: 20px !important;
            page-break-inside: avoid !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};
