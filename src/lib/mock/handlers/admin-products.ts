import type {
  Category,
  CmsProductDetailPayload,
  CmsProductsPayload,
  Product,
  ProductCatalogResponse,
  PublicCategory,
} from "@/api/stetsom/model";

type MockStore = (key: string) => unknown;
type ProductMetadata = Pick<
  Product,
  "created_at" | "is_featured" | "is_spotlight" | "name" | "available_locales"
>;

export function getMockAdminCategories(store: MockStore): Category[] | null {
  const admin = store("categories--admin") as Category[] | null;
  if (admin) return admin;

  // Older dumps only have the public taxonomy. Preserve its IDs for filters.
  const publicCategories = store("categories") as PublicCategory[] | null;
  return (
    publicCategories?.map((category) => ({
      id: category.id,
      name: { pt: category.name },
      slug: category.localized_slugs,
      order: category.order,
      created_at: category.created_at,
      updated_at: category.updated_at,
      lines: category.lines.map((line) => ({
        line_id: line.line_id,
        name: { pt: line.name },
        slug: line.localized_slugs,
        order: line.order,
      })),
    })) ?? null
  );
}

const nameCollator = new Intl.Collator("pt-BR", { sensitivity: "base" });

function readBoolean(params: URLSearchParams, key: string) {
  const value = params.get(key);
  return value === null ? undefined : value === "true" || value === "1";
}

function matchesBoolean(expected: boolean | undefined, actual: boolean) {
  return expected === undefined || expected === actual;
}

export function adminProductsHandler(
  data: unknown,
  params: URLSearchParams,
  store: MockStore,
): CmsProductsPayload {
  const catalog = data as CmsProductsPayload;
  const categories = getMockAdminCategories(store) ?? [];
  const metadata = store("products--admin-meta") as Record<
    string,
    ProductMetadata
  > | null;
  const publicCatalog = store("products") as ProductCatalogResponse | null;
  const publicById = new Map(
    publicCatalog?.items.map((item) => [item.id, item]),
  );
  const categoryId = params.get("category_id");
  const lineId = params.get("line_id");
  const excludeLineId = params.get("exclude_line_id");
  const hasLine = readBoolean(params, "has_line");
  const status = params.get("status");
  const locale = params.get("locale");
  const discontinued = readBoolean(params, "is_discontinued");
  const exported = readBoolean(params, "is_export");
  const featured = readBoolean(params, "is_featured");
  const spotlight = readBoolean(params, "is_spotlight");
  const q = params.get("q")?.trim().toLowerCase();
  const sort = params.get("sort");
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number(params.get("pageSize")) || 20),
  );
  const skip = (page - 1) * pageSize;

  const rows = catalog.items.map((row) => {
    const detail = store(
      `products--admin--${row.id}`,
    ) as CmsProductDetailPayload | null;
    const product = detail?.product;
    const meta = metadata?.[row.id] ?? product;
    const category =
      detail?.category ??
      categories.find(({ name }) => name.pt === row.category);
    const line = category?.lines.find(({ name }) => name.pt === row.line);
    const publicCard = publicById.get(row.id);
    const item = {
      ...row,
      category_id:
        row.category_id ?? product?.category_id ?? category?.id ?? "",
      line_id: row.line_id ?? product?.line_id ?? line?.line_id,
      sku: row.sku ?? product?.sku ?? publicCard?.sku ?? null,
      is_export:
        row.is_export ?? product?.is_export ?? publicCard?.is_export ?? false,
    };
    return {
      item,
      hasLine: Boolean(item.line_id ?? item.line),
      names: Object.values(meta?.name ?? { pt: item.name }),
      languages: meta?.available_locales ?? item.languages,
      featured: meta?.is_featured ?? false,
      spotlight: meta?.is_spotlight ?? false,
      createdAt: meta?.created_at
        ? Date.parse(meta.created_at)
        : Number.parseInt(item.id.slice(0, 8), 16) * 1000 || 0,
    };
  });

  const filtered = rows.filter((row) => {
    const { item, names, languages } = row;
    const matchLocale =
      !locale ||
      languages.includes(locale) ||
      (locale === "pt" && (!languages.length || languages.includes("pt-BR")));
    return (
      (!categoryId || item.category_id === categoryId) &&
      (!lineId || item.line_id === lineId) &&
      (!excludeLineId || hasLine === false || item.line_id !== excludeLineId) &&
      matchesBoolean(hasLine, row.hasLine) &&
      (!status || status === "ALL" || item.status === status) &&
      matchLocale &&
      matchesBoolean(discontinued, item.is_discontinued) &&
      matchesBoolean(exported, item.is_export) &&
      matchesBoolean(featured, row.featured) &&
      matchesBoolean(spotlight, row.spotlight) &&
      (!q ||
        [...names, item.sku, item.slug].some((value) =>
          value?.toLowerCase().includes(q),
        ))
    );
  });

  filtered.sort((a, b) => {
    const idOrder = a.item.id.localeCompare(b.item.id);
    switch (sort) {
      case "name":
        return nameCollator.compare(a.item.name, b.item.name) || idOrder;
      case "oldest":
        return a.createdAt - b.createdAt || idOrder;
      case "newest":
        return b.createdAt - a.createdAt || -idOrder;
      default:
        return (
          Date.parse(b.item.updated_at) - Date.parse(a.item.updated_at) ||
          -idOrder
        );
    }
  });

  const total = filtered.length;
  return {
    title: catalog.title,
    subtitle:
      total === 1 ? "1 produto cadastrado" : `${total} produtos cadastrados`,
    items: filtered.slice(skip, skip + pageSize).map(({ item }) => item),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}
