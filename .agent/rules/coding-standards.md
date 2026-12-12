---
trigger: always_on
---
# Coding Standards

1. **TypeScript Strict Mode**: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitOverride": true` across all workspaces. Never use `any`; use `unknown` + Zod/type guards.
2. **Small, Single-Purpose Functions**: Keep functions concise with shallow nesting and early returns. Split long handlers into service and helper functions.
3. **Meaningful Names & No Dead Code**: Use descriptive names. Remove unused imports, variables, commented-out blocks, and unreachable branches.
4. **Shared Contracts**: Put shared Zod schemas, inferred TypeScript types, brand config (`PURAVI`), and constants in `packages/shared`. Never duplicate validation schemas across apps.
5. **Consistent Folder Naming**: Use kebab-case for file and folder names (except React component files which use PascalCase, e.g., `ProductCard.tsx`).
6. **Conventional Commits**: Format commit messages as `feat(scope): ...`, `fix(scope): ...`, `chore(scope): ...`, `security(scope): ...`, `test(scope): ...`, `docs(scope): ...`.
7. **No Hardcoded Secrets**: Never commit API keys, JWT secrets, DB passwords, or webhook secrets. Always read from validated `env` config.
