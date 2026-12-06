---
description: 'Use when building admin forms, content editors, upload flows, or handling API errors. Covers I18nInput, BlockManager, SortableList, upload hooks, error handling, and the BFF proxy contract.'
applyTo: 'src/app/admin/**/*.{ts,tsx}'
---

# Admin Components — Reusable Primitives & Patterns

## Multi-Language Input

Use `<I18nInput>` for every field that accepts multilingual content. It renders locale tabs (PT/EN/ES with flag icons) and manages `I18nString { pt, en?, es? }` state:

```tsx
<I18nInput label="Nome" required value={name} onChange={setName} multiline />
```

- Use `required` to show the required-field asterisk. The default native
  required locale is PT; pass `requiredLocale="any"` when the rule accepts any
  one complete translation. Validate that group in the form and show field
  errors on the locale tabs and active control.
- Unfilled locales show a blue indicator dot
- Edit one locale at a time; do not render PT/EN/ES text fields side by side
- Switching locale preserves values already entered in the other locales
- Every translated field owns its locale selector. Do not use a shared selector
  that changes multiple fields at once; this keeps locale controls next to the
  field they edit and lets each field retain its own active locale.
- Pass `multiline` for long-form text (renders `<Textarea>`)
- Never use `<Input>` or `<Textarea>` directly for `I18nString` fields

## Block Content Editor

Model content blocks as a typed `BlockRegistry`:

```tsx
const MY_BLOCK_REGISTRY: BlockDefinition[] = [
  { type: "TEXT", label: "Texto", icon: Type, defaultData: { content: "" }, Form: TextBlockForm },
  // ...
]
```

- Consume generically via `<BlockManager registry={MY_BLOCK_REGISTRY}>` for add/reorder/select/edit/delete
- Each block type defines its own `Form` render-prop component
- Use shared `<BlockStyleForm>` for cross-cutting styling (fullWidth, background, custom CSS)
- Define the registry in a single file per domain

## Drag-and-Drop Reordering

Use `<SortableList>` built on `@dnd-kit`:

```tsx
<SortableList
  items={items} getId={(item) => item.id}
  onReorder={setItems}
  renderItem={(item, handle) => (
    <div>{handle} {item.name}</div>
  )}
/>
```

- `renderItem` lets each consumer place the drag `handle` (a `<GripVertical>` button) wherever desired
- Re-invalidate the query after each reorder to keep server state in sync

For a complete CMS reorder workflow, use the shared Admin wrappers instead of
assembling a feature-local dialog:

- `<AdminReorderDialog>` — launched from a table action; omit `movableItemId`
  when every item may move.
- `<AdminReorderField>` — used inside an edit form; pass `currentItemId` so only
  that record is draggable while every other record remains a drop target. Its
  `onChange` callback updates only the owning form's draft; never call an API
  from the position dialog. Persist the staged order through the form's normal
  submit path, after validation succeeds.
- Both wrappers include arrow controls as an accessible alternative to drag.
- Display positions as `1..n`; keep zero-based `order` values as an API detail.
- Reordering a filtered or incomplete page is ambiguous. Load the complete
  orderable collection or disable the action.

For reorderable CMS tables, use the optional `reorder` prop on
`<AdminDataTable>`. It adds a standard `GripVertical` handle and makes the
whole row a drop target while keeping the handle as the only drag activator.
The callback must return a promise; the table updates optimistically and
restores the previous order when that promise rejects. Keep reordering disabled
when the table does not contain the complete orderable collection.

## Admin Action Dialog

Use `<AdminActionDialog>` from `admin-action-dialog.tsx` for non-destructive
form and action modals. It standardizes a fixed header and footer, a vertically
scrollable body, maximum viewport height, action placement and pending states.
Do not duplicate `max-h`, `overflow-y-auto`, header padding or footer button
placement in feature-local dialogs. Keep `<AdminConfirmDialog>` for destructive
confirmations.

## Upload Flows

| Hook | When to use |
|---|---|
| `useLibraryUpload` | Library assets (Fotos, Manuais, 3D models) — full presign → PUT → complete flow |
| `useInlineUpload` | Inline/pre-negotiated uploads (banner images with pre-obtained presign slots) |
| `postApiProductsIdImages` | Product images — presign URL returned as part of the image creation response |

All hooks manage progress states (idle → presigning → uploading → registering → done/error), concurrency, and preview URL lifecycle.

## API Error Handling

Display API errors using the admin toast pattern:

```tsx
const { apiError } = useAdminToast()
try {
  await createMutation.mutateAsync(payload)
} catch (error) {
  apiError(error, "Erro ao salvar")
}
```

- `useAdminToast().apiError(error, fallback)` maps Orval error codes to user-facing messages via `getApiErrorMessage`
- For per-field inline errors, use `<AdminFieldError>`
- For API-backed forms, use `useApiFormErrors().capture(error)` and pass its
  locale-specific messages to `I18nInput` or `AdminFieldError`. Keep the toast
  summary actionable; never discard safe `error.fields` or replace field
  validation with a generic error.
- Mark every required control with `required` on `AdminLabel` or
  `I18nInput`. Group requirements (such as at least one complete locale) still
  need the asterisk and a clear form-level explanation.

## BFF Proxy Contract

`/api/bff/[...path]` is a transparent passthrough proxy:

- Reads `admin_token` HttpOnly cookie, forwards as `Authorization: Bearer` header
- Forwards `content-type`, request body, and pass-through headers (`x-request-id`, rate-limit)
- Handles 204/205/304 responses correctly (no body)
- Preserves JSON vs text content types
- Rejects path traversal attacks
- In mock mode (`USE_MOCK_DATA=1`): GETs from mock fixtures, mutations return `{ _mock: true }`

**Do not** add per-path guards to the BFF — auth is enforced upstream by stetsom-api.
