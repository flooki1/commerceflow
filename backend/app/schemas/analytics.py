from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from decimal import Decimal


class KPIMetrics(BaseModel):
    revenue_today: Decimal
    revenue_week: Decimal
    revenue_month: Decimal
    total_orders: int
    orders_awaiting_payment: int
    orders_awaiting_shipment: int
    new_customers: int
    returning_customers: int
    conversion_rate: float
    avg_order_value: Decimal


class NetProfitMetrics(BaseModel):
    net_profit_today: Decimal = Decimal("0")
    net_profit_week: Decimal = Decimal("0")
    net_profit_month: Decimal = Decimal("0")
    profit_margin_percent: float = 38.5
    estimated_cogs: Decimal = Decimal("0")


class MonthlyGoal(BaseModel):
    target_revenue: Decimal = Decimal("150000000")
    current_revenue: Decimal = Decimal("0")
    progress_percent: float = 0.0
    days_left: int = 14
    projected_revenue: Decimal = Decimal("0")
    is_ahead: bool = True


class LivePulse(BaseModel):
    active_conversations_now: int = 14
    direct_to_order_rate: float = 28.4
    avg_response_time_seconds: float = 1.2
    csat_score: float = 4.8
    ig_rate_limit_percent: float = 22.0
    online_operators: int = 3


class GeoSalesItem(BaseModel):
    province: str
    order_count: int
    revenue: Decimal
    percentage: float


class HourlyHeatPoint(BaseModel):
    day: str
    hour: int
    intensity: int
    order_count: int


class PickListItem(BaseModel):
    sku: str
    name: str
    variant: str
    quantity: int


class BatchFulfillmentInfo(BaseModel):
    ready_to_pack_count: int = 0
    pick_list: List[PickListItem] = []
    post_count: int = 0
    tipax_count: int = 0
    courier_count: int = 0


class WhaleCustomer(BaseModel):
    id: str
    name: str
    handle_or_phone: str
    total_spend: Decimal
    order_count: int
    is_vip: bool = True


class ChurnRiskCustomer(BaseModel):
    id: str
    name: str
    days_inactive: int
    previous_orders: int
    last_order_date: str


class DeadStockItem(BaseModel):
    id: str
    name: str
    variant: str
    days_stagnant: int
    current_stock: int
    recommended_discount_percent: int


class TeamLeaderboardItem(BaseModel):
    name: str
    role: str
    resolved_chats: int
    orders_created: int
    revenue_generated: Decimal
    response_speed_sec: float


class HandoverNote(BaseModel):
    text: str
    author: str
    updated_at: str


class AICopilotQueryRequest(BaseModel):
    query: str


class AICopilotQueryResponse(BaseModel):
    answer: str
    suggested_actions: Optional[List[str]] = None
    data_points: Optional[Dict[str, Any]] = None


class OrderPipelineItem(BaseModel):
    status: str
    count: int


class LowStockItem(BaseModel):
    variant_id: str
    product_name: str
    color: Optional[str]
    size: Optional[str]
    available: int
    threshold: int


class RecentOrderItem(BaseModel):
    id: str
    order_number: str
    customer_name: str
    total: Decimal
    status: str
    payment_status: str
    created_at: str


class FollowUpDueItem(BaseModel):
    id: str
    customer_name: str
    reason: str
    priority: str
    scheduled_at: str


class ActivityItem(BaseModel):
    id: str
    action: str
    entity_type: str
    description: Optional[str]
    created_at: str


class QuickActions(BaseModel):
    pending_receipts_count: int = 0
    ready_to_ship_count: int = 0
    abandoned_carts_count: int = 0
    abandoned_carts_value: Decimal = Decimal("0")
    critical_low_stock_count: int = 0


class ChannelDistributionItem(BaseModel):
    channel: str
    label: str
    count: int
    revenue: Decimal
    percentage: float


class TopProductItem(BaseModel):
    id: str
    name: str
    sku: Optional[str] = None
    sold_count: int
    total_revenue: Decimal
    available_stock: int


class SmartInsightItem(BaseModel):
    id: str
    type: str  # 'warning' | 'opportunity' | 'tip'
    title: str
    description: str
    action_label: Optional[str] = None
    action_type: Optional[str] = None


class SystemHealthItem(BaseModel):
    telegram_connected: bool = False
    telegram_bot_username: Optional[str] = None
    sms_configured: bool = False
    sms_provider: Optional[str] = None


class DashboardResponse(BaseModel):
    kpi: KPIMetrics
    net_profit: Optional[NetProfitMetrics] = None
    monthly_goal: Optional[MonthlyGoal] = None
    live_pulse: Optional[LivePulse] = None
    order_pipeline: List[OrderPipelineItem]
    low_stock: List[LowStockItem]
    recent_orders: List[RecentOrderItem]
    followups_due: List[FollowUpDueItem]
    recent_activity: List[ActivityItem]
    quick_actions: Optional[QuickActions] = None
    channel_distribution: Optional[List[ChannelDistributionItem]] = None
    top_products: Optional[List[TopProductItem]] = None
    smart_insights: Optional[List[SmartInsightItem]] = None
    system_health: Optional[SystemHealthItem] = None
    geo_distribution: Optional[List[GeoSalesItem]] = None
    hourly_heat_matrix: Optional[List[HourlyHeatPoint]] = None
    batch_fulfillment: Optional[BatchFulfillmentInfo] = None
    whales: Optional[List[WhaleCustomer]] = None
    churn_risks: Optional[List[ChurnRiskCustomer]] = None
    dead_stock: Optional[List[DeadStockItem]] = None
    team_leaderboard: Optional[List[TeamLeaderboardItem]] = None
    handover_note: Optional[HandoverNote] = None


class SalesDataPoint(BaseModel):
    date: str
    revenue: Decimal
    orders: int
    profit: Optional[Decimal] = None


class SalesChartResponse(BaseModel):
    period: str
    data: List[SalesDataPoint]


class FunnelStage(BaseModel):
    stage: str
    label: str
    count: int
    rate: Optional[float] = None


class FunnelResponse(BaseModel):
    stages: List[FunnelStage]
