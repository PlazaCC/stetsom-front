# Sonar findings: Stetsom Frontend

> Generated from the local SonarQube API on 2026-12-03T07:01:35.393Z. This report is committed so developers and coding agents can review findings without hosted Sonar access. Do not edit findings manually; run `pnpm sonar`.

| Severity | Type | Rule | Location | Finding |
| --- | --- | --- | --- | --- |
| MAJOR | BUG | typescript:S3923 | `src/app/[locale]/(site)/_components/featured-tab-strip.tsx:48` | This conditional operation returns the same value whether the condition is "true" or "false". |
| MAJOR | CODE_SMELL | typescript:S6848 | `src/app/[locale]/(site)/produto/[slug]/_components/product-detail-view.tsx:153` | Avoid non-native interactive elements. If using native HTML is not possible, add an appropriate role and support for tabbing, mouse, keyboard, and touch inputs to an interactive content element. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/produto/[slug]/page.tsx:34` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/[locale]/(site)/produtos/_components/catalog-filter-fields.tsx:130` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/[locale]/(site)/produtos/_components/catalog-filter-fields.tsx:146` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/[locale]/(site)/produtos/_components/catalog-filter-fields.tsx:186` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/[locale]/(site)/produtos/_components/catalog-filter-fields.tsx:230` | `tabIndex` should only be declared on interactive elements. |
| CRITICAL | VULNERABILITY | typescript:S5852 | `src/app/[locale]/(site)/sobre/_components/about-hero-section.tsx:10` | Fix this regular expression that is vulnerable to exponential backtracking, as it can lead to denial of service. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/sobre/_components/quality-video-hero.tsx:133` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S6848 | `src/app/[locale]/(site)/sobre/_components/quality-video-hero.tsx:183` | Avoid non-native interactive elements. If using native HTML is not possible, add an appropriate role and support for tabbing, mouse, keyboard, and touch inputs to an interactive content element. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/sobre/_components/timeline-carousel-card.tsx:39` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/sobre/_components/timeline-carousel-card.tsx:48` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/suporte/_components/support-cards.tsx:36` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/suporte/_components/support-cards.tsx:73` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/[locale]/(site)/suporte/_components/support-cards.tsx:76` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S6848 | `src/app/admin/_components/admin-sidebar.tsx:193` | Avoid non-native interactive elements. If using native HTML is not possible, add an appropriate role and support for tabbing, mouse, keyboard, and touch inputs to an interactive content element. |
| MAJOR | CODE_SMELL | typescript:S6848 | `src/app/admin/_components/crud/admin-tag-input.tsx:44` | Avoid non-native interactive elements. If using native HTML is not possible, add an appropriate role and support for tabbing, mouse, keyboard, and touch inputs to an interactive content element. |
| MAJOR | CODE_SMELL | typescript:S6848 | `src/app/admin/_components/crud/block-manager.tsx:284` | Avoid non-native interactive elements. If using native HTML is not possible, add an appropriate role and support for tabbing, mouse, keyboard, and touch inputs to an interactive content element. |
| MAJOR | CODE_SMELL | typescript:S6848 | `src/app/admin/_components/crud/block-manager.tsx:288` | Avoid non-native interactive elements. If using native HTML is not possible, add an appropriate role and support for tabbing, mouse, keyboard, and touch inputs to an interactive content element. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/block-style-form.tsx:83` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/block-style-form.tsx:101` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/block-style-form.tsx:125` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/block-style-form.tsx:138` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:63` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:71` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:95` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:142` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:150` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:157` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:191` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:230` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:252` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:261` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:322` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/app/admin/_components/crud/product-block-registry.tsx:343` | A form label must be associated with a control. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/admin/_components/crud/status-badge.tsx:59` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/admin/_components/crud/status-badge.tsx:120` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/admin/_components/product-wizard/spec-table.tsx:718` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/admin/_components/product-wizard/spec-table.tsx:829` | `tabIndex` should only be declared on interactive elements. |
| MINOR | CODE_SMELL | typescript:S7773 | `src/app/admin/_components/session-expiry-warning.tsx:36` | Prefer `Number.NaN` over `NaN`. |
| MAJOR | BUG | typescript:S9383 | `src/app/admin/_components/session-expiry-warning.tsx:72` | Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator. |
| MAJOR | BUG | typescript:S9383 | `src/app/admin/_components/session-expiry-warning.tsx:74` | Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/admin/configuracoes/_components/legal-pages-content.tsx:183` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/admin/mensagens/_components/department-routing-modal.tsx:38` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/admin/paginas/_components/banners-summary-panel.tsx:146` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | VULNERABILITY | typescript:S2245 | `src/app/admin/paginas/_components/section-form-renderer.tsx:73` | Make sure that using this pseudorandom number generator is safe here. |
| MAJOR | CODE_SMELL | typescript:S6845 | `src/app/admin/paginas/_components/section-form-renderer.tsx:493` | `tabIndex` should only be declared on interactive elements. |
| MAJOR | BUG | typescript:S7727 | `src/app/admin/paginas/_components/section-form-renderer.tsx:712` | Do not pass function `itemId` directly to `.map(…)`. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/admin/paginas/_components/section-form-renderer.tsx:727` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/app/admin/parceiros/_components/parceiros-content.tsx:93` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| CRITICAL | BUG | typescript:S2871 | `src/app/admin/parceiros/_components/parceiros-content.tsx:743` | Provide a compare function to avoid sorting elements alphabetically. |
| MAJOR | BUG | css:S4656 | `src/app/globals.css:259` | Duplicate property "border" |
| MAJOR | CODE_SMELL | typescript:S6853 | `src/components/ui/label.tsx:9` | A form label must be associated with a control. |
| MAJOR | BUG | typescript:S3923 | `src/components/ui/section-label.tsx:26` | This conditional operation returns the same value whether the condition is "true" or "false". |
| MAJOR | BUG | typescript:S3923 | `src/components/ui/section-label.tsx:31` | This conditional operation returns the same value whether the condition is "true" or "false". |
| MAJOR | CODE_SMELL | typescript:S7767 | `src/hooks/use-local-draft.ts:65` | Use `Math.trunc` instead of `\| 0`. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/lib/redirects/path.ts:40` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/lib/utils/block-text.ts:30` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/lib/utils/product.ts:305` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/lib/utils/product.ts:307` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
| MAJOR | CODE_SMELL | typescript:S8786 | `src/lib/warranty-float.ts:38` | Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking. |
