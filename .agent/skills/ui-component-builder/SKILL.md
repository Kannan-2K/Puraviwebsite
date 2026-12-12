---
name: ui-component-builder
description: Guide for building dark streetwear storefront components in apps/storefront using Tailwind design tokens, WCAG AA accessibility, skeleton states, and responsive mobile-first layouts.
---
# UI Component Builder Skill

## 1. Design Tokens (`apps/storefront/tailwind.config.ts`)
- **Colors**: `bg-void` (`#0A0A0B`), `bg-surface` (`#141417`), `bg-elevated` (`#1C1C21`), `border-subtle` (`#27272A`), `text-primary` (`#F4F4F5`), `text-muted` (`#A1A1AA`), `accent-acid` (`#D9FF00`), `accent-danger` (`#FF3B30`).
- **Fonts**: `font-display` (`Space Grotesk`, uppercase tracking-tight for headings/badges) and `font-sans` (`Inter` for body/forms).

## 2. Component Checklist
1. Build in `apps/storefront/src/components/<domain>/<ComponentName>.tsx`.
2. Support keyboard navigation (`Escape` closes modals/drawers, visible `focus-visible:ring-2 focus-visible:ring-accent-acid`).
3. Include a matching `<ComponentName>Skeleton` for async data views.
4. Use `loading="lazy"` and explicit `aspect-[4/5]` containers for product imagery to prevent Cumulative Layout Shift (CLS).
5. Never use inline `style={{ ... }}` attributes.
