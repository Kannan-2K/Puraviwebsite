---
trigger: always_on
---
# Security Rules (Non-Negotiable)

Any shortcut that weakens these controls MUST be rejected:

1. **Passwords**: Hash with `argon2id` (never plain bcrypt <12 or SHA). Enforce minimum 8 chars with uppercase, lowercase, digit, and symbol.
2. **Authentication & Tokens**:
   - Short-lived JWT access tokens (15m) held in memory on the client (never `localStorage`).
   - Rotating refresh tokens in `httpOnly`, `Secure` (in prod), `SameSite=Strict/Lax` cookies with family-based reuse detection. Logout revokes the token family.
   - Admin auth is completely isolated from customer auth: separate table (`admin_users`), separate JWT secrets, separate `aud`/`iss` claims, optional TOTP 2FA, and session timeout.
3. **Authorization & IDOR**: Enforce RBAC (`SUPER_ADMIN`, `MANAGER`, `SUPPORT`) on every admin route. Enforce ownership (`userId === req.user.id`) on every customer order, address, and account route.
4. **HTTP & Transport**: Helmet security headers, strict CSP, HSTS in production, strict CORS allow-list (storefront + admin origins only), CSRF protection for cookie-based flows, body size limits (`10kb` JSON default, raw body only for webhook route), HPP protection.
5. **Rate Limiting & Anti-Abuse**: Global rate limit plus stricter limits on `/login`, `/otp`, `/checkout`, `/coupon`, and `/search`. Implement brute-force account lockout and generic error messages to prevent account enumeration.
6. **Input Validation & Injection Prevention**: Validate `body`, `query`, and `params` with Zod on EVERY endpoint. Use Prisma parameterized queries only—never concatenate raw SQL strings. Sanitize/escape any rendered user text to prevent XSS.
7. **File Uploads**: Validate MIME type, file extension, and max size. Rename files with UUIDs. Use signed direct uploads (Cloudinary/S3) and never serve user uploads from the API or storefront origin.
8. **Secrets & Env**: Validate all environment variables at startup with Zod; refuse to boot if required variables are missing or weak.
9. **Logging & Auditing**: Use `pino` structured logging with redaction for `password`, `token`, `authorization`, `cookie`, `secret`, `otp`. Never return stack traces in production. Log every admin mutation to `audit_logs`.
10. **Payments**: Never trust client prices, totals, or discounts. Recalculate from DB inside a transaction. Verify Razorpay HMAC SHA256 signatures and raw-body webhooks idempotently. Never store card data.
11. **Privacy (GDPR/DPDP)**: Provide customer data export and account deletion/anonymization endpoints, cookie notice, and privacy policy.
