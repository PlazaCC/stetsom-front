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
- When a screen has several translated fields and rich content, use `I18nLocaleGroup` for one shared locale selection across the editing context. Its completeness indicators should consider every grouped field, and its errors should surface on the selector. Do not leave title, slug, and body on independent locale selectors where they can drift out of sync.
- Keep CMS labels and instructions in Brazilian Portuguese. Use concise labels, inline field errors, clear pending/success states, and explicit empty/error states.
- Prefer progressive disclosure for optional or advanced controls. Keep the primary save/publish action visible and consistent with the existing editor footer patterns.
- Preserve create/edit/publish workflows, authorization, API shapes, and map/geodata behavior during refactors; add a focused regression test when a behavior changes.
- Make controls keyboard operable and semantically labeled. Use native buttons and links for actions and navigation, and associate every form label with its control.
