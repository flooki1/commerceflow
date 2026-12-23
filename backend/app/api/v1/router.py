from fastapi import APIRouter
from app.api.v1 import (
    auth,
    customers,
    products,
    inventory,
    orders,
    followups,
    analytics,
    conversations,
    templates,
    automations,
    campaigns,
    reports,
    settings,
    public,
    comments,
    integrations,
    billing,
    super_admin,
    coupons,
)

router = APIRouter(prefix="/api/v1")

router.include_router(auth.router)
router.include_router(customers.router)
router.include_router(products.router)
router.include_router(inventory.router)
router.include_router(orders.router)
router.include_router(followups.router)
router.include_router(analytics.router)
router.include_router(conversations.router)
router.include_router(templates.router)
router.include_router(automations.router)
router.include_router(campaigns.router)
router.include_router(reports.router)
router.include_router(settings.router)
router.include_router(public.router)
router.include_router(comments.router)
router.include_router(integrations.router)
router.include_router(billing.router)
router.include_router(super_admin.router)
router.include_router(coupons.router)
