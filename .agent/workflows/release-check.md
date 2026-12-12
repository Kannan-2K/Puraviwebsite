---
description: Pre-release verification checklist before deployment
---
1. Ensure `NODE_ENV=production` disables `/api/docs` and hides error stack traces.
2. Run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` across all workspaces.
3. Run Playwright E2E tests against the running stack.
4. Verify `prisma migrate deploy` succeeds cleanly against a fresh Postgres database.
5. Verify `docs/SECURITY.md` and `docs/DEPLOYMENT.md` are up to date.
