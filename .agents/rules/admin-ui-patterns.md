---
description: 'Use when building admin UI components and layouts. Covers card containers, shadcn data-slot convention, CMS images, dynamic imports, and mutation loading states.'
applyTo: 'src/app/admin/**/*.tsx, src/components/ui/**/*.tsx'
---

# Admin UI Patterns

## Settings Pages and Shell Metadata

- Configuration pages are reached through the admin submenu. Do not repeat that navigation with route tabs.
- Use sidebar groups for sibling CMS routes and breadcrumbs for hierarchy and return context. Tabs are reserved for in-page state such as wizard steps, locale selection, or alternate views of the same content.
- Keep only one sidebar group expanded; opening another group collapses the previous one, and navigation opens only the group containing the current route.
- Give every sidebar group and every route item its own page-relevant Lucide icon in `src/app/admin/_components/admin-navigation.ts`. Keep the icon decorative (the visible label remains the accessible name), use a consistent `size-4 shrink-0`, and do not leave iconless submenu links.
- Give each settings route its own concise title and a matching icon in `src/lib/cms/config.ts`; the shell uses this metadata for the page heading and breadcrumb.
- Keep settings breadcrumbs consistent: `Dashboard > Configurações > Página atual`. The `/admin/configuracoes` root keeps `Dashboard > Configurações`.
- Add a one-line header description only when it adds context beyond the title. Remove duplicate introductory copy from the page body, and avoid repeating the page title in its first section heading.
- Keep section headings focused on their fields and use concise Portuguese copy.

## `data-slot` for shadcn Wrappers

Every `@base-ui/react` wrapper in `src/components/ui/` adds a `data-slot` attribute for debugging and styling:

```tsx
<Button.Primitive data-slot="button" className={...}>
```

## CMS Images — Plain `<img>` with ESLint Disable

User-uploaded CMS assets use plain `<img>` since dimensions are unknown at build time:

```tsx
{/* eslint-disable-next-line @next/next/no-img-element */}
<img src={item.thumbnail_url} alt={item.nome} className="h-20 w-20 rounded object-cover" />
```

`next/image` is reserved for static assets from the `public/` directory.

## Dynamic Imports for Browser-Only Components

Components depending on browser APIs (e.g. `three.js`, WebGL) use `dynamic()` with SSR disabled:

```tsx
const Model3DViewer = dynamic(
  () => import("@/components/ui/model-3d-viewer").then((m) => m.Model3DViewer),
  { ssr: false },
)
```

## Overlays and responsive forms

- Dropdowns, searchable pickers and menus must render through a Portal or the
  project Base UI primitive that portals by default. Never position a large overlay
  inside an `overflow-hidden` form card.
- Use `w-full` controls and mobile-first grids. Short fields may share a row at
  `sm`/`lg`, but must stack at the base breakpoint.
- `LibraryAssetPicker` is the standard asset selector. Product selection uses the
  shared `AdminProductPicker`; do not import picker implementations from another
  feature.
- Related records use a shared table composition with debounce, server filters,
  links and `AdminPagination`.
- Table actions use `AdminRowActions`/`AdminRowAction`; destructive actions use
  the destructive variant and every icon-only action needs a tooltip/title and
  an accessible label.
- Use semantic `StatusBadge` components instead of exposing raw enum values.
- Keep `AdminDataTable` search/filter controls in `toolbar` and primary CTAs in
  `action`; the layout stacks on small screens.

## Home Analytics and Setup Guidance

- Keep the Home Analytics card compact and consistent with the CMS card system. It always shows the last 12 months in one non-interactive chart; do not add date pickers, click-to-filter bars, or summary KPI cards there.
- Show both monthly series together (accesses and product views), with a legend, readable month labels, values on the latest month's bars, and a hover tooltip with both values. Keep the full analytics route as the place for detailed filters and breakdowns.
- Keep the system-status indicator compact in the Home header. Open the detailed health and setup guidance in a modal, with clear status labels and direct links to the related CMS sections.
- Distinguish infrastructure health checks from onboarding steps. A missing company detail/category/product is setup guidance; API, database, storage, mail, auth, and runtime configuration are health checks. Do not present either group as the other.
- Treat failed setup queries as “Não foi possível verificar”, not as missing configuration. For product existence, use the unfiltered admin products payload total; dashboard active-product KPIs do not prove whether any product is registered.
- Keep optional recommendations visually distinct from required attention. See [`docs/admin-home-health.md`](../../docs/admin-home-health.md) for the current data sources, routes, and status behavior.

## Mutation Loading State Naming

- Use `isSaving` for save/publish actions (OR of create + update pending states)
- Use `isPending` for delete actions
- `EditorFooter` receives `isPrimaryLoading` for the primary button state

## Enable/Disable Button Convention

Admin action buttons are enabled when `!isPending`, show a `Loader2` spinner while loading, and update text to "Salvando..."/"Aguarde...":

```tsx
<Button type="submit" disabled={isSaving}>
  {isSaving ? <Loader2 className="animate-spin" /> : null}
  {isSaving ? "Salvando..." : "Salvar"}
</Button>
```

## `key={dataUpdatedAt}` for Reactive Remount

Use `key={dataUpdatedAt}` on child components to force remount when React Query data refetches:

```tsx
return <BannersContent key={dataUpdatedAt} initialBanners={data} />
```

This ensures the child re-initializes with fresh data without deep comparison logic.

## `.catch(fallback satisfies Type)` for Public Pages

Public site data fetches use `.catch()` with `satisfies` for type-safe fallbacks:

```tsx
const data = await getApiPagesSlug("home", { locale }).catch(
  () => fallback satisfies GetApiPagesSlug200,
)
```

This preserves type safety while providing graceful degradation when the API is unavailable.
