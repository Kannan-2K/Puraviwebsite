---
description: Security review workflow run at the end of every milestone
---
1. Run `npm audit --audit-level=high` and verify zero high/critical vulnerabilities.
2. Verify all `.env` files are gitignored and `.env.example` has no real secrets.
3. Audit all new routes in `apps/api/src/routes` for `validate()`, rate limiting, auth, RBAC, and ownership checks.
4. Run the security test suite (`price tampering`, `IDOR`, `replayed webhooks`, `invalid signatures`, `SQLi`, `rate limit`, `RBAC bypass`).
5. Update `docs/SECURITY.md` with newly verified controls.
