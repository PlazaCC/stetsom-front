---
description: 'Use when refactoring or extending the CMS. Covers simple feature boundaries, Next.js presentation layers, API adapters, localized fields, and consistent admin UX.'
applyTo: 'src/app/admin/**/*.{ts,tsx}'
---

# CMS Architecture and UX

- Keep route files focused on page composition and presentation. Put reusable feature decisions and data transformations in small feature utilities or application functions that can be tested without rendering a page.
- Keep server components by default. Introduce client components only where interaction, browser APIs, or client data hooks require them.
- Treat the Orval-generated API models and hooks as the contract. Do not duplicate API payload types or add frontend-only fields.
- Keep transport concerns in the BFF/API client boundary. Shared UI primitives must not call feature-specific API hooks.
- Prefer existing CMS primitives for forms, errors, dialogs, tables, upload, reorder, and toasts. Extract a shared primitive only when multiple real flows share the same behavior.
- For multilingual values, use `I18nInput` or `RichI18nInput`: show one locale at a time, keep Portuguese required, preserve unedited translations, and make missing or invalid translations visible on the locale selector. Never put PT/EN/ES text boxes side by side in one form.
- Give every translated field its own `I18nInput` or `RichI18nInput` selector. Do not couple several fields to one locale selector; each field should show its own missing/invalid locale state and active translation.
- Keep CMS labels and instructions in Brazilian Portuguese. Use concise labels, inline field errors, clear pending/success states, and explicit empty/error states.
- Prefer progressive disclosure for optional or advanced controls. Keep the primary save/publish action visible and consistent with the existing editor footer patterns.
- Preserve create/edit/publish workflows, authorization, API shapes, and map/geodata behavior during refactors; add a focused regression test when a behavior changes.
- Make controls keyboard operable and semantically labeled. Use native buttons and links for actions and navigation, and associate every form label with its control.
- Design every CMS screen mobile-first. Start with a readable single-column flow, full-width controls, and natural page scrolling; add columns, fixed regions, and denser toolbars only at breakpoints where they fit. Verify narrow and wide layouts and prevent horizontal overflow.
- Use the shared `AdminRouteLoading` route fallback and the matching `AdminDashboardSkeleton`, `AdminRouteSkeleton`, `AdminFormSkeleton`, `AdminInlineSkeleton`, `AdminAssetGridSkeleton`, or `AdminAnalyticsSkeleton` for data loading. Keep the CMS shell and editor footer in place, and match the skeleton's hierarchy, number of regions, grid proportions, spacing, and responsive breakpoints to the screen it replaces. Keep the skeleton visible against its surface using the CMS skeleton contrast token in `admin.css`. Do not use a page-level spinner or a generic “Carregando…” message as the only loading UI.
- For list loading, use `AdminDataTable`'s column-shaped row skeleton. Keep error, loading, and empty states mutually exclusive; loading data must never flash an empty state.
- Use `AdminEmptyState` for empty collections. Explain whether the collection has no records or filters returned no matches, then offer one relevant next action (create, clear filters, or retry) when available. Do not show a create action when the user cannot create records.
