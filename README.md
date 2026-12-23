# CommerceFlow — Instagram Commerce OS

> سیستم جامع مدیریت فروش و اتوماسیون برای آنلاین‌شاپ‌های لباس

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://typescriptlang.org)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite)](https://sqlite.org)

---

## 📋 Project Overview

CommerceFlow is a production-ready, multi-tenant SaaS platform designed to help Iranian Instagram clothing shops manage their entire sales operation from a single panel.

**Core Flow:**
```
Instagram Conversation → Customer → Product → Cart → Payment → Order → Shipping → Follow-up → Repeat Purchase
```

**Key Features:**
- 📥 Unified Inbox (conversations → orders)
- 👥 Customer Management with full timeline
- 📦 Product & Variant Inventory (size × color matrix)
- 🛒 Order Lifecycle Management
- ⚡ Rule-based Automation Engine (no AI)
- 📊 Real Analytics & Reports
- 🔔 Smart Follow-up System
- 🏷️ Campaign Management
- 👥 Multi-tenant & Team Management

---

## 🏗️ Architecture

```
commerceflow/
├── backend/          # FastAPI + SQLite + Celery
│   ├── app/
│   │   ├── api/      # REST endpoints
│   │   ├── models/   # SQLAlchemy ORM
│   │   ├── schemas/  # Pydantic validation
│   │   ├── services/ # Business logic
│   │   └── core/     # Config, auth, deps
│   ├── migrations/   # Alembic
│   ├── tests/        # pytest
│   └── seed.py       # Demo data generator
├── frontend/         # React 18 + TypeScript + Vite
│   └── src/
│       ├── pages/    # Route pages
│       ├── components/ # Shared components
│       ├── api/      # API client layer
│       ├── store/    # Zustand state
│       └── types/    # TypeScript interfaces
├── docker-compose.yml
└── .env.example
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 20+
- Redis (optional for Phase 1)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp ../.env.example .env

# Run migrations
alembic upgrade head

# Seed demo data
python seed.py

# Start development server
uvicorn app.main:app --reload --port 8000
```

Backend runs at: http://localhost:8000
API Docs: http://localhost:8000/docs

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file
echo "VITE_API_URL=http://localhost:8000/api/v1" > .env.local

# Start development server
npm run dev
```

Frontend runs at: http://localhost:5173

---

## 🐳 Docker (Full Stack)

```bash
# Copy env file
cp .env.example .env
# Edit .env with your values

# Build and start all services
docker compose up -d

# Seed demo data
docker compose exec backend python seed.py
```

Services:
- Frontend: http://localhost
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs
- Redis: localhost:6379

---

## 🔑 Demo Credentials

After running `seed.py`:

```
Email:    admin@demo.com
Password: Demo1234!
```

The demo workspace comes pre-loaded with:
- 50 customers
- 30 products (150+ variants)
- 100 orders
- 50+ conversations
- 5 automation rules
- Active follow-ups

---

## 📡 API Documentation

Interactive API docs available at:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Main Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user + workspace |
| POST | `/api/v1/auth/login` | Login, get JWT tokens |
| GET | `/api/v1/analytics/dashboard` | Dashboard metrics |
| GET | `/api/v1/customers` | List customers |
| GET | `/api/v1/orders` | List orders |
| PUT | `/api/v1/orders/{id}/status` | Change order status |
| GET | `/api/v1/inventory` | Inventory overview |
| POST | `/api/v1/inventory/restock` | Add stock |

---

## 🗄️ Database

**Development**: SQLite (`backend/data/commerceflow.db`)
**Production**: Migrate to PostgreSQL by changing `DATABASE_URL`

### Migrations

```bash
# Create new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

### Key Design Decisions

- **Multi-tenant**: Every record has `workspace_id` — data is completely isolated between stores
- **Inventory Integrity**: Stock changes use atomic DB transactions (reserve/release/sell)
- **Order Lifecycle**: Status changes trigger automatic inventory updates, customer stats, and activity logs
- **Audit Trail**: All important actions logged in `ActivityLog`

---

## 🧪 Testing

```bash
cd backend

# Run all tests
pytest

# With coverage
pytest --cov=app --cov-report=html

# Specific test file
pytest tests/test_inventory.py -v

# Specific test
pytest tests/test_orders.py::test_order_cancellation -v
```

Key test scenarios:
- ✅ Auth (register, login, JWT refresh, invalid credentials)
- ✅ Inventory (reserve, release, sell — atomic operations)
- ✅ Order lifecycle (all status transitions)
- ✅ Customer status auto-transitions
- ✅ Multi-tenant isolation (workspace A cannot see workspace B data)

---

## 🔐 Environment Variables

See [`.env.example`](.env.example) for full list.

Critical variables:
| Variable | Description |
|----------|-------------|
| `SECRET_KEY` | App secret (min 32 chars, change in production) |
| `JWT_SECRET_KEY` | JWT signing key (min 32 chars, change in production) |
| `DATABASE_URL` | SQLite or PostgreSQL connection string |
| `REDIS_URL` | Redis connection (for Celery tasks) |

---

## 📦 Instagram Integration

The Instagram integration layer is built as a modular service (`InstagramService`).

Currently in **mock mode** — all data is managed directly in CommerceFlow.

To connect a real Instagram account (Phase 5):
1. Go to Settings → Instagram Connection
2. Enter your Instagram Business Account credentials
3. The `InstagramService` will be activated with real API calls

The service interface is designed so the backend business logic doesn't change — only the integration layer is swapped.

---

## 🚀 Production Deployment

1. Set `ENVIRONMENT=production` in `.env`
2. Change `DATABASE_URL` to PostgreSQL
3. Set strong `SECRET_KEY` and `JWT_SECRET_KEY`
4. Set proper `ALLOWED_ORIGINS`
5. Use a reverse proxy (nginx) in front of the app
6. Enable SSL/TLS

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

## 🗺️ Roadmap

- **Phase 1** ✅ Core: Auth, Customers, Products, Inventory, Orders, Dashboard
- **Phase 2** 🚧 Inbox: Conversations, Messages, Templates
- **Phase 3** 📋 Automation Engine + Follow-up Engine + Comments
- **Phase 4** 📊 Campaigns, Segmentation, Analytics, Reports
- **Phase 5** 🔗 Instagram Integration, Notifications, Team Permissions, Security Hardening

---

## 📄 License

Private — All rights reserved.

---

## 🤝 همکاری و ارتباط (Contact & Collaboration)

برای گزارش مشکل، پیشنهاد بهبود، ویرایش یا همکاری در این پروژه می‌توانید از طریق تلگرام در ارتباط باشید:

- **Telegram:** [@Its_invincible1](https://t.me/Its_invincible1)

## 📄 لایسنس (License)

این پروژه تحت لایسنس [MIT](LICENSE) منتشر شده است — Copyright (c) 2026 alij.
