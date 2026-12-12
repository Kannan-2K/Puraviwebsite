# PURAVI — Heavyweight Graphic Streetwear E-Commerce Platform

Production-ready full-stack e-commerce monorepo with three separate applications:
- `apps/storefront`: Customer storefront (Vite + React 18 + Tailwind CSS + Zustand + TanStack Query)
- `apps/admin`: Separate Admin Panel (Vite + React 18 + Tailwind CSS + Recharts)
- `apps/api`: REST API (Node 20+ + Express + TypeScript + Prisma + PostgreSQL + Razorpay)
- `packages/shared`: Shared Zod schemas, TypeScript types, constants, and single-file brand config (`packages/shared/src/config/brand.ts`)

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js `>= 20`
- Docker & Docker Compose (for PostgreSQL 16 + Mailpit)

### 2. Environment Setup
```bash
cp .env.example .env
npm install
```

### 3. Start PostgreSQL & Mailpit
```bash
docker compose up -d
```
Mailpit web UI (for viewing local OTP & order confirmation emails) is available at `http://localhost:8025`.

### 4. Run Migrations & Seed Data (20 Sample T-Shirts)
```bash
npm run db:generate --workspace=@puravi/api
npm run db:migrate
npm run db:seed
```

Seeded accounts:
- **Super Admin**: `admin@puravi.in` / `Admin@Puravi123!`
- **Demo Customer**: `demo@puravi.in` / `Customer@123!`
- **Promo Code**: `MAD10` (10% off above ₹999)

### 5. Run All Three Apps
```bash
npm run dev
```
- Storefront: `http://localhost:5173`
- Admin Panel: `http://localhost:5174`
- API + Swagger Docs: `http://localhost:4000/api/v1/health` and `http://localhost:4000/api/docs`

---

## Rebranding
Edit `packages/shared/src/config/brand.ts` (`BRAND_CONFIG`) to change the brand name, tagline, domain, support email, and social links across all three apps.

---

## Quality & Security Scripts
```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm audit --audit-level=high
```

---

## Documentation
- [Architecture Decisions](docs/DECISIONS.md)
- [Security Checklist](docs/SECURITY.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)
