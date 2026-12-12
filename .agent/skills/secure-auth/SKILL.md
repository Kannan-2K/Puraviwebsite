---
name: secure-auth
description: Pattern for implementing isolated customer and admin authentication with argon2id, short-lived JWT access tokens, rotating httpOnly refresh cookies with reuse detection, OTP login, TOTP 2FA, and rate limiting.
---
# Secure Auth Skill

## 1. Password & Token Primitives
- Hash passwords with `argon2.hash(password, { type: argon2.argon2id })`.
- Enforce password strength in Zod: min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char.
- Never leak whether an email exists on login or OTP request (always return generic `"Invalid credentials"` or `"If an account exists, an OTP has been sent"`).

## 2. Dual-Audience JWTs
- **Customer JWT**: signed with `JWT_CUSTOMER_SECRET`, `aud: 'puravi-store'`, `iss: 'puravi-api'`, `exp: '15m'`.
- **Admin JWT**: signed with `JWT_ADMIN_SECRET`, `aud: 'puravi-admin'`, `iss: 'puravi-api'`, `exp: '15m'`.
- Access tokens are stored **only in React memory/Zustand** (never `localStorage`).

## 3. Rotating Refresh Cookies & Reuse Detection
- Store `sha256(refreshToken)` in `refresh_tokens` with `familyId`, `expiresAt` (7d customer / 12h admin), and `revokedAt`.
- Set cookie with `httpOnly: true`, `secure: env.NODE_ENV === 'production'`, `sameSite: 'lax'`, `path: '/api/v1/...'`.
- On `/refresh`:
  - If token is already `revokedAt != null` or `replacedByTokenId != null`: **REUSE DETECTED** -> revoke entire `familyId`, clear cookie, return `401`.
  - Otherwise: mark old token replaced, issue new refresh token in the same `familyId`, and return a fresh access token.

## 4. Brute-Force Lockout, OTP & Admin 2FA
- Track `failedLoginAttempts`; after 5 failures, set `lockedUntil = now + 15m`.
- OTP codes: 6-digit CSPRNG (`crypto.randomInt(100000, 1000000)`), stored as `sha256(code)`, 10m TTL, max 5 verification attempts.
- Admin TOTP 2FA: encrypt `totpSecret` at rest with AES-256-GCM (`TOTP_ENCRYPTION_KEY`); require 2FA challenge token before issuing full admin session when `totpEnabled === true`.
