export type CustomerStatus =
  | 'New'
  | 'Contacted'
  | 'Interested'
  | 'ProductSelected'
  | 'WaitingPayment'
  | 'Purchased'
  | 'RepeatCustomer'
  | 'VIP'
  | 'Inactive'
  | 'Lost';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'awaiting_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentStatus =
  | 'pending'
  | 'requested'
  | 'paid'
  | 'partial'
  | 'refunded'
  | 'expired';

export interface User {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  is_superuser: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: string;
  instagram_connected: boolean;
  instagram_username?: string;
  plan_expires_at?: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface Customer {
  id: string;
  workspace_id?: string;
  full_name: string;
  instagram_username?: string;
  telegram_username?: string;
  telegram_chat_id?: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
  postal_code?: string;
  status: CustomerStatus;
  notes?: string;
  total_orders: number;
  total_spent: string | number;
  avg_order_value: string | number;
  first_contact?: string;
  last_contact?: string;
  last_order_at?: string;
  created_at: string;
  tags?: Tag[];
}

export interface Conversation {
  id: string;
  workspace_id: string;
  customer_id: string;
  channel?: 'instagram' | 'telegram_bot' | 'telegram_userbot';
  telegram_chat_id?: string;
  status: string;
  priority: string;
  unread_count: number;
  last_message_at?: string;
  created_at: string;
  customer?: Customer;
  last_message?: string;
}

export interface TelegramConfig {
  bot_enabled: boolean;
  bot_token?: string;
  bot_username?: string;
  bot_title?: string;
  webhook_verified?: boolean;
  welcome_message?: string;
  catalog_enabled?: boolean;
  tracking_enabled?: boolean;
  userbot_enabled?: boolean;
  userbot_phone?: string;
  userbot_connected?: boolean;
  userbot_auto_reply?: boolean;
  userbot_welcome_message?: string;
}

export interface ProductVariant {
  id: string;
  product_id?: string;
  color?: string;
  size?: string;
  sku_suffix?: string;
  price_override?: string | number;
  inventory?: {
    total_stock: number;
    reserved: number;
    available: number;
    sold: number;
    low_stock_threshold: number;
  };
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  brand?: string;
  price: string | number;
  discount_price?: string | number;
  material?: string;
  season?: string;
  status: 'active' | 'draft' | 'archived';
  images?: string[];
  variant_count?: number;
  total_stock?: number;
  category?: Category;
  variants?: ProductVariant[];
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id?: string;
  product_count?: number;
}

export interface InventoryItemRow {
  id: string;
  variant_id: string;
  total_stock: number;
  reserved: number;
  available: number;
  sold: number;
  low_stock_threshold: number;
  color?: string;
  size?: string;
  sku_suffix?: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  variant_id?: string;
  product_snapshot?: {
    product_name?: string;
    product_sku?: string;
    color?: string;
    size?: string;
  };
  quantity: number;
  unit_price: string | number;
  subtotal: string | number;
}

export interface ReceiptOCRResult {
  extracted_reference?: string;
  extracted_amount?: number;
  expected_amount?: number;
  amount_difference?: number;
  currency_unit?: string;
  detected_bank?: string;
  destination_card?: string;
  transaction_date?: string;
  transaction_time?: string;
  match_status: 'matched' | 'amount_mismatch' | 'duplicate_fraud' | 'unclear';
  risk_level: 'safe' | 'warning' | 'critical';
  confidence_score: number;
  is_duplicate?: boolean;
  duplicate_order_number?: string;
  details?: string;
  raw_text_snippet?: string;
  analyzed_at?: string;
}

export interface Payment {
  id: string;
  amount: string | number;
  method: string;
  status: string;
  reference_number?: string;
  proof_image?: string;
  ocr_data?: ReceiptOCRResult;
  confirmed_at?: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal: string | number;
  discount_amount: string | number;
  shipping_fee: string | number;
  total: string | number;
  phone?: string;
  shipping_address?: Record<string, any>;
  notes?: string;
  tracking_code?: string;
  shipping_carrier?: string;
  paid_at?: string;
  shipped_at?: string;
  delivered_at?: string;
  created_at: string;
  customer?: {
    id: string;
    full_name: string;
    instagram_username?: string;
    phone?: string;
  };
  items?: OrderItem[];
  payments?: Payment[];
  item_count?: number;
}

export interface FollowUp {
  id: string;
  customer_id: string;
  reason: string;
  priority: 'low' | 'normal' | 'high';
  scheduled_at: string;
  status: 'pending' | 'completed' | 'cancelled' | 'snoozed';
  notes?: string;
  created_at: string;
  customer?: {
    id: string;
    full_name: string;
    instagram_username?: string;
  };
}

export interface DashboardKPI {
  revenue_today: number | string;
  revenue_week: number | string;
  revenue_month: number | string;
  total_orders: number;
  orders_awaiting_payment: number;
  orders_awaiting_shipment: number;
  new_customers: number;
  returning_customers: number;
  conversion_rate: number;
  avg_order_value: number | string;
}
