---
trigger: always_on
---
# UI Rules (Storefront & Admin)

1. **Design Tokens**: Define colors, typography, spacing, and shadows in `tailwind.config.ts`. Never use arbitrary inline `style={{ ... }}` attributes for layout or theming.
2. **Aesthetic (Storefront)**: Dark streetwear theme (`#0A0A0B` canvas, `#141417` surface, `#F4F4F5` text, `#D9FF00` acid-lime primary accent, `#FF3B30` alert/drop accent), bold display font (`Space Grotesk` / `Syne`) + clean body font (`Inter`), crisp grid cards, smooth hover scale/image swap, skeleton loaders.
3. **Accessibility (WCAG AA)**:
   - Minimum 4.5:1 contrast for normal text, 3:1 for large text.
   - Semantic HTML (`header`, `main`, `nav`, `article`, `footer`), proper `alt` text on images, `aria-label` on icon buttons, keyboard-navigable modals/drawers with focus management.
4. **Responsive & Mobile-First**: Build mobile layouts first (`sm:`, `md:`, `lg:`, `xl:`). No horizontal overflow at 375px viewport.
5. **Reusable Component Library**: Build shared primitives (`Button`, `Input`, `Select`, `Badge`, `Modal`, `Drawer`, `Skeleton`, `DataTable`) in `src/components/ui/` before composing pages.
6. **SEO & Performance (Storefront)**: Per-page `<title>`, meta description, Open Graph tags, `sitemap.xml`, and `loading="lazy"` on below-the-fold product images.
