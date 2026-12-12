---
trigger: always_on
---
# Testing Rules

1. **Every Feature Ships with Tests**:
   - API services & utilities: Vitest unit tests.
   - API endpoints & security controls: Supertest integration tests against a test DB or mocked repository layer.
   - Key user flows: Playwright E2E tests.
2. **Mandatory Security Test Cases**:
   - Price tampering (client sending modified price/total ignored).
   - IDOR (customer A cannot read/modify customer B's orders or addresses).
   - Replayed webhooks (duplicate `eventId` is ignored idempotently).
   - Invalid Razorpay signatures (payment verification & webhook reject bad HMAC).
   - SQL injection attempts in search/filter params.
   - Rate limit enforcement on auth/OTP/checkout.
   - RBAC bypass (customer token rejected on admin routes; `SUPPORT` role rejected on `SUPER_ADMIN` routes).
3. **CI Gate**: `lint`, `typecheck`, `test`, `build`, and `npm audit --audit-level=high` MUST pass before any milestone is marked complete.
