import React from 'react';

interface StatusBadgeProps {
  status: string;
  type?: 'customer' | 'order' | 'payment' | 'inventory';
}

const statusConfig: Record<string, { label: string; className: string }> = {
  // Customer statuses
  New: { label: 'جدید', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  Contacted: { label: 'تماس اولیه', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  Interested: { label: 'علاقه‌مند', className: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  ProductSelected: { label: 'انتخاب محصول', className: 'bg-teal-100 text-teal-800 border-teal-200' },
  WaitingPayment: { label: 'در انتظار پرداخت', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  Purchased: { label: 'خریدار', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  RepeatCustomer: { label: 'مشتری وفادار', className: 'bg-purple-100 text-purple-800 border-purple-200' },
  VIP: { label: 'مشتری ویژه (VIP)', className: 'bg-yellow-100 text-yellow-900 border-yellow-300 font-bold' },
  Inactive: { label: 'غیرفعال', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  Lost: { label: 'از دست رفته', className: 'bg-rose-100 text-rose-800 border-rose-200' },

  // Order statuses
  new: { label: 'ثبت جدید', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  confirmed: { label: 'تأیید شده', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  awaiting_payment: { label: 'در انتظار پرداخت', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  paid: { label: 'پرداخت شده', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  processing: { label: 'آماده‌سازی', className: 'bg-purple-100 text-purple-800 border-purple-200' },
  shipped: { label: 'ارسال شده', className: 'bg-blue-100 text-blue-900 border-blue-300' },
  delivered: { label: 'تحویل مشتری', className: 'bg-teal-100 text-teal-800 border-teal-200' },
  cancelled: { label: 'لغو شده', className: 'bg-rose-100 text-rose-800 border-rose-200' },
  returned: { label: 'مرجوع شده', className: 'bg-orange-100 text-orange-800 border-orange-200' },

  // Payment statuses
  pending: { label: 'در انتظار', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  requested: { label: 'فاکتور ارسال شده', className: 'bg-blue-100 text-blue-800 border-blue-200' },

  // Inventory
  in_stock: { label: 'موجود', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  low_stock: { label: 'موجودی کم', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  out_of_stock: { label: 'ناموجود', className: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const config = statusConfig[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.className}`}
    >
      {config.label}
    </span>
  );
};
