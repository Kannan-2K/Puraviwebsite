# Architecture & Engineering Decisions

This document records sensible defaults and architectural decisions made during the build of **PURAVI**.

## ADR-001: Monorepo with npm Workspaces
- **Decision**: Use npm workspaces (`apps/api`, `apps/storefront`, `apps/admin`, `packages/shared`) with root `concurrently` scripts so `npm run dev` starts all three apps in one command.
- **Reason**: Native to Node 20+, zero extra package manager setup, deterministic `package-lock.json`.

## ADR-002: Brand Identity Single Config
- **Decision**: All brand metadata (`name: "PURAVI"`, `tagline`, `domain`, `supportEmail`, `currency: "INR"`) lives in `packages/shared/src/config/brand.ts`.
- **Reason**: Allows instant rebranding across API emails, storefront UI, and admin panel from a single file.

## ADR-003: Money Stored as Integer Paise
- **Decision**: All prices, shipping fees, discounts, and GST amounts are stored as `Int` in paise (1 INR = 100 paise).
- **Reason**: Eliminates floating-point rounding errors in financial calculations and matches Razorpay's integer paise API.

## ADR-004: Isolated Customer and Admin Auth
- **Decision**: Separate `users` and `admin_users` tables, separate JWT secrets (`JWT_CUSTOMER_SECRET`, `JWT_ADMIN_SECRET`), separate `aud` claims, and separate refresh cookies (`puravi_rt` vs `puravi_admin_rt`).
- **Reason**: Prevents privilege escalation or token confusion between customer and admin surfaces.

## ADR-005: Signed Media Uploads with Local Fallback in Dev
- **Decision**: Support Cloudinary signed uploads in production via `/api/v1/admin/uploads/sign`. For local development without Cloudinary credentials, provide a safe SVG/data-URL or seeded placeholder imagery so the app works out of the box without external keys.
- **Reason**: Keeps local dev zero-friction while enforcing signed direct uploads in production.

## ADR-006: Email Delivery via Nodemailer (Mailpit in Dev / SMTP or Resend in Prod)
- **Decision**: Use Nodemailer configured via `SMTP_*` env vars, paired with Mailpit in `docker-compose.yml` for local OTP and order confirmation email testing.
- **Reason**: Zero external API keys required for local testing while supporting any SMTP/Resend relay in production.
