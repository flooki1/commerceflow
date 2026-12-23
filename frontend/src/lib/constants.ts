export const ORDER_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  new: { label: 'جدید', color: 'blue' },
  confirmed: { label: 'تأیید شده', color: 'indigo' },
  awaiting_payment: { label: 'در انتظار پرداخت', color: 'amber' },
  paid: { label: 'پرداخت شده', color: 'green' },
  processing: { label: 'در حال پردازش', color: 'purple' },
  shipped: { label: 'ارسال شده', color: 'cyan' },
  delivered: { label: 'تحویل شده', color: 'emerald' },
  cancelled: { label: 'لغو شده', color: 'red' },
  returned: { label: 'مرجوع شده', color: 'orange' },
};

export const CUSTOMER_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  New: { label: 'جدید', color: 'blue' },
  Contacted: { label: 'تماس گرفته شده', color: 'indigo' },
  Interested: { label: 'علاقه‌مند', color: 'purple' },
  ProductSelected: { label: 'محصول انتخاب شده', color: 'cyan' },
  WaitingPayment: { label: 'در انتظار پرداخت', color: 'amber' },
  Purchased: { label: 'خرید انجام شده', color: 'emerald' },
  RepeatCustomer: { label: 'مشتری ثابت', color: 'green' },
  VIP: { label: 'ویژه', color: 'yellow' },
  Inactive: { label: 'غیرفعال', color: 'slate' },
  Lost: { label: 'از دست رفته', color: 'red' },
};
