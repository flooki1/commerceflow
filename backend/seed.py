"""
CommerceFlow Seed Script
Generates realistic demo data for the application.
Run: python seed.py
"""
import sys
import io
# Fix Windows console encoding
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

import asyncio
import random
import uuid
from datetime import datetime, timezone, timedelta
from decimal import Decimal

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import select
import os

# Setup
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./data/commerceflow.db")
os.makedirs("data", exist_ok=True)

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def seed():
    # Import models to ensure tables exist
    from app.core.database import Base, create_tables
    from app.models import (
        User, Workspace, TeamMember, Customer, Tag, CustomerTag,
        Category, Product, ProductVariant, InventoryItem, InventoryTransaction,
        Order, OrderItem, Payment, Conversation, Message, MessageTemplate,
        FollowUp, AutomationRule, ActivityLog, Notification, InstagramComment
    )
    from app.core.security import get_password_hash

    await create_tables()

    async with AsyncSessionLocal() as db:
        # Check if already seeded
        existing = await db.execute(select(Workspace).where(Workspace.slug == "demo"))
        if existing.scalar_one_or_none():
            print("✅ Demo data already exists. Skipping seed.")
            return

        print("🌱 Seeding CommerceFlow demo data...")

        # ============ ADMIN USER ============
        admin = User(
            email="admin@demo.com",
            password_hash=get_password_hash("Demo1234!"),
            full_name="علی مدیر",
            is_active=True,
            is_superuser=True,
            is_verified=True,
        )
        db.add(admin)

        sales1 = User(
            email="sara@demo.com",
            password_hash=get_password_hash("Demo1234!"),
            full_name="سارا فروشنده",
            is_active=True,
        )
        db.add(sales1)

        sales2 = User(
            email="reza@demo.com",
            password_hash=get_password_hash("Demo1234!"),
            full_name="رضا پشتیبان",
            is_active=True,
        )
        db.add(sales2)
        await db.flush()

        # ============ WORKSPACE ============
        workspace = Workspace(
            name="فروشگاه لباس مد",
            slug="demo",
            owner_id=admin.id,
            plan="pro",
            instagram_username="fashionshop_ir",
            instagram_connected=False,
            settings={
                "currency": "IRR",
                "timezone": "Asia/Tehran",
                "language": "fa",
            },
        )
        db.add(workspace)
        await db.flush()

        # Team members
        for user, role in [(admin, "owner"), (sales1, "sales"), (sales2, "support")]:
            m = TeamMember(
                workspace_id=workspace.id,
                user_id=user.id,
                role=role,
                is_active=True,
                joined_at=datetime.now(timezone.utc) - timedelta(days=30),
            )
            db.add(m)
        await db.flush()

        # ============ TAGS ============
        tag_names = [
            ("VIP", "#f59e0b"),
            ("عمده‌فروش", "#8b5cf6"),
            ("علاقه‌مند", "#06b6d4"),
            ("خریدار بالقوه", "#10b981"),
            ("سایز M", "#6366f1"),
            ("سایز L", "#ec4899"),
            ("بازگشتی", "#f97316"),
            ("نیاز به پیگیری", "#ef4444"),
        ]
        tags = []
        for name, color in tag_names:
            t = Tag(workspace_id=workspace.id, name=name, color=color)
            db.add(t)
            tags.append(t)
        await db.flush()

        # ============ CATEGORIES ============
        cat_names = [
            "تیشرت", "شلوار", "کت", "پیراهن", "لباس زنانه",
            "کفش", "اکسسوری", "ست", "کودک", "ورزشی",
        ]
        categories = []
        for name in cat_names:
            slug = name.replace(" ", "-")
            c = Category(workspace_id=workspace.id, name=name, slug=slug)
            db.add(c)
            categories.append(c)
        await db.flush()

        # ============ PRODUCTS ============
        product_data = [
            ("تیشرت ساده یقه گرد", "TS001", ["مشکی", "سفید", "خاکستری"], ["S", "M", "L", "XL"], 450000),
            ("شلوار جین آبی کلاسیک", "JN001", ["آبی", "مشکی"], ["30", "32", "34", "36"], 980000),
            ("هودی زیپ‌دار نایک", "HD001", ["مشکی", "نارنجی"], ["M", "L", "XL"], 750000),
            ("پیراهن چارخانه مردانه", "SH001", ["آبی‌سفید", "قرمز‌سفید"], ["S", "M", "L"], 680000),
            ("لگ ورزشی زنانه", "LG001", ["مشکی", "سرمه‌ای", "صورتی"], ["S", "M", "L"], 380000),
            ("کت کلاسیک مردانه", "CT001", ["مشکی", "نوک‌مدادی"], ["M", "L", "XL"], 1850000),
            ("بلوز آستین بلند زنانه", "BL001", ["بژ", "سفید", "آبی"], ["S", "M", "L", "XL"], 520000),
            ("شلوارک ورزشی", "SH002", ["مشکی", "خاکستری"], ["M", "L", "XL"], 290000),
            ("پارکا زمستانی", "PK001", ["مشکی", "سبز ارتشی"], ["M", "L"], 2200000),
            ("دامن میدی فلوری", "SK001", ["گلبهی", "آبی"], ["S", "M", "L"], 620000),
            ("ست تیشرت و شلوارک", "SET001", ["مشکی", "سفید"], ["M", "L", "XL"], 680000),
            ("کلاه بیسبال", "CAP001", ["مشکی", "سفید", "آبی"], ["Free Size"], 180000),
            ("کیف چرم کوچک", "BG001", ["مشکی", "قهوه‌ای"], ["One Size"], 950000),
            ("جوراب اسپرت ۳ تایی", "SK002", ["سفید", "مشکی"], ["Free Size"], 120000),
            ("بافت زنانه یقه اسکی", "KT001", ["کرم", "آجری", "خردلی"], ["S", "M", "L"], 890000),
            ("شلوار کتان مردانه", "TRS001", ["بژ", "خاکی"], ["32", "34", "36"], 720000),
            ("تاپ ورزشی زنانه", "TP001", ["مشکی", "صورتی", "سفید"], ["S", "M", "L"], 320000),
            ("ژاکت دکمه‌دار مردانه", "JK001", ["مشکی", "آبی دریایی"], ["M", "L", "XL"], 1250000),
            ("پیراهن ابریشم زنانه", "SLK001", ["سفید", "مشکی", "قرمز"], ["S", "M", "L"], 1480000),
            ("شلوار جین مام فیت", "JN002", ["آبی روشن", "مشکی"], ["28", "30", "32", "34"], 860000),
            ("تیشرت پرینت گرافیکی", "TSG001", ["سفید", "مشکی"], ["S", "M", "L", "XL"], 520000),
            ("کلاه زمستانی بافت", "WH001", ["خاکستری", "مشکی", "بنفش"], ["Free Size"], 220000),
            ("پفی جلیقه", "VS001", ["مشکی", "نارنجی نئون"], ["M", "L"], 1100000),
            ("لگ پارچه‌ای زنانه", "LP001", ["مشکی", "کرم"], ["S", "M", "L", "XL"], 460000),
            ("کیف ورزشی بزرگ", "GB001", ["مشکی", "آبی"], ["One Size"], 780000),
            ("ست تراکسوت", "TRS002", ["مشکی", "خاکستری"], ["M", "L", "XL"], 1350000),
            ("پیراهن پارچه‌ای کتان", "LS001", ["سفید", "آبی روشن"], ["S", "M", "L"], 680000),
            ("عینک آفتابی UV400", "SG001", ["مشکی", "قهوه‌ای"], ["Free Size"], 350000),
            ("دستبند چرم مردانه", "BR001", ["قهوه‌ای", "مشکی"], ["Free Size"], 280000),
            ("شال گردن پشمی", "SC001", ["خاکستری", "کرم", "قرمز"], ["Free Size"], 320000),
        ]

        products = []
        for i, (name, sku, colors, sizes, price) in enumerate(product_data):
            cat = categories[i % len(categories)]
            p = Product(
                workspace_id=workspace.id,
                sku=sku,
                name=name,
                description=f"محصول با کیفیت {name} - ارسال سریع به سراسر ایران",
                category_id=cat.id,
                brand=random.choice(["برند داخلی", "مد پلاس", "استایل اوت", "فشن لاکچری"]),
                price=Decimal(str(price)),
                discount_price=Decimal(str(int(price * 0.85))) if random.random() > 0.6 else None,
                material=random.choice(["کتان", "پلی‌استر", "پنبه", "ویسکوز", "چرم مصنوعی"]),
                season=random.choice(["تابستانه", "زمستانه", "چهار فصل"]),
                status=random.choice(["active"] * 8 + ["draft"] * 1 + ["archived"] * 1),
                images=[],
            )
            db.add(p)
            await db.flush()
            products.append((p, colors, sizes))

        # Create variants and inventory
        all_variants = []
        for prod, colors, sizes in products:
            for color in colors:
                for size in sizes:
                    v = ProductVariant(
                        product_id=prod.id,
                        workspace_id=workspace.id,
                        color=color,
                        size=size,
                        sku_suffix=f"-{color[:2].upper()}-{size}",
                    )
                    db.add(v)
                    await db.flush()

                    stock = random.randint(0, 25)
                    inv = InventoryItem(
                        variant_id=v.id,
                        workspace_id=workspace.id,
                        total_stock=stock,
                        reserved=0,
                        sold=random.randint(0, 50),
                        low_stock_threshold=random.choice([3, 5, 10]),
                    )
                    db.add(inv)
                    all_variants.append((v, prod, inv))
        await db.flush()
        print(f"  ✓ {len(products)} محصول با {len(all_variants)} واریانت")

        # ============ CUSTOMERS ============
        persian_names = [
            "زهرا احمدی", "محمد رضایی", "فاطمه حسینی", "علی کریمی", "مریم محمدی",
            "رضا جعفری", "سارا موسوی", "امیر شریفی", "نگار صادقی", "حسین میرزایی",
            "لیلا تهرانی", "مهدی خانی", "پریسا اکبری", "ارسلان نوری", "شیما رضوی",
            "کاوه امینی", "ندا قاسمی", "بهزاد مرادی", "الناز یوسفی", "سیاوش باقری",
            "گلناز فرهادی", "آرش حیدری", "مینا اسدی", "فرزاد منصوری", "ترانه زارعی",
            "سهیل کمالی", "آزاده نیک‌نژاد", "پیام رستمی", "شادی ولی‌زاده", "بابک طاهری",
            "هانیه جمشیدی", "نوید پیروی", "سوگند حاتمی", "اشکان خلیلی", "سیمین سلطانی",
            "داریوش فتحی", "مهسا کاظمی", "رامین دهقانی", "یاسمین ستاری", "پدرام لطفی",
            "نازنین صالحی", "شاهین مختاری", "آلاله عزیزی", "صادق بهرامی", "مهناز ملکی",
            "وحید رحیمی", "ریحانه تقوی", "سامان عبدالله‌پور", "مهرنوش کاشانی", "پژمان خسروی",
        ]

        ig_prefixes = [
            "fashionlover", "style", "moda", "chic", "glam", "trendy", "bazaar",
            "shop", "boutique", "wear", "dress", "outfit", "look",
        ]

        customers = []
        statuses = [
            "New", "New", "Contacted", "Contacted", "Interested", "Interested",
            "ProductSelected", "WaitingPayment", "Purchased", "Purchased", "Purchased",
            "RepeatCustomer", "RepeatCustomer", "VIP", "Inactive", "Lost",
        ]

        for i, name in enumerate(persian_names):
            first = name.split()[0]
            ig = f"{random.choice(ig_prefixes)}_{first.lower()}_{random.randint(10,99)}"
            status = statuses[i % len(statuses)]
            days_ago = random.randint(1, 365)
            contact_date = datetime.now(timezone.utc) - timedelta(days=days_ago)

            assigned = random.choice([admin.id, sales1.id, sales2.id, None])

            c = Customer(
                workspace_id=workspace.id,
                full_name=name,
                instagram_username=ig,
                phone=f"09{random.randint(100000000, 199999999)}",
                email=f"{first.lower()}{random.randint(100, 999)}@gmail.com" if random.random() > 0.5 else None,
                city=random.choice(["تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "کرج", "قم", "اهواز"]),
                status=status,
                assigned_to=assigned,
                first_contact=contact_date,
                last_contact=contact_date + timedelta(days=random.randint(0, 30)),
                notes=f"مشتری خوبی است. ترجیح می‌دهد سایز {random.choice(['S', 'M', 'L', 'XL'])} بپوشد." if random.random() > 0.6 else None,
            )
            db.add(c)
            customers.append(c)

        await db.flush()

        # Add random tags (must be after flush so c.id is set)
        for c in customers:
            if c.status in ("VIP", "RepeatCustomer") and tags and c.id:
                ct = CustomerTag(customer_id=c.id, tag_id=tags[0].id)
                db.add(ct)
        await db.flush()
        print(f"  {len(customers)} customers created")


        # ============ ORDERS ============
        order_statuses_weighted = (
            ["new"] * 5 + ["confirmed"] * 8 + ["awaiting_payment"] * 10 +
            ["paid"] * 15 + ["processing"] * 10 + ["shipped"] * 15 +
            ["delivered"] * 25 + ["cancelled"] * 8 + ["returned"] * 4
        )

        orders_list = []
        for i in range(100):
            cust = random.choice(customers)
            variant, prod, inv_item = random.choice(all_variants)
            qty = random.randint(1, 3)
            price = variant.price_override or prod.price
            subtotal = price * qty
            discount = Decimal(str(random.choice([0, 0, 0, 50000, 100000])))
            shipping = Decimal("30000")
            total = subtotal - discount + shipping

            days_ago = random.randint(0, 180)
            created = datetime.now(timezone.utc) - timedelta(days=days_ago)
            today = datetime.now(timezone.utc).strftime("%Y%m%d")
            order_num = f"CF-{created.strftime('%Y%m%d')}-{i+1:04d}"
            o_status = random.choice(order_statuses_weighted)
            paid_at = created + timedelta(days=1) if o_status in ("paid", "processing", "shipped", "delivered") else None

            o = Order(
                workspace_id=workspace.id,
                customer_id=cust.id,
                order_number=order_num,
                status=o_status,
                payment_status="paid" if o_status in ("paid", "processing", "shipped", "delivered") else (
                    "requested" if o_status == "awaiting_payment" else "pending"
                ),
                subtotal=subtotal,
                discount_amount=discount,
                shipping_fee=shipping,
                total=total,
                phone=cust.phone,
                shipping_address={
                    "city": cust.city,
                    "address": f"خیابان آزادی، کوچه {random.randint(1, 50)}، پلاک {random.randint(1, 100)}",
                    "postal_code": f"{random.randint(1000000000, 9999999999)}",
                },
                paid_at=paid_at,
                shipped_at=(paid_at + timedelta(days=1)) if o_status in ("shipped", "delivered") else None,
                delivered_at=(paid_at + timedelta(days=3)) if o_status == "delivered" else None,
                created_by=admin.id,
                created_at=created,
            )
            # Override created_at
            db.add(o)
            await db.flush()

            # Order item
            oi = OrderItem(
                order_id=o.id,
                variant_id=variant.id,
                product_snapshot={
                    "product_name": prod.name,
                    "product_sku": prod.sku,
                    "color": variant.color,
                    "size": variant.size,
                },
                quantity=qty,
                unit_price=price,
                subtotal=price * qty,
            )
            db.add(oi)
            orders_list.append(o)

            # Update customer stats if delivered/paid
            if o_status in ("paid", "processing", "shipped", "delivered"):
                cust.total_orders = (cust.total_orders or 0) + 1
                cust.total_spent = (cust.total_spent or Decimal("0")) + total
                cust.last_order_at = created

        await db.flush()
        print(f"  ✓ {len(orders_list)} سفارش")

        # Update avg order value for customers
        for cust in customers:
            if cust.total_orders > 0:
                cust.avg_order_value = cust.total_spent / cust.total_orders

        # ============ CONVERSATIONS ============
        greetings = [
            "سلام، قیمت این لباس چنده؟",
            "سلام ممنون. سایز L موجوده؟",
            "این رنگ مشکی داره؟",
            "چطور سفارش بدم؟",
            "ارسال به اصفهان می‌کنید؟",
            "تخفیف می‌دید؟",
            "جنسش خوبه؟",
            "چقدر طول می‌کشه؟",
            "کد تخفیف دارید؟",
        ]
        for i, cust in enumerate(random.sample(customers, 50)):
            conv = Conversation(
                workspace_id=workspace.id,
                customer_id=cust.id,
                status=random.choice(["open", "open", "resolved"]),
                priority=random.choice(["normal", "normal", "high", "low"]),
                assigned_to=random.choice([admin.id, sales1.id, sales2.id]),
                unread_count=random.randint(0, 5),
                last_message_at=datetime.now(timezone.utc) - timedelta(hours=random.randint(0, 72)),
            )
            db.add(conv)
            await db.flush()

            # Messages
            msg = Message(
                conversation_id=conv.id,
                workspace_id=workspace.id,
                sender_type="customer",
                content=random.choice(greetings),
                sent_at=conv.last_message_at - timedelta(minutes=5),
            )
            db.add(msg)

        await db.flush()
        print(f"  ✓ 50 مکالمه")

        # ============ MESSAGE TEMPLATES ============
        templates = [
            ("خوش‌آمدگویی", "greeting",
             "سلام {{customer_name}} عزیز 👋\nخوش اومدی به فروشگاه مد ما! چطور می‌تونم کمکت کنم؟"),
            ("موجودی سایز", "size",
             "سلام 😊\n{{product_name}} در سایزهای S، M و L موجوده.\nسایز مورد نظرت رو بگو تا بررسی کنم."),
            ("قیمت محصول", "price",
             "قیمت {{product_name}}: {{price}} تومان\n✨ ارسال رایگان برای سفارش‌های بالای ۵۰۰ هزار تومان"),
            ("تأیید سفارش", "order",
             "سفارش شما با کد {{order_id}} ثبت شد ✅\nبعد از پرداخت ظرف ۲۴ ساعت ارسال می‌شه."),
            ("پیگیری پرداخت", "payment",
             "سلام {{customer_name}} 👋\nلطفاً پرداخت سفارش {{order_id}} رو انجام بدید. مبلغ: {{price}} تومان"),
            ("اطلاعات ارسال", "shipping",
             "سفارش شما ارسال شد 📦\nکد رهگیری: {{tracking_code}}\nمی‌تونی از سایت پست پیگیری کنی."),
            ("پیگیری پس از خرید", "followup",
             "سلام {{customer_name}} عزیز 😊\nخرید جدیدت خوشگله؟ اگه راضی بودی حتماً بنویس 💙"),
            ("پاسخ استعلام قیمت در کامنت", "comment_reply",
             "سلام {{customer_name}} عزیز! 🌸\nممنون از کامنت شما.\n💰 قیمت: {{price}} تومان\n📦 ارسال رایگان\n🔗 لینک ثبت سفارش: {{order_link}}"),
            ("پاسخ سوال سایز در کامنت", "comment_reply",
             "سلام {{customer_name}} عزیز! 😊\nسایزهای موجود: S ، M ، L ، XL\nبرای ثبت سفارش و انتخاب سایز: {{order_link}}"),
            ("تشکر از خرید", "thankyou",
             "سلام {{customer_name}} 🙏\nممنون بابت خریدت! خوشحالم که از فروشگاه ما خرید کردی.\nهر سوالی داشتی در خدمتم 💙"),
            ("اعلام تخفیف ویژه", "marketing",
             "🎉 {{customer_name}} عزیز!\nتخفیف ویژه ۲۰٪ فقط تا پایان امروز!\nکد تخفیف: VIP20\n🛒 سفارش از لینک: {{order_link}}"),
            ("راهنمای انتخاب سایز", "size",
             "📏 راهنمای سایز:\nS: سینه ۸۸ / قد ۶۵\nM: سینه ۹۲ / قد ۶۷\nL: سینه ۹۶ / قد ۶۹\nXL: سینه ۱۰۰ / قد ۷۱\nسایز مورد نظرتو بفرست تا بررسی کنم 😊"),
        ]
        for name, cat, content in templates:
            import re as _re
            variables = _re.findall(r'\{\{(\w+)\}\}', content)
            t = MessageTemplate(
                workspace_id=workspace.id,
                name=name,
                category=cat,
                content=content,
                variables=variables,
                created_by=admin.id,
            )
            db.add(t)

        # ============ FOLLOW-UPS ============
        reasons = [
            "پیگیری پرداخت سفارش",
            "بررسی رضایت از خرید",
            "معرفی محصول جدید",
            "پیگیری سفارش نیمه‌کاره",
            "فعال‌سازی مشتری غیرفعال",
            "پیگیری سایز مورد نظر",
        ]
        for i in range(20):
            scheduled = datetime.now(timezone.utc) + timedelta(days=random.randint(-2, 7))
            fu = FollowUp(
                workspace_id=workspace.id,
                customer_id=random.choice(customers).id,
                reason=random.choice(reasons),
                priority=random.choice(["low", "normal", "high"]),
                scheduled_at=scheduled,
                assigned_to=random.choice([admin.id, sales1.id]),
                status="pending" if scheduled > datetime.now(timezone.utc) - timedelta(days=1) else "pending",
                created_by=admin.id,
            )
            db.add(fu)

        # ============ AUTOMATION RULES ============
        rules = [
            {
                "name": "پاسخ خودکار به سوال قیمت در کامنت",
                "trigger_type": "comment_received",
                "conditions": [{"field": "message_content", "operator": "contains", "value": "قیمت"}],
                "actions": [{"type": "send_dm", "params": {"message": "سلام عزیز! 🌸\nممنون از کامنت شما.\n💰 قیمت با تخفیف ویژه: ۸۵۰,۰۰۰ تومان\n📦 ارسال پیشتاز: رایگان\n🔗 لینک ثبت سفارش و انتخاب سایز/رنگ"}}],
            },
            {
                "name": "پاسخ خودکار به سوال سایز در کامنت",
                "trigger_type": "comment_received",
                "conditions": [{"field": "message_content", "operator": "contains", "value": "سایز"}],
                "actions": [{"type": "send_dm", "params": {"message": "سلام عزیز! 😊\nسایزهای موجود: S ، M ، L ، XL\nبرای مشاوره سایز و ثبت سفارش پیام بدید."}}],
            },
            {
                "name": "پاسخ خودکار به استعلام خرید در کامنت",
                "trigger_type": "comment_received",
                "conditions": [{"field": "message_content", "operator": "contains", "value": "خرید"}],
                "actions": [{"type": "send_dm", "params": {"message": "سلام عزیز! 🛒\nبرای ثبت سفارش لطفاً آدرس و سایز مورد نظرتون رو اینجا بفرستید."}}],
            },
            {
                "name": "پاسخ خودکار به سوال قیمت در دایرکت",
                "trigger_type": "message_received",
                "conditions": [{"field": "message_content", "operator": "contains", "value": "قیمت"}],
                "actions": [{"type": "send_template", "template_name": "قیمت محصول"}],
            },
            {
                "name": "تغییر وضعیت پس از پرداخت",
                "trigger_type": "order_status_changed",
                "conditions": [{"field": "new_status", "operator": "equals", "value": "paid"}],
                "actions": [{"type": "change_customer_status", "status": "Purchased"}],
            },
            {
                "name": "هشدار موجودی کم",
                "trigger_type": "stock_low",
                "conditions": [{"field": "available_stock", "operator": "less_than", "value": 5}],
                "actions": [{"type": "send_notification", "message": "موجودی محصول کم شده"}],
            },
            {
                "name": "پیگیری پس از تحویل",
                "trigger_type": "order_status_changed",
                "conditions": [{"field": "new_status", "operator": "equals", "value": "delivered"}],
                "actions": [{"type": "create_followup", "reason": "بررسی رضایت از خرید", "delay_days": 3}],
            },
            {
                "name": "فعال‌سازی مشتری غیرفعال",
                "trigger_type": "days_since_last_purchase",
                "conditions": [{"field": "days", "operator": "greater_than", "value": 60}],
                "actions": [{"type": "create_followup", "reason": "فعال‌سازی مشتری غیرفعال"}],
            },
        ]
        for rule_data in rules:
            r = AutomationRule(
                workspace_id=workspace.id,
                name=rule_data["name"],
                trigger_type=rule_data["trigger_type"],
                conditions=rule_data["conditions"],
                actions=rule_data["actions"],
                is_active=True,
                execution_count=random.randint(0, 50),
                created_by=admin.id,
            )
            db.add(r)

        # ============ INSTAGRAM COMMENTS (DB-backed) ============
        ig_comments_data = [
            ("shiva_style", "ژاکت پشمی چهارخونه پاییزه", "🧥", "سلام قیمت این کار چنده؟ سایز ۳۸ داره؟", "new", False, 2),
            ("reza_sport_ir", "هودی بیسیک اورسایز مشکی", "👕", "قد کار چنده و ارسال فوری دارید برای تهران؟", "replied", True, 3),
            ("parisa_khodami", "کت بلیزر زنانه کرم", "🧥", "موجوده؟ دایرکت چک کنید لطفاً", "new", False, 4),
            ("maryam.mohammadi", "شلوار کارگو کتان بگ", "👖", "سلام رنگ کرم سایز ۴۰ موجود دارید؟", "replied", True, 5),
            ("ali_tehraniii", "تیشرت ساده مشکی", "👕", "قیمت چنده؟ ارسال به شهرستان هم دارید؟", "new", False, 6),
            ("negar_moda", "مانتو بلند پاییزه", "🧥", "خیلی خوشگله! قیمتش چنده؟", "new", False, 7),
            ("mohammad.style01", "شلوار جین مام استایل", "👖", "سایز ۴۲ داره؟ قیمت با تخفیف چقدر میشه؟", "new", False, 8),
            ("sara_boutique", "کیف دوشی چرم مصنوعی", "👜", "رنگ مشکی موجوده؟ قیمتش؟", "replied", True, 10),
            ("zahra_online_shop", "ست مانتو و شلوار", "👗", "سلام، این ست برای عروسی مناسبه؟ قیمتش چنده؟", "new", False, 12),
            ("amir_casual", "هودی بیسیک اورسایز مشکی", "👕", "دمتون گرم خرید قبلیم خیلی خوب بود. سایز L موجوده؟", "new", False, 14),
            ("niloofar.m", "تیشرت ساده مشکی", "👕", "سلام خسته نباشید، ارسال به اصفهان چند روزه؟", "new", False, 16),
            ("hossein_9090", "ژاکت پشمی چهارخونه پاییزه", "🧥", "سلام آبی هم دارید؟ سایز XL چطور؟", "new", False, 18),
        ]
        for username, post_title, thumb, content, status, auto_replied, hours_ago in ig_comments_data:
            c = InstagramComment(
                workspace_id=workspace.id,
                username=username,
                content=content,
                post_title=post_title,
                post_thumbnail=thumb,
                status=status,
                auto_replied=auto_replied,
                reply_text="اطلاعات به دایرکت ارسال شد." if auto_replied else None,
                replied_at=(datetime.now(timezone.utc) - timedelta(hours=hours_ago - 1)) if auto_replied else None,
                source="seed",
                created_at=datetime.now(timezone.utc) - timedelta(hours=hours_ago),
            )
            db.add(c)

        # ============ ACTIVITY LOGS ============
        activities = [
            ("order_created", "order", "سفارش جدید ایجاد شد"),
            ("customer_status_changed", "customer", "وضعیت مشتری تغییر کرد"),
            ("payment_confirmed", "payment", "پرداخت تأیید شد"),
            ("order_shipped", "order", "سفارش ارسال شد"),
            ("product_restocked", "product", "موجودی محصول افزایش یافت"),
        ]
        for j in range(30):
            action, entity, desc = random.choice(activities)
            al = ActivityLog(
                workspace_id=workspace.id,
                user_id=random.choice([admin.id, sales1.id, sales2.id]),
                action=action,
                entity_type=entity,
                description=desc,
                created_at=datetime.now(timezone.utc) - timedelta(hours=random.randint(0, 72)),
            )
            db.add(al)

        # ============ NOTIFICATIONS ============
        notif_types = [
            ("new_order", "سفارش جدید", "سفارش جدید از مشتری زهرا احمدی"),
            ("payment_received", "پرداخت دریافت شد", "پرداخت ۴۵۰,۰۰۰ تومان تأیید شد"),
            ("low_stock", "موجودی کم", "تیشرت ساده - مشکی/M فقط ۲ عدد مانده"),
            ("followup_due", "پیگیری امروز", "باید با ۳ مشتری امروز تماس بگیری"),
        ]
        for n_type, title, message in notif_types:
            n = Notification(
                workspace_id=workspace.id,
                user_id=admin.id,
                type=n_type,
                title=title,
                message=message,
                is_read=False,
            )
            db.add(n)

        await db.commit()
        print("\n✅ Seed completed successfully!")
        print(f"\n📧 Login: admin@demo.com")
        print(f"🔑 Password: Demo1234!")
        print(f"\n📊 Data created:")
        print(f"   - 3 users (admin, sara, reza)")
        print(f"   - 1 workspace (demo)")
        print(f"   - {len(categories)} categories")
        print(f"   - {len(products)} products ({len(all_variants)} variants)")
        print(f"   - {len(customers)} customers")
        print(f"   - {len(orders_list)} orders")
        print(f"   - 50 conversations")
        print(f"   - 20 follow-ups")
        print(f"   - {len(rules)} automation rules")
        print(f"   - {len(templates)} message templates")
        print(f"   - {len(ig_comments_data)} instagram comments")


if __name__ == "__main__":
    asyncio.run(seed())
