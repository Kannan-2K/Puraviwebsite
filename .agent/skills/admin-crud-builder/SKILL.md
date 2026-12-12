---
name: admin-crud-builder
description: Repeatable pattern for building admin panel modules with TanStack Query, Zod + React Hook Form, RBAC guards, sortable/filterable DataTables, and audit logging.
---
# Admin CRUD Builder Skill

## 1. Backend Endpoint Pattern
1. Route in `apps/api/src/routes/v1/admin/<resource>.routes.ts` protected by `requireAdminAuth` and `requireRole([...])`.
2. Validate `params`, `query`, and `body` with `@puravi/shared` Zod schemas.
3. Execute mutation in service, and **always** call `auditLogService.record({ adminUserId, action, entityType, entityId, beforeJson, afterJson, req })`.

## 2. Frontend Module Pattern (`apps/admin`)
1. **Types & Schemas**: Import from `@puravi/shared`.
2. **API Hooks**: Create `src/hooks/use<Resource>.ts` wrapping `useQuery` and `useMutation` with automatic query invalidation and toast feedback.
3. **List View**: Use `<DataTable>` with URL-synced search, status filters, pagination, and bulk action bar where applicable.
4. **Create/Edit Form**: Use `react-hook-form` + `zodResolver` with accessible `<FormField>` wrappers, loading states, and inline server error display.
5. **Role Guard**: Hide/disable destructive actions (e.g., delete, refund, settings) for roles lacking permission (matching backend RBAC).
