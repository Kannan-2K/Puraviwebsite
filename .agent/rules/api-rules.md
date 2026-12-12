---
trigger: always_on
---
# API Rules

1. **Versioning & Route Groups**:
   - All endpoints live under `/api/v1`.
   - Separate `/api/v1/store/*` (public + customer) and `/api/v1/admin/*` (admin only).
   - OpenAPI/Swagger docs at `/api/docs` MUST be disabled when `NODE_ENV === 'production'`.
2. **Layered Architecture**: `routes -> controllers -> services -> repositories`. Controllers only parse validated inputs and return HTTP responses; business logic lives in services; Prisma queries live in repositories.
3. **Consistent Response Envelope**:
   - Success: `{ "success": true, "data": <T>, "meta"?: { "page": number, "limit": number, "total": number, "totalPages": number } }`
   - Error: `{ "success": false, "error": { "code": "<ERROR_CODE>", "message": "<Human readable>", "details"?: unknown } }`
4. **Validation on Every Endpoint**: Attach `validate({ body, query, params })` middleware using Zod schemas from `@puravi/shared`.
5. **Pagination**: List endpoints accept `page` (default 1, min 1) and `limit` (default 20, max 100) and return `meta`.
6. **Centralized Error Handling**: Throw typed `AppError` subclasses (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) caught by a single global error middleware.
