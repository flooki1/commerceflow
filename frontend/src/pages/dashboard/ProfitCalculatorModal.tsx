import React, { useState } from 'react';
import { Calculator, X, Percent, DollarSign, Package, Truck, CreditCard, Sparkles, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

interface ProfitCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfitCalculatorModal: React.FC<ProfitCalculatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [costPrice, setCostPrice] = useState<number>(220000); // 220,000 Tomans
  const [sellingPrice, setSellingPrice] = useState<number>(450000); // 450,000 Tomans
  const [packagingCost, setPackagingCost] = useState<number>(20000); // Box, bubblewrap
  const [shippingCost, setShippingCost] = useState<number>(35000); // Post/Courier
  const [shippingChargedToCustomer, setShippingChargedToCustomer] = useState<number>(35000);
  const [fixedMonthlyOverhead, setFixedMonthlyOverhead] = useState<number>(15000000); // 15M / month

  if (!isOpen) return null;

  // Calculations
  const effectiveShippingDiff = Math.max(0, shippingCost - shippingChargedToCustomer);
  // Shaparak payment gateway fee (1% capped at 4,000 tomans)
  const gatewayFee = Math.min(4000, Math.round(sellingPrice * 0.01));
  const totalUnitCost = costPrice + packagingCost + effectiveShippingDiff + gatewayFee;
  const netUnitProfit = sellingPrice - totalUnitCost;
  const profitMarginPercent = sellingPrice > 0 ? ((netUnitProfit / sellingPrice) * 100).toFixed(1) : '0';
  const markupPercent = costPrice > 0 ? (((sellingPrice - costPrice) / costPrice) * 100).toFixed(1) : '0';
  const breakEvenUnits = netUnitProfit > 0 ? Math.ceil(fixedMonthlyOverhead / netUnitProfit) : 0;

  // Margin Health Classification
  const marginNum = parseFloat(profitMarginPercent);
  const isHealthy = marginNum >= 35;
  const isModerate = marginNum >= 20 && marginNum < 35;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">ماشین‌حساب سود و قیمت‌گذاری کالا</h2>
              <p className="text-xs text-slate-500 font-medium">
                محاسبه بلادرنگ سود خالص، مارک‌آپ و نقطه سربه‌سر فروش
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-5 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              قیمت خرید / تولید عمده کالا (تومان):
            </label>
            <input
              type="number"
              value={costPrice}
              onChange={(e) => setCostPrice(Number(e.target.value) || 0)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              قیمت فروش به مشتری (تومان):
            </label>
            <input
              type="number"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(Number(e.target.value) || 0)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              هزینه کارتن و بسته‌بندی (تومان):
            </label>
            <input
              type="number"
              value={packagingCost}
              onChange={(e) => setPackagingCost(Number(e.target.value) || 0)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              هزینه واقعی پست و ارسال (تومان):
            </label>
            <input
              type="number"
              value={shippingCost}
              onChange={(e) => setShippingCost(Number(e.target.value) || 0)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              مبلغ کرایه دریافت شده از خریدار:
            </label>
            <input
              type="number"
              value={shippingChargedToCustomer}
              onChange={(e) => setShippingChargedToCustomer(Number(e.target.value) || 0)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              کارمزد درگاه شاپرک (۱٪ سقف ۴ هزار):
            </label>
            <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-600">
              {formatCurrency(gatewayFee)}
            </div>
          </div>
        </div>

        {/* Results Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">سود خالص نقدی از هر عدد:</span>
            <span className="text-lg font-black text-indigo-700">{formatCurrency(netUnitProfit)}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1 border-t border-indigo-100">
            <div className="p-2 bg-white rounded-xl shadow-xs">
              <span className="text-[10px] text-slate-400 block">حاشیه سود خالص:</span>
              <strong className={`text-sm font-black ${isHealthy ? 'text-emerald-600' : isModerate ? 'text-indigo-600' : 'text-rose-600'}`}>
                {profitMarginPercent}٪
              </strong>
            </div>

            <div className="p-2 bg-white rounded-xl shadow-xs">
              <span className="text-[10px] text-slate-400 block">ضریب سود (Markup):</span>
              <strong className="text-sm font-black text-slate-800">
                +{markupPercent}٪
              </strong>
            </div>

            <div className="p-2 bg-white rounded-xl shadow-xs">
              <span className="text-[10px] text-slate-400 block">نقطه سربه‌سر ماهانه:</span>
              <strong className="text-sm font-black text-purple-700">
                {breakEvenUnits} عدد فروش
              </strong>
            </div>
          </div>

          <div className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5 pt-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              {isHealthy
                ? 'ارزیابی هوشمند: حاشیه سود بالای ۳۵٪ فوق‌العاده است و توان تخفیف‌گذاری در کمپین‌ها را می‌دهد.'
                : isModerate
                ? 'ارزیابی هوشمند: حاشیه سود در محدوده معقول است. با فروش پکیجی می‌توانید سودآوری را تقویت کنید.'
                : 'هشدار: حاشیه سود کمتر از ۲۰٪ در مواجهه با هزینه‌های مرجوعی آسیب‌پذیر است.'}
            </span>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            بستن ماشین‌حساب
          </button>
        </div>
      </div>
    </div>
  );
};

