---
description: End-to-end workflow for implementing a new feature across shared schemas, API, UI, and tests
---
1. Define or update Zod schemas and TypeScript types in `packages/shared`.
2. If DB changes are required, update `apps/api/prisma/schema.prisma` and run `npx prisma migrate dev --name <feature>`.
3. Implement repository -> service -> controller -> route in `apps/api` with `validate()` middleware and RBAC/ownership checks.
4. Write Vitest unit and Supertest integration/security tests for the new endpoints.
5. Implement frontend hooks and UI components in `apps/storefront` and/or `apps/admin` using design tokens.
6. Run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` across the monorepo.
