---
description: 'Use when creating, moving, or refactoring React components. Covers Server vs Client decision, folder structure, dummy/presentational pattern, composable vs monolithic, subcomponent extraction.'
applyTo: 'src/**/*.{ts,tsx}'
---

# Component Architecture

## Component Basics

- **Server Component by default** — add `"use client"` only for: event handlers, state/effect hooks, browser APIs, `usePathname`
- Named exports for all components except `page.tsx` and `layout.tsx` (default export)
- Use `cn()` from `@/lib/utils` for conditional Tailwind class merging
- Static data constants at the top of the file in `SCREAMING_SNAKE_CASE`
- Avoid excessive prop drilling — prefer component composition
- Keep JSX readable: extract sections larger than one responsibility into named
  components. Avoid nested ternaries; calculate display state before `return` or
  use early-return components.
- Keep each component and hook focused on one user-facing responsibility. A
  client component must not combine transport, workflow rules, browser URL
  handling, form state, validation, and every visual state in one module. Put
  workflow state and transitions in a focused hook or application function,
  request details behind the existing BFF/API boundary, and substantial visual
  sections in small components.
- Before extending a file, inspect its current responsibilities and control
  flow. Extract a cohesive unit when it has its own state/effect, a distinct
  workflow branch, or repeated decision logic. Do not keep appending modes to a
  component that already coordinates several unrelated flows.
- Prefer guard clauses, named predicates, and `switch` statements for mutually
  exclusive modes. Avoid nested ternaries and long conditional JSX. When a
  function accumulates several branches, move each cohesive behavior into a
  named function or component rather than compressing the conditions.
- Keep functions small enough that their purpose and complete control flow are
  easy to inspect. If a function needs several unrelated pieces of state or
  many branches to describe its behavior, split it along workflow boundaries.
- Apply DRY to stable, repeated behavior. Keep one source of truth for shared
  validation and transitions, but avoid generic abstractions that hide the
  domain flow or add indirection without reducing real duplication.
- Follow dependency direction: presentation components receive data and
  callbacks, feature hooks/application functions coordinate user workflows,
  and infrastructure modules own network or browser integration. Do not make
  reusable UI primitives depend on feature APIs or persistence details.
- When reviewing a staged change, inspect modified components for accumulated
  responsibilities and nested conditionals even when lint and typecheck pass.
  Refactor the design before adding another branch or mode.
- Components shared by two Admin features belong in
  `src/app/admin/_components/`, never in a feature's `_components/` folder.
- Keep one source of truth for repeated UI behavior. Reuse an existing component
  or extract a shared one when multiple real call sites need it; avoid speculative
  abstractions that add indirection without reducing duplication.

## Folder Structure — Three Destinations

| Folder | Purpose | Rules |
|---|---|---|
| `src/components/ui/` | Global reusable primitives | Dummy/presentational only; no data hooks; usable in 2+ routes |
| `src/components/` | Infrastructure | Providers, context wrappers only — no visual UI |
| `src/app/[route]/_components/` | Route-co-located sections | May contain data hooks; not imported by other routes |

If a `_components/` file is needed in 2+ routes → move to `components/ui/`.

## Dummy Components (Presentational)

Components in `components/ui/` receive data via props and render UI only:
- No `useQuery`, `useCatalogProducts`, or other data hooks
- No business side-effects
- `useRouter` / `usePathname` only in explicit navigation components (Header, LanguageSwitcher)
- Accepted exception: `header/header-search.tsx` + `header/use-search-suggestions.ts` call `useGetApiProducts` directly — they are tightly coupled to the global `Header` (itself already an exception for navigation hooks) and are never reused outside it, so relocating them to a route-scoped `_components/` folder would add indirection without reducing coupling

```tsx
// ❌ Data logic in a primitive
export function FeaturedProducts() {
  const { data } = useCatalogProducts() // data must come from props
}
// ✅ Container in the route fetches, primitive renders
export function FeaturedProducts({ products }: FeaturedProductsProps) {
  return <div>...</div>
}
```

## Subcomponent Extraction

| Situation | Action |
|---|---|
| File > 150 lines | Evaluate subcomponent extraction |
| Subcomponent has its own state/effect | Extract to separate file — mandatory |
| Visual-only, not reusable | Can stay in file as internal function (below main export) |
| Reusable in 2+ places | Extract to `components/ui/` — mandatory |

## Composable vs Monolithic

| Pattern | Where | Example |
|---|---|---|
| Composable | `components/ui/` | `navigation-menu.tsx` (Root, List, Item, Trigger, Content — each usable independently) |
| Atomic | `components/ui/` | `button.tsx`, `product-card.tsx`, `container.tsx` |
| Monolithic container | `_components/` | `catalog-content.tsx`, `hero-carousel.tsx` |

Never put feature-specific business logic inside a `components/ui/` primitive.
