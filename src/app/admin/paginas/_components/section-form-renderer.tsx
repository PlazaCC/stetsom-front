"use client";

import type { I18nString, ProductCardItem } from "@/api/stetsom/model";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import { RichI18nInput } from "@/components/editor/block-text/rich-i18n-input";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import { I18nLocaleGroup } from "@/app/admin/_components/crud/i18n-locale-group";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LibraryAssetPicker } from "@/app/admin/_components/crud/library-asset-picker";
import type { LibraryAssetRef } from "@/app/admin/_components/crud/library-asset-ref";
import { SortableList } from "@/app/admin/_components/crud/sortable-list";
import { Plus, Trash2 } from "lucide-react";
import { getApiProductsAdminId, useGetApiCategoriesAdmin } from "@/api/stetsom";
import { useQueries } from "@tanstack/react-query";
import { useGetApiProducts } from "@/api/stetsom";
import type { FieldSpec } from "./section-field-spec";
import { PageIconField } from "./page-icon-field";
import { FaqItemsField } from "./faq-items-field";
import {
  featuredTabError,
  type FeaturedTabDraft,
} from "./featured-tabs-validation";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { cn } from "@/lib/utils";
import { decodeHtmlEntities, stripHtmlTags } from "@/lib/utils/plain-text";
import { invalidLocales, VIDEO_LINK_ERROR } from "./section-field-validation";
import { FieldError } from "@/components/ui/field";
import { useEffect, useState } from "react";

type Data = Record<string, unknown>;
type Item = Record<string, unknown>;

/** Coerce any persisted value into an editable I18nString ({ pt, en?, es? }). */
function asI18n(value: unknown): I18nString {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as I18nString;
  }
  if (typeof value === "string") return { pt: value };
  return { pt: "" };
}

function asStr(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function newId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  const randomBytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(randomBytes);
  const randomId = Array.from(randomBytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `id-${randomId}`;
}

/** Initial drag id; ListField keeps it attached to the item during edits. */
function itemId(item: Item, index: number): string {
  const id = item.id;
  return typeof id === "string" && id ? id : `idx-${index}`;
}

function collectLocalizedValues(fields: FieldSpec[], data: Data): I18nString[] {
  return fields.flatMap((field) => {
    if (
      field.visibleWhen &&
      data[field.visibleWhen.key] !== field.visibleWhen.value
    ) {
      return [];
    }
    if (field.kind === "i18n") return [asI18n(data[field.key])];
    if (field.kind === "group") {
      const group = data[field.key];
      return group && typeof group === "object" && !Array.isArray(group)
        ? collectLocalizedValues(field.fields, group as Data)
        : [];
    }
    if (field.kind === "list") {
      const items = data[field.key];
      return Array.isArray(items)
        ? items.flatMap((item) =>
            item && typeof item === "object"
              ? collectLocalizedValues(field.itemFields, item as Data)
              : [],
          )
        : [];
    }
    return [];
  });
}

function collectLocalizedErrors(
  fields: FieldSpec[],
  data: Data,
): Partial<Record<"pt" | "en" | "es", string>> {
  const errors: Partial<Record<"pt" | "en" | "es", string>> = {};
  for (const field of fields) {
    if (
      field.visibleWhen &&
      data[field.visibleWhen.key] !== field.visibleWhen.value
    ) {
      continue;
    }
    if (field.kind === "i18n") {
      for (const [locale, invalid] of Object.entries(
        invalidLocales(field, data[field.key]),
      )) {
        if (invalid && !errors[locale as "pt" | "en" | "es"]) {
          errors[locale as "pt" | "en" | "es"] = VIDEO_LINK_ERROR;
        }
      }
    } else if (field.kind === "group") {
      const group = data[field.key];
      if (group && typeof group === "object" && !Array.isArray(group)) {
        Object.assign(
          errors,
          mergeLocaleErrors(
            errors,
            collectLocalizedErrors(field.fields, group as Data),
          ),
        );
      }
    } else if (field.kind === "list" && Array.isArray(data[field.key])) {
      for (const item of data[field.key] as unknown[]) {
        if (item && typeof item === "object") {
          Object.assign(
            errors,
            mergeLocaleErrors(
              errors,
              collectLocalizedErrors(field.itemFields, item as Data),
            ),
          );
        }
      }
    }
  }
  return errors;
}

function mergeLocaleErrors(
  current: Partial<Record<"pt" | "en" | "es", string>>,
  next: Partial<Record<"pt" | "en" | "es", string>>,
) {
  return {
    pt: current.pt ?? next.pt,
    en: current.en ?? next.en,
    es: current.es ?? next.es,
  };
}

interface FieldProps {
  field: FieldSpec;
  data: Data;
  onChange: (data: Data) => void;
  /** Show validation messages — set after a blocked save attempt. */
  showErrors?: boolean;
}

function Field({ field, data, onChange, showErrors }: FieldProps) {
  if (
    field.visibleWhen &&
    data[field.visibleWhen.key] !== field.visibleWhen.value
  ) {
    return null;
  }
  switch (field.kind) {
    case "i18n": {
      const invalid = invalidLocales(field, data[field.key]);
      const invalidLabels = Object.keys(invalid).map((l) => l.toUpperCase());
      return (
        <div className="space-y-1.5">
          {field.rich ? (
            <RichI18nInput
              variant={field.rich}
              label={field.label}
              value={asI18n(data[field.key])}
              onChange={(v) => onChange({ ...data, [field.key]: v })}
            />
          ) : (
            <I18nInput
              label={field.label}
              multiline={field.multiline}
              type={field.inputType}
              placeholder={field.placeholder}
              invalid={invalid}
              value={asI18n(data[field.key])}
              onChange={(v) => onChange({ ...data, [field.key]: v })}
            />
          )}
          {invalidLabels.length > 0 && (
            <FieldError>
              {invalidLabels.join(", ")}: {VIDEO_LINK_ERROR}
            </FieldError>
          )}
        </div>
      );
    }

    case "text":
      return (
        <div>
          <AdminLabel>{field.label}</AdminLabel>
          <Input
            type={field.inputType ?? "text"}
            placeholder={field.placeholder}
            value={asStr(data[field.key])}
            onChange={(e) => onChange({ ...data, [field.key]: e.target.value })}
          />
        </div>
      );

    case "icon":
      return (
        <PageIconField
          label={field.label}
          value={asStr(data[field.key])}
          onChange={(value) => onChange({ ...data, [field.key]: value })}
        />
      );

    case "select":
      return (
        <div>
          <AdminLabel>{field.label}</AdminLabel>
          <Select
            value={asStr(data[field.key])}
            onValueChange={(value) =>
              onChange({ ...data, [field.key]: value ?? "" })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">—</SelectItem>
              {field.options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case "asset": {
      // Store the library ID as the source of truth and keep its current URL as
      // a compatibility fallback for existing page renderers and previews.
      const libraryIdKey =
        field.key === "url"
          ? "library_id"
          : field.key.replace(/_url$/, "_library_id");
      const value: LibraryAssetRef = {
        library_id: asStr(data[libraryIdKey]),
        file_url: asStr(data[field.key]),
      };
      return (
        <LibraryAssetPicker
          label={field.label}
          type={field.assetType ?? "IMAGE"}
          listTypes={field.listTypes}
          variant={field.variant ?? "image"}
          accept={field.accept}
          hint={field.hint}
          value={value}
          onChange={(asset) => {
            const next = { ...data };
            if (asset) {
              next[libraryIdKey] = asset.library_id;
              next[field.key] = asset.file_url;
            } else {
              delete next[libraryIdKey];
              delete next[field.key];
            }
            onChange(next);
          }}
        />
      );
    }

    case "group": {
      const group =
        data[field.key] && typeof data[field.key] === "object"
          ? (data[field.key] as Data)
          : {};
      return (
        <div className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {field.label}
          </p>
          {field.fields.map((sub) => (
            <Field
              key={sub.key}
              field={sub}
              data={group}
              showErrors={showErrors}
              onChange={(next) => onChange({ ...data, [field.key]: next })}
            />
          ))}
        </div>
      );
    }

    case "featured-tabs":
      return (
        <FeaturedTabsField
          data={data}
          field={field}
          onChange={onChange}
          showErrors={showErrors}
        />
      );

    case "stringList":
      return <StringListField field={field} data={data} onChange={onChange} />;

    case "list":
      return (
        <ListField
          field={field}
          data={data}
          onChange={onChange}
          showErrors={showErrors}
        />
      );

    case "faq-items":
      return <FaqItemsField field={field} />;

    default:
      return null;
  }
}

function FeaturedTabsField({
  field,
  data,
  onChange,
  showErrors,
}: {
  field: Extract<FieldSpec, { kind: "featured-tabs" }>;
  data: Data;
  onChange: (data: Data) => void;
  showErrors?: boolean;
}) {
  const categoriesQuery = useGetApiCategoriesAdmin();
  const savedTabs = Array.isArray(data[field.key])
    ? (data[field.key] as FeaturedTabDraft[])
    : [];
  const categories = (categoriesQuery.data ?? []).map((category) => ({
    id: category.id,
    name: category.name.pt,
    slug: category.slug.pt,
  }));
  const tabs: FeaturedTabDraft[] = [
    ...(!savedTabs.some((tab) => tab.category_id === "novidades")
      ? [
          {
            category_id: "novidades",
            mode: "recent" as const,
            hidden: data.show_novelties_tab !== true,
            product_ids: [],
          },
        ]
      : []),
    ...savedTabs.filter(
      (tab) =>
        tab.category_id === "novidades" ||
        categories.some((category) => category.id === tab.category_id),
    ),
    ...categories
      .filter(
        (category) => !savedTabs.some((tab) => tab.category_id === category.id),
      )
      .map((category) => ({
        category_id: category.id,
        mode: "recent" as const,
        product_ids: [],
      })),
  ];

  function setTabs(next: FeaturedTabDraft[]) {
    onChange({ ...data, [field.key]: next });
  }

  if (categoriesQuery.isPending) {
    return (
      <p className="text-sm text-muted-foreground">Carregando categorias...</p>
    );
  }
  if (categoriesQuery.isError) {
    return (
      <div className="space-y-2 text-sm">
        <p className="text-destructive">
          Não foi possível carregar as categorias.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void categoriesQuery.refetch()}
        >
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AdminLabel>{field.label}</AdminLabel>
      <SortableList
        items={tabs.map((tab, index) => ({
          tab,
          index,
          key: `${tab.category_id}-${index}`,
        }))}
        getId={(item) => item.key}
        onReorder={(items) => setTabs(items.map((item) => item.tab))}
        renderItem={({ tab, index }, handle) => {
          const category =
            tab.category_id === "novidades"
              ? { id: "novidades", name: "Novidades", slug: "" }
              : categories.find((item) => item.id === tab.category_id);
          return (
            <FeaturedTabEditor
              tab={tab}
              category={category}
              handle={handle}
              error={showErrors ? featuredTabError(tab) : null}
              onChange={(next) =>
                setTabs(
                  tabs.map((item, itemIndex) =>
                    itemIndex === index ? next : item,
                  ),
                )
              }
            />
          );
        }}
      />
    </div>
  );
}

function FeaturedTabEditor({
  tab,
  category,
  handle,
  error,
  onChange,
}: {
  tab: FeaturedTabDraft;
  category?: { id: string; name: string; slug: string };
  handle: React.ReactNode;
  error?: string | null;
  onChange: (tab: FeaturedTabDraft) => void;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);
  const productsQuery = useGetApiProducts(
    {
      category: category?.slug || undefined,
      q: debouncedSearch || undefined,
      include_discontinued: false,
      page: 1,
      pageSize: 100,
      locale: "pt",
    },
    {
      query: {
        enabled:
          !!category && !tab.hidden && (tab.mode ?? "manual") === "manual",
      },
    },
  );
  const selectedResults = useQueries({
    queries: tab.product_ids.map((id) => ({
      queryKey: ["featured-product", id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getApiProductsAdminId(id, signal),
      enabled: !tab.hidden && (tab.mode ?? "manual") === "manual",
    })),
  });
  const products = (productsQuery.data?.items ?? []).filter(
    (product) => !tab.product_ids.includes(product.id),
  );
  const selected = tab.product_ids.map((id, index) => {
    const result = selectedResults[index];
    const product = result?.data?.product;
    return {
      id,
      name:
        product?.name.pt ??
        (result?.isError ? "Produto indisponível" : "Carregando produto..."),
      thumbnail_url:
        product?.images.find((image) => image.order === 0)?.image_url ??
        product?.images[0]?.image_url ??
        null,
    };
  });
  const hasReachedProductLimit = tab.product_ids.length >= 5;

  return (
    <div
      className={cn(
        "space-y-3 rounded-md border bg-muted/30 p-4",
        error ? "border-destructive" : "border-border",
      )}
    >
      <div className="flex items-center gap-2">
        <div className="[&_button]:cursor-grab [&_button]:active:cursor-grabbing">
          {handle}
        </div>
        <span className="flex-1 font-medium">
          {category?.name ?? "Categoria indisponível"}
        </span>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={!tab.hidden}
            onCheckedChange={(checked) =>
              onChange({ ...tab, hidden: checked !== true })
            }
          />{" "}
          Exibir
        </label>
      </div>
      {!tab.hidden && (
        <Select
          value={tab.mode ?? "manual"}
          onValueChange={(mode) => {
            if (mode === "recent" || mode === "manual")
              onChange({ ...tab, mode });
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Últimos produtos</SelectItem>
            <SelectItem value="manual">Selecionar produtos</SelectItem>
          </SelectContent>
        </Select>
      )}
      {!tab.hidden && (tab.mode ?? "manual") === "manual" && category && (
        <Combobox
          items={products}
          value={null}
          itemToStringLabel={(product: ProductCardItem) => product.name}
          inputValue={search}
          onInputValueChange={setSearch}
          onValueChange={(product: ProductCardItem | null) => {
            if (!product || hasReachedProductLimit) return;
            onChange({ ...tab, product_ids: [...tab.product_ids, product.id] });
            setSearch("");
          }}
        >
          {hasReachedProductLimit ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    aria-disabled="true"
                    className="w-full cursor-not-allowed justify-between font-normal opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  />
                }
              >
                Adicionar produto publicado
              </TooltipTrigger>
              <TooltipContent>
                Você atingiu o limite de 5 produtos nesta aba.
              </TooltipContent>
            </Tooltip>
          ) : (
            <ComboboxTrigger
              render={
                <Button
                  variant="outline"
                  className="w-full justify-between font-normal"
                >
                  <ComboboxValue>
                    {() => "Adicionar produto publicado"}
                  </ComboboxValue>
                </Button>
              }
            />
          )}
          <ComboboxContent>
            <ComboboxInput
              showTrigger={false}
              placeholder="Buscar por nome ou EAN"
            />
            <ComboboxEmpty>Nenhum produto encontrado.</ComboboxEmpty>
            <ComboboxList>
              {(product: ProductCardItem) => (
                <ComboboxItem key={product.id} value={product}>
                  <span className="flex items-center gap-2">
                    <span className="size-8 shrink-0 overflow-hidden rounded bg-muted">
                      {product.thumbnail_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.thumbnail_url}
                          alt=""
                          className="size-full object-cover"
                        />
                      )}
                    </span>
                    <span className="truncate">
                      {product.name}
                      {product.sku ? ` (${product.sku})` : ""}
                    </span>
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      )}
      {!tab.hidden && (tab.mode ?? "manual") === "manual" && (
        <SortableList
          items={selected.map((product) => product!).filter(Boolean)}
          getId={(product) => product.id}
          onReorder={(items) =>
            onChange({
              ...tab,
              product_ids: items.map((product) => product.id),
            })
          }
          renderItem={(product, handle) => (
            <div className="rounded border border-border bg-card p-2 text-sm">
              <div className="flex items-center gap-2">
                {handle}
                <span className="size-11 shrink-0 overflow-hidden rounded bg-muted">
                  {product.thumbnail_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.thumbnail_url}
                      alt=""
                      className="size-full object-cover"
                    />
                  )}
                </span>
                <span className="truncate">{product.name}</span>
                <button
                  type="button"
                  className="ml-auto text-muted-foreground hover:text-destructive"
                  aria-label={`Remover ${product.name} da seleção`}
                  onClick={() =>
                    onChange({
                      ...tab,
                      product_ids: tab.product_ids.filter(
                        (id) => id !== product.id,
                      ),
                      covers: tab.covers?.filter(
                        (cover) => cover.product_id !== product.id,
                      ),
                    })
                  }
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <LibraryAssetPicker
                className="mt-2"
                label="Minicapa do destaque (opcional)"
                type="FEATURED_PRODUCT_COVER"
                value={{
                  library_id: tab.covers?.find(
                    (cover) => cover.product_id === product.id,
                  )?.cover_library_id,
                }}
                hint="Capa 1:1, ideal 1200 × 1200 px. Com cover, zoom de 5% e cantos arredondados, reserve 13% de cada borda."
                onChange={(asset) =>
                  onChange({
                    ...tab,
                    covers: [
                      ...(tab.covers ?? []).filter(
                        (cover) => cover.product_id !== product.id,
                      ),
                      ...(asset
                        ? [
                            {
                              product_id: product.id,
                              cover_library_id: asset.library_id,
                            },
                          ]
                        : []),
                    ],
                  })
                }
              />
            </div>
          )}
        />
      )}
      {!tab.hidden && (tab.mode ?? "manual") === "manual" && (
        <p className="text-xs text-muted-foreground">
          Selecione de 1 a 5 produtos. A ordem define destaque e grade.
        </p>
      )}
      <AdminFieldError message={error} />
    </div>
  );
}

function StringListField({
  field,
  data,
  onChange,
}: {
  field: Extract<FieldSpec, { kind: "stringList" }>;
  data: Data;
  onChange: (data: Data) => void;
}) {
  const values: string[] = Array.isArray(data[field.key])
    ? (data[field.key] as unknown[]).map(asStr)
    : [];

  function set(next: string[]) {
    onChange({ ...data, [field.key]: next });
  }

  return (
    <div className="space-y-2">
      <AdminLabel>{field.label}</AdminLabel>
      <SortableList
        items={values.map((value, i) => ({ value, i, key: `s-${i}` }))}
        getId={(it) => it.key}
        onReorder={(next) => set(next.map((it) => it.value))}
        renderItem={(it, handle) => {
          const i = it.i;
          return (
            <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5">
              {handle}
              <Input
                className="border-0 px-1 py-0.5 focus:ring-0"
                placeholder={field.placeholder}
                value={it.value}
                onChange={(e) =>
                  set(values.map((v, j) => (j === i ? e.target.value : v)))
                }
              />
              <button
                type="button"
                aria-label="Remover"
                onClick={() => set(values.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          );
        }}
      />
      <button
        type="button"
        onClick={() => set([...values, ""])}
        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <Plus className="size-4" />
        {field.addLabel}
      </button>
    </div>
  );
}

function ListField({
  field,
  data,
  onChange,
  showErrors,
}: {
  field: Extract<FieldSpec, { kind: "list" }>;
  data: Data;
  onChange: (data: Data) => void;
  showErrors?: boolean;
}) {
  const items: Item[] = Array.isArray(data[field.key])
    ? (data[field.key] as Item[])
    : [];
  const [itemKeys, setItemKeys] = useState(() =>
    items.map((item, index) => itemId(item, index)),
  );

  function set(next: Item[]) {
    onChange({ ...data, [field.key]: next });
  }

  function rowTitle(item: Item, index: number): string {
    if (field.itemTitleKey) {
      const raw = item[field.itemTitleKey];
      const text =
        typeof raw === "string"
          ? raw
          : raw && typeof raw === "object"
            ? asI18n(raw).pt
            : "";
      if (text) return decodeHtmlEntities(stripHtmlTags(text)).trim();
    }
    return `Item ${index + 1}`;
  }

  const indexed = items.map((item, i) => ({ item, i, key: itemKeys[i] }));

  return (
    <div className="space-y-2">
      <AdminLabel>{field.label}</AdminLabel>
      <SortableList
        items={indexed}
        getId={(it) => it.key}
        onReorder={(next) => {
          setItemKeys(next.map((it) => it.key));
          set(next.map((it) => it.item));
        }}
        renderItem={({ item, i }, handle) => (
          <div className="space-y-3 rounded-md border border-border bg-card p-3">
            <div className="flex items-center gap-2">
              {handle}
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-muted-foreground">
                {rowTitle(item, i)}
              </span>
              <button
                type="button"
                aria-label="Remover"
                onClick={() => {
                  setItemKeys((keys) => keys.filter((_, j) => j !== i));
                  set(items.filter((_, j) => j !== i));
                }}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            {field.itemFields.map((sub) => (
              <Field
                key={sub.key}
                field={sub}
                data={item}
                showErrors={showErrors}
                onChange={(next) =>
                  set(items.map((it, j) => (j === i ? next : it)))
                }
              />
            ))}
          </div>
        )}
      />
      <button
        type="button"
        onClick={() => {
          const id = newId();
          setItemKeys((keys) => [...keys, id]);
          set([...items, { id }]);
        }}
        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <Plus className="size-4" />
        {field.addLabel}
      </button>
    </div>
  );
}

interface SectionFormRendererProps {
  fields: FieldSpec[];
  data: Data;
  onChange: (data: Data) => void;
  showErrors?: boolean;
}

export function SectionFormRenderer({
  fields,
  data,
  onChange,
  showErrors,
}: SectionFormRendererProps) {
  const localizedValues = collectLocalizedValues(fields, data);
  const content = (
    <div className="space-y-4">
      {fields.map((field) => (
        <Field
          key={field.key}
          field={field}
          data={data}
          onChange={onChange}
          showErrors={showErrors}
        />
      ))}
    </div>
  );

  if (localizedValues.length < 2) return content;
  return (
    <I18nLocaleGroup
      values={localizedValues}
      errors={collectLocalizedErrors(fields, data)}
    >
      {content}
    </I18nLocaleGroup>
  );
}
