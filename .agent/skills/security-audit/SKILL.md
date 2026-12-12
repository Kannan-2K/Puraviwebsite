---
name: security-audit
description: End-of-milestone security verification checklist covering OWASP Top 10, headers, auth/RBAC, payment integrity, dependency audit, and automated security tests.
---
# Security Audit Skill

Run this checklist at the end of every milestone before marking it complete:

1. **Dependencies**: Run `npm audit --audit-level=high` across the monorepo. Resolve or document any findings.
2. **Secrets Scan**: Search codebase for accidental keys (`rzp_live`, `sk_live`, hardcoded JWT secrets, `.env` tracked by git).
3. **Auth & Access Control**:
   - Verify every `/admin/*` route has `requireAdminAuth` + `requireRole`.
   - Verify every `/store/account/*` and `/store/checkout/*` route checks `req.user.id` ownership.
   - Verify `/api/docs` is disabled when `NODE_ENV === 'production'`.
4. **Input & Output**:
   - Confirm every route uses `validate(...)` Zod middleware.
   - Confirm no raw SQL string interpolation (`$queryRawUnsafe` is forbidden).
5. **Headers & Cookies**:
   - Verify Helmet, CSP, CORS allow-list, CSRF token check on cookie-mutating routes, and `httpOnly`/`SameSite` cookie flags.
6. **Tests**: Run `npm run test` including security tests (price tampering, IDOR, replayed webhooks, invalid signatures, SQLi, rate limit, RBAC bypass).
7. **Checklist Sync**: Update `docs/SECURITY.md` with verified items.
