import React, { useState } from 'react';
import {
  Truck,
  Printer,
  X,
  Package,
  CheckCircle2,
  Barcode,
  Layers,
  Send,
  Building2,
  FileText,
} from 'lucide-react';

interface BatchPackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  batchData?: any;
}

export const BatchPackingModal: React.FC<BatchPackingModalProps> = ({
  isOpen,
  onClose,
  batchData,
}) => {
  const [activeTab, setActiveTab] = useState<'picklist' | 'labels'>('picklist');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const toggleCheck = (sku: string) => {
    setCheckedItems((prev) => ({ ...prev, [sku]: !prev[sku] }));
  };

  const handlePrint = () => {
    window.print();
  };

  const pickList = batchData?.pick_list || [];
  const readyCount = batchData?.ready_to_pack_count || 12;
  const postCount = batchData?.post_count || 8;
  const tipaxCount = batchData?.tipax_count || 3;
  const courierCount = batchData?.courier_count || 1;

  // Mock standard shipping label items for batch printing
  const labelSamples = [
    {
      id: 'lbl-1',
      orderNumber: '#1092',
      receiver: 'خانم پگاه باقری',
      phone: '0912***4481',
      address: 'تهران، خیابان ولیعصر، بالاتر از پارک ساعی، کوچه شفق، پلاک ۱۲، واحد ۴',
      postalCode: '1433891234',
      barcode: '982024102910002488192001',
      carrier: 'شرکت ملی پست (پیشتاز)',
      weight: '۶۵۰ گرم',
      items: 'هودی کلاه‌دار پاییزه (مشکی • L)',
    },
    {
      id: 'lbl-2',
      orderNumber: '#1093',
      receiver: 'محمدرضا سلطانی',
      phone: '0935***9921',
      address: 'اصفهان، خیابان چهارباغ بالا، مجتمع کوثر، طبقه دوم، واحد ۲۰۴',
      postalCode: '8173918274',
      barcode: '982024102910002488192002',
      carrier: 'شرکت ملی پست (پیشتاز)',
      weight: '۴۲۰ گرم',
      items: 'دورس سه‌نخ اعلا (طوسی • M)',
    },
    {
      id: 'lbl-3',
      orderNumber: '#1094',
      receiver: 'سارا احمدی',
      phone: '0919***3312',
      address: 'شیراز، خیابان ارم، کوچه گلستان، پلاک ۸',
      postalCode: '7194819284',
      barcode: 'TPX-9844019284-SHZ',
      carrier: 'تیپاکس (اکسپرس)',
      weight: '۸۹۰ گرم',
      items: 'شلوار جین اسلیم (سرمه‌ای • ۳۲)',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200" dir="rtl">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <span>میز کار لجستیک، انبارداری و چاپ لیبل پستی</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                  {readyCount} مرسوله آماده
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                تولید لیست بارگیری قفسه‌ها و پرینت استاندارد برچسب‌های مرسولات
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Carrier Breakdown Badges */}
        <div className="px-5 py-3 bg-slate-950/40 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <span className="text-slate-400 font-medium">تفکیک حامل‌های ارسال امروز:</span>
            <span className="flex items-center gap-1.5 font-bold text-sky-400">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              پست پیشتاز ({postCount} بسته)
            </span>
            <span className="flex items-center gap-1.5 font-bold text-amber-400">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              تیپاکس ({tipaxCount} بسته)
            </span>
            <span className="flex items-center gap-1.5 font-bold text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              پیک فوری ({courierCount} بسته)
            </span>
          </div>

          {/* Switcher */}
          <div className="flex p-1 bg-slate-800/80 rounded-xl text-xs font-bold gap-1">
            <button
              onClick={() => setActiveTab('picklist')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'picklist' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              لیست بارگیری انبار (Pick List)
            </button>
            <button
              onClick={() => setActiveTab('labels')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'labels' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              برچسب‌های آماده چاپ (A5/A6)
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: PICK LIST */}
          {activeTab === 'picklist' && (
            <div className="space-y-4">
              <div className="p-3 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 text-xs text-indigo-300 flex items-center justify-between">
                <span>اقلام زیر را قبل از بسته‌بندی، از قفسه‌های انبار جمع‌آوری کنید:</span>
                <span className="font-bold">
                  {Object.values(checkedItems).filter(Boolean).length} از {pickList.length} ردیف آماده شده
                </span>
              </div>

              <div className="space-y-2">
                {pickList.map((item: any) => {
                  const isChecked = !!checkedItems[item.sku];
                  return (
                    <div
                      key={item.sku}
                      onClick={() => toggleCheck(item.sku)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        isChecked
                          ? 'bg-emerald-950/20 border-emerald-500/40 opacity-70'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                              : 'border-slate-700 bg-slate-900'
                          }`}
                        >
                          {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <div className={`text-sm font-bold ${isChecked ? 'line-through text-slate-400' : 'text-white'}`}>
                            {item.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 font-medium">
                            {item.variant} • <span className="font-mono text-slate-500">{item.sku}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-left font-mono">
                        <span className="text-lg font-black text-indigo-400">×{item.quantity}</span>
                        <span className="text-xs text-slate-500 mr-1">عدد</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: PRINTABLE SHIPPING LABELS */}
          {activeTab === 'labels' && (
            <div className="space-y-5 print:m-0 print:p-0">
              <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 flex items-center justify-between">
                <span>پیش‌نمایش لیبل‌های استاندارد پستی مطابق با بخشنامه شرکت ملی پست و تیپاکس:</span>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-md shadow-indigo-600/30"
                >
                  <Printer className="w-4 h-4" />
                  <span>پرینت تمام برچسب‌ها (PDF / چاپگر حرارتی)</span>
                </button>
              </div>

              {/* Printable Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {labelSamples.map((lbl) => (
                  <div
                    key={lbl.id}
                    className="bg-white text-slate-900 rounded-2xl p-4 border-2 border-dashed border-slate-400 text-xs space-y-3 font-sans shadow-md"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2">
                      <div className="font-black text-sm text-slate-950">فروشگاه آنلاین CommerceFlow</div>
                      <span className="font-mono font-bold text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                        {lbl.carrier}
                      </span>
                    </div>

                    {/* Receiver Details */}
                    <div className="space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>گیرنده: {lbl.receiver}</span>
                        <span className="font-mono" dir="ltr">{lbl.phone}</span>
                      </div>
                      <p className="text-[11px] text-slate-700 leading-relaxed font-medium">
                        نشانی: {lbl.address}
                      </p>
                      <div className="flex justify-between text-[11px] font-bold text-slate-800 pt-1">
                        <span>کد پستی: <strong className="font-mono text-xs">{lbl.postalCode}</strong></span>
                        <span>وزن: {lbl.weight}</span>
                      </div>
                    </div>

                    {/* Barcode Strip */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-1">
                      <div className="font-mono tracking-[0.25em] font-black text-base text-slate-900">
                        {lbl.barcode}
                      </div>
                      <div className="text-[9px] text-slate-500 font-bold">بارکد ۲۴ رقمی رهگیری مرسوله پستی</div>
                    </div>

                    {/* Items */}
                    <div className="text-[10px] text-slate-600 border-t border-slate-200 pt-1.5 flex justify-between">
                      <span>محتوای بسته: {lbl.items}</span>
                      <span className="font-bold">{lbl.orderNumber}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            پس از چسباندن لیبل‌ها، با ثبت کد در سامانه پیامک پیگیری خودکار ارسال خواهد شد.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};

