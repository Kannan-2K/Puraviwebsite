# Security Checklist (`PURAVI`)

Status legend: `[x]` Implemented & Verified, `[ ]` Pending

## Authentication & Passwords
- [x] Passwords hashed with `argon2id` (`apps/api/src/utils/crypto.ts`)
- [x] Password strength enforced via Zod (min 8 chars, upper, lower, digit, symbol)
- [x] Short-lived JWT access tokens (15m) stored only in client memory (`auth.store.ts` / `admin-auth.store.ts`)
- [x] Rotating refresh tokens in `httpOnly`, `Secure` (prod), `SameSite=Lax` cookies
- [x] Refresh token reuse detection revokes entire token family (`customer-auth.service.ts` / `admin-auth.service.ts`)
- [x] Logout revokes refresh token family & clears cookie
- [x] Separate admin auth (`admin_users`, separate JWT secret & audience)
- [x] Optional TOTP 2FA for admin users (AES-256-GCM encrypted secret at rest)
- [x] Brute-force lockout (5 failed attempts -> 15m lock) & generic auth errors (no enumeration)

## Authorization & Access Control
- [x] RBAC middleware (`SUPER_ADMIN`, `MANAGER`, `SUPPORT`) on `/api/v1/admin/*` routes
- [x] Ownership checks (`userId === req.customer.id`) on customer orders & addresses (IDOR protection)
- [x] Swagger `/api/docs` disabled when `NODE_ENV === 'production'`

## HTTP, Network & Input Validation
- [x] Helmet security headers & strict Content-Security-Policy
- [x] HSTS enabled in production
- [x] Strict CORS allow-list (storefront & admin origins only)
- [x] CSRF protection for cookie-based flows (`puravi_csrf` + `x-csrf-token`)
- [x] Rate limiting (global + stricter on login, OTP, checkout, search)
- [x] Request body size limits (`10kb` JSON default, `256kb` raw webhook) & HPP protection
- [x] Zod validation (`body`, `query`, `params`) on endpoints
- [x] Parameterized queries only via Prisma (no raw string SQL interpolation)
- [x] Safe React rendering (no `dangerouslySetInnerHTML`)

## Payments & Data Integrity
- [x] Server recalculates all prices, discounts, shipping, and tax from DB
- [x] Transactional atomic conditional stock decrement prevents overselling
- [x] Razorpay HMAC SHA256 signature verification (`timingSafeEqual`)
- [x] Raw-body Razorpay webhook verification + idempotency via `webhook_events`
- [x] Scheduled job releases reserved stock for abandoned `PENDING` orders
- [x] No card data stored; no payment secrets logged

## Uploads, Secrets, Logging & Privacy
- [x] Signed uploads with MIME, extension, and size validation (`POST /admin/uploads/sign`)
- [x] Env variables validated at startup with Zod (`apps/api/src/config/env.ts`)
- [x] Structured Pino logging with PII & secret redaction; no stack traces in prod
- [x] Immutable `audit_logs` for admin mutations
- [x] `npm audit` in CI + committed lockfiles + Dependabot config
- [x] Least-privilege DB user & SSL instructions in `docs/DEPLOYMENT.md`
- [x] GDPR/DPDP customer data export & deletion endpoints + cookie notice + privacy policy

## Automated Security Tests
- [x] Price tampering test (`tests/checkout-security.test.ts`)
- [x] IDOR test (`tests/checkout-security.test.ts`)
- [x] Replayed webhook test (`tests/checkout-security.test.ts`)
- [x] Invalid Razorpay signature test (`tests/checkout-security.test.ts`)
- [x] SQL injection attempt test (`tests/catalog-search.test.ts`)
- [x] Rate limit enforcement test (`tests/auth-security.test.ts`)
- [x] RBAC & JWT audience bypass test (`tests/rbac-security.test.ts`, `tests/auth-security.test.ts`)
