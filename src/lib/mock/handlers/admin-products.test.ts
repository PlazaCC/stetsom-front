import type { CmsProductRow } from "@/api/stetsom/model";
import { expect, test } from "vitest";
import { adminProductsHandler } from "./admin-products";

test("uses dump metadata to filter all sampled rows and sort by creation date", () => {
  const base = {
    category_id: "amplifiers",
    thumbnail_url: null,
    category: "Amplificadores",
    sku: null,
    status: "PUBLISHED",
    is_discontinued: false,
    is_export: false,
    updated_at: "2026-08-01T00:00:00Z",
  } satisfies Partial<CmsProductRow>;
  const items = [
    { ...base, id: "a", slug: "zeta", name: "Zeta", languages: ["pt"] },
    {
      ...base,
      id: "b",
      slug: "alfa",
      name: "Alpha",
      languages: ["en"],
      is_export: true,
    },
  ];
  const metadata = {
    a: {
      created_at: "2026-07-01T00:00:00Z",
      name: { pt: "Zeta" },
      available_locales: [],
      is_featured: false,
      is_spotlight: false,
    },
    b: {
      created_at: "2026-06-01T00:00:00Z",
      name: { pt: "", en: "Alpha", es: "Amplificador" },
      available_locales: ["en"],
      is_featured: true,
      is_spotlight: false,
    },
  };
  const query = (params: string) =>
    adminProductsHandler(
      { title: "Produtos", items },
      new URLSearchParams(params),
      (key) => (key === "products--admin-meta" ? metadata : null),
    ).items.map(({ id }) => id);

  expect(
    query("locale=en&is_export=true&is_featured=true&is_spotlight=false&q=amp"),
  ).toEqual(["b"]);
  expect(query("locale=pt&is_featured=false&has_line=false")).toEqual(["a"]);
  expect(query("is_spotlight=true")).toEqual([]);
  expect(query("sort=oldest")).toEqual(["b", "a"]);
  expect(query("sort=newest")).toEqual(["a", "b"]);
});

test("paginates the complete product catalog captured across dump pages", () => {
  const items = Array.from({ length: 205 }, (_, index) => ({
    id: `product-${String(index).padStart(3, "0")}`,
    slug: `product-${index}`,
    name: `Produto ${String(index).padStart(3, "0")}`,
    category: "Amplificadores",
    category_id: "amplifiers",
    line: null,
    line_id: null,
    sku: `SKU-${index}`,
    status: "PUBLISHED",
    thumbnail_url: null,
    is_discontinued: false,
    is_export: false,
    languages: ["pt"],
    updated_at: "2026-08-01T00:00:00Z",
  }));

  const page = adminProductsHandler(
    {
      title: "Produtos",
      items,
      total: 205,
      page: 1,
      pageSize: 100,
      totalPages: 3,
    },
    new URLSearchParams("page=1&pageSize=100&q=SKU-204"),
    () => null,
  );

  expect(page).toMatchObject({ total: 1, page: 1, totalPages: 1 });
  expect(page.items).toEqual([expect.objectContaining({ sku: "SKU-204" })]);
});
