# Production Deployment Guide

## 1. Managed PostgreSQL (Neon / Supabase / RDS / Render Postgres)
1. Provision a PostgreSQL 16+ database with **SSL required** (`?sslmode=require`).
2. Create a **least-privilege application role** that has only `SELECT, INSERT, UPDATE, DELETE` on application tables; run `npx prisma migrate deploy` from a separate CI/deploy step using the migration owner role.
3. Enable automated daily snapshots and test `pg_dump` restores:
   ```bash
   pg_dump "$DATABASE_URL" -Fc -f puravi_backup_$(date +%F).dump
   ```

## 2. Backend API (`apps/api` on Render / Railway / VPS)
- Build command: `npm ci && npm run build --workspace=@puravi/shared && npm run db:generate --workspace=@puravi/api && npm run build --workspace=@puravi/api`
- Start command: `npm run start --workspace=@puravi/api`
- Required environment variables:
  - `NODE_ENV=production` (disables `/api/docs` Swagger UI and hides stack traces, enables `Secure` cookies & HSTS)
  - `DATABASE_URL` (SSL-enabled)
  - `STOREFRONT_ORIGIN` & `ADMIN_ORIGIN` (exact HTTPS origins, no trailing slash)
  - `JWT_CUSTOMER_SECRET`, `JWT_CUSTOMER_REFRESH_SECRET`, `JWT_ADMIN_SECRET`, `JWT_ADMIN_REFRESH_SECRET` (4 distinct 32+ char random secrets)
  - `TOTP_ENCRYPTION_KEY` (64-char hex key)
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
  - `SUPABASE_URL`, `SUPABASE_STORAGE_BUCKET`, `SUPABASE_S3_REGION`, `SUPABASE_S3_ENDPOINT`, `SUPABASE_S3_ACCESS_KEY_ID`, `SUPABASE_S3_SECRET_ACCESS_KEY` (for product image presigned uploads)
- Configure Razorpay Dashboard webhook URL to: `https://<api-domain>/api/v1/store/webhooks/razorpay` subscribing to `payment.captured` and `payment.failed`.

## 3. Storefront (`apps/storefront` on Vercel / Netlify)
- Root directory: `apps/storefront` (or monorepo root with workspace build)
- Build command: `npm run build --workspace=@puravi/shared && npm run build --workspace=@puravi/storefront`
- Output directory: `apps/storefront/dist`
- Env vars: `VITE_API_URL=https://<api-domain>/api/v1`, `VITE_RAZORPAY_KEY_ID=<live-key>`
- Configure SPA rewrite (`/* -> /index.html`).

## 4. Admin Panel (`apps/admin` on Vercel / Netlify — Separate Deploy)
- Deploy to a separate subdomain (e.g. `https://admin.puravi.in`) with optional IP allowlist / Cloudflare Access.
- Build command: `npm run build --workspace=@puravi/shared && npm run build --workspace=@puravi/admin`
- Output directory: `apps/admin/dist`
- Env vars: `VITE_API_URL=https://<api-domain>/api/v1`
