---
description: 'Use when building admin forms, content editors, upload flows, or handling API errors. Covers I18nInput, BlockManager, SortableList, upload hooks, error handling, and the BFF proxy contract.'
applyTo: 'src/app/admin/**/*.{ts,tsx}'
---

# Admin Components — Reusable Primitives & Patterns

## Form error feedback

- Use `useApiFormErrors` for CMS forms that save through the API. Render field
  messages beside the matching control with `AdminFormField` and
  `AdminFieldError`, including nested field paths.
- Give each control a stable `id` and matching label. Set `name` or
  `data-field-path` to the API field path and connect error messages with
  `aria-invalid` and `aria-describedby`.
- Show errors without a visible field in a persistent form alert. Keep values
  and the editor open after failure. Clear only the changed field's error.
- Use toasts to confirm success and to report failures for actions without an
  open form. Do not use a toast as the only feedback for a form validation error.

## Dates and scheduling

- Use the shared DateTimePicker for CMS dates that include a time. It stores ISO 8601 instants and displays them in the authenticated user's IANA time zone.
- Use shadcn `Input type="time"` as shown in the official Base UI Date Picker time example. Keep it on a full-width row below the calendar trigger. Do not use `datetime-local`.
- Use the shadcn Calendar with the shared Popover for date-only filters. Keep analytics day boundaries in UTC when the API contract defines UTC days.
- Pass `TZDate` values to Calendar whenever its `timeZone` prop is set; avoid constructing calendar selections from a browser-local `Date`.
- Do not build an instant from a local date string with new Date(date + time). Use Temporal.ZonedDateTime with the user's time zone and reject ambiguous or nonexistent local times.
- Preserve an existing instant's seconds and milliseconds when the editor changes only its date or minute.
- Keep DateTime values as UTC ISO strings in API payloads. MongoDB stores these values as BSON Date.

## Estrutura de telas administrativas

- Cada grupo e cada rota da sidebar deve ter um ícone Lucide representativo da página, declarado em `src/app/admin/_components/admin-navigation.ts`. O ícone é decorativo e sempre acompanha um rótulo visível; mantenha o mesmo tamanho e alinhamento dos demais itens.
- Toda rota administrativa deve seguir o shell do CMS, que fornece navegação, cabeçalho com título e breadcrumb. Registre a nova rota em `src/lib/cms/config.ts` para que esse cabeçalho apresente o rótulo e a hierarquia corretos.
- Use Categorias como referência para CRUD e Banners para listagens filtráveis e editores com publicação. Compare a listagem e o formulário antes de criar ou migrar uma tela.
- Monte a listagem com `AdminPageLayout` e `AdminDataTable`. Use os slots `toolbar` e `action` da tabela para manter busca, filtros e criação com o mesmo alinhamento das referências. Reserve `AdminPageHeader` para páginas com controles fora da tabela.
- Use `AdminFilterBar` na barra da tabela. Use `AdminFilterSearch` para a busca e `AdminFilterSelect` para seletores compactos. Mantenha os controles na mesma linha quando houver espaço e a ação principal à direita em desktop. Reserve o `AdminSelect` de largura total para campos de formulário.
- Exponha filtros frequentes diretamente na barra. Quando houver muitos filtros, use `AdminFilterTrigger` e `AdminFiltersDialog` para os demais, com confirmação, cancelamento e limpeza. Consulte Produtos como referência. Mantenha a contagem e os chips sincronizados com os filtros aplicados. Reinicie a paginação ao alterar um filtro.
- Use `AdminSearchInput`, `AdminRowActions` e `AdminRowAction`. Alinhe o título e as células de Ações à direita. Use a variante primária padrão de `Button` com `size="md"` nas ações principais do topo, igual a “Salvar alterações”. Para navegação, use `AdminPrimaryActionLink`. A cor vem dos tokens `primary` e `primary-foreground`. Use `outline` para ações secundárias e `destructive` para ações destrutivas. Mantenha uma única ação de criação visível em cada estado.
- Em rotas dedicadas de criação e edição, agrupe os campos em `AdminFormSection` com `AdminFormSectionContent`. Use os cabeçalhos, espaçamentos e superfícies compartilhados. Mantenha o editor de conteúdo na largura da seção e empilhe os grupos de campos em telas estreitas.
- Formulários de página usam toda a largura interna de `AdminPageLayout`, sem limites locais como `max-w-*` no contêiner principal. Comece com uma coluna e acrescente grades apenas para grupos relacionados em telas largas.
- Posicione `EditorFooter` no slot de rodapé de `AdminPageLayout`. Use-o para voltar, salvar e acessar ações de edição. Ao migrar um modal, adapte os grupos de campos ao layout da página.
- Reserve o slot `header` fixo de `AdminPageLayout` para ferramentas compactas de listagem que precisem ficar acessíveis durante a rolagem. Títulos, descrições e introduções de editores pertencem ao conteúdo rolável, antes das seções do formulário.
- Use a sidebar como navegação central entre áreas e rotas irmãs do CMS; agrupe destinos relacionados nela e mantenha breadcrumbs para contexto e retorno hierárquico. Não use tabs como substituto da navegação entre páginas. Tabs ficam restritas a contextos específicos dentro de um fluxo ou formulário, como etapas de um wizard ou idiomas de um campo.
- Mantenha no máximo um grupo da sidebar expandido. Ao abrir outro grupo, recolha o anterior; ao navegar, expanda somente o grupo que contém a rota atual e recolha os demais.
- Reserve modais para confirmações e formulários curtos de uma única operação. Use uma rota dedicada quando o editor tiver várias seções, mapa, uploads ou etapas.
- Representantes e Assistências Técnicas têm formulários extensos e ambos devem usar páginas dedicadas de criação e edição, sem abas de navegação entre tipos nessas rotas. Mantenha as abas apenas nas listagens.
- Antes de entregar, compare tabela, filtros, ações, seções do formulário e rodapé com as referências em larguras de desktop e celular.
- Páginas de consulta sem alterações não devem exibir um botão de salvar fictício. Quando houver ação de atualizar ou exportar, use o rodapé fixo do layout somente se essa ação precisar permanecer acessível durante a rolagem.
- Use estados explícitos de carregamento, erro, vazio e sucesso dentro da área de conteúdo, sem substituir o cabeçalho ou o rodapé do shell.
- Projete cada tela começando pelo celular: uma coluna, controles em largura total e rolagem natural. Acrescente colunas, barras densas e regiões fixas somente nos breakpoints em que o conteúdo couber sem aperto ou rolagem horizontal. Confira larguras estreitas e amplas.
- Para a navegação entre rotas, use `src/app/admin/loading.tsx` com `AdminRouteLoading`, que escolhe `AdminDashboardSkeleton`, `AdminRouteSkeleton`, `AdminFormSkeleton`, `AdminAssetGridSkeleton` ou `AdminAnalyticsSkeleton` conforme a rota. Para consultas dentro de uma tela, use o skeleton que acompanha a forma do conteúdo ou `AdminInlineSkeleton`. `AdminDataTable` já apresenta linhas skeleton com a quantidade de colunas da tabela.
- Preserve o shell e o rodapé enquanto os dados carregam. O skeleton deve acompanhar em proporção 1:1 a hierarquia, a quantidade de regiões, as grades, os espaçamentos e os breakpoints do conteúdo que será mostrado. Use o contraste compartilhado de skeleton definido em `admin.css`; não use spinner ou texto “Carregando…” como único estado de tela.
- Use `AdminEmptyState` em coleções vazias. Explique se não há registros ou se a busca/filtros não encontraram resultados e, quando fizer sentido, ofereça uma única ação clara para criar, limpar filtros ou tentar novamente. Não misture estado vazio com erro ou carregamento.
- Prefira rotas próprias para áreas administrativas com finalidade e fluxo distintos. Não coloque uma ferramenta ou domínio independente como aba de uma configuração sem relação direta.

## Relatórios e gráficos administrativos

- Preserve o shell e o fluxo de rolagem padrão do CMS. Limite a altura de tabelas extensas dentro do relatório, com cabeçalho fixo e rolagem por teclado, em vez de criar outra rolagem para a página inteira.
- Todo gráfico precisa de alternativa tabular acessível. Se a escala vertical destacar pequenas variações, identifique isso ao lado do gráfico e mantenha os valores exatos na tabela.
- Mantenha KPIs, gráfico e tabela no mesmo contexto de filtros; use rótulos de negócio e nunca dependa somente da cor para explicar uma variação.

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
