/**
 * Exports seeded API data into src/lib/mock/data.json.
 * Replaces the fixture so removed API data cannot survive in mock mode.
 *
 * Usage:
 *   pnpm mock:dump                   # public endpoints only
 *   MOCK_DUMP_EMAIL=... MOCK_DUMP_PASSWORD=... pnpm mock:dump
 *
 * After running, set USE_MOCK_DATA=1 in .env.local and restart: pnpm dev
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as dotenv } from "dotenv";
import { validateMockData } from "./validate-mock-data.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
dotenv({ path: path.join(ROOT, ".env.local"), quiet: true });

const BASE = (process.env.CMS_API_BASE_URL ?? "http://localhost:3333").replace(
  /\/$/,
  "",
);
const EMAIL = process.env.MOCK_DUMP_EMAIL;
const PASSWORD = process.env.MOCK_DUMP_PASSWORD;
const DATA_FILE = path.join(ROOT, "src/lib/mock/data.json");
// Cap the number of individual product detail pages stored in the mock.
const MAX_PRODUCT_DETAILS = 15;

const store = {};

/** "/api/products/admin" → "products--admin" */
function key(apiPath) {
  return apiPath.replace(/^\/api\//, "").replace(/\//g, "--");
}

async function dump(
  apiPath,
  { token = null, params = {}, persist = true } = {},
) {
  const url = new URL(`${BASE}${apiPath}`);
  for (const [k, v] of Object.entries(params))
    url.searchParams.set(k, String(v));

  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  process.stdout.write(`  → GET ${url.pathname}${url.search} … `);
  let res;
  try {
    res = await fetch(url, { headers });
  } catch (e) {
    throw new Error(`${url.pathname}: ${e.message}`);
  }

  if (!res.ok) {
    throw new Error(`${url.pathname}: HTTP ${res.status}`);
  }

  const data = await res.json();
  if (persist) store[key(apiPath)] = data;
  console.log(`✓`);
  return data;
}

function save() {
  validateMockData(store);
  const temporaryFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(store, null, 2) + "\n");
  fs.renameSync(temporaryFile, DATA_FILE);
  console.log(
    `\n  📦 data.json — ${Object.keys(store).length} keys, ${(fs.statSync(DATA_FILE).size / 1024).toFixed(1)} KB`,
  );
}

async function main() {
  console.log(`\n🎯  Dumping mock data from ${BASE}\n`);

  // ── Public ────────────────────────────────────────────────────────────────
  console.log("📦  Public:");
  await dump("/api/config/public", { params: { locale: "pt" } });
  await dump("/api/categories");
  await dump("/api/partner-locations");
  await dump("/api/banners/active", { params: { locale: "pt" } });
  await dump("/api/pages/home", { params: { locale: "pt" } });
  await dump("/api/pages/about", { params: { locale: "pt" } });
  await dump("/api/pages/catalog", { params: { locale: "pt" } });
  await dump("/api/pages/support", { params: { locale: "pt" } });

  const catalog = await dump("/api/products", {
    params: {
      include_discontinued: true,
      pageSize: MAX_PRODUCT_DETAILS,
      page: 1,
      locale: "pt",
    },
  });
  if (catalog?.items?.length) {
    const items = catalog.items.slice(0, MAX_PRODUCT_DETAILS);
    console.log(
      `\n  📄  ${items.length} product detail pages (capped at ${MAX_PRODUCT_DETAILS}):`,
    );
    for (const item of items) {
      const slug = typeof item.slug === "object" ? item.slug.pt : item.slug;
      if (slug)
        await dump(`/api/products/${slug}`, { params: { locale: "pt" } });
    }
  }

  // ── Admin ─────────────────────────────────────────────────────────────────
  if (!EMAIL || !PASSWORD) {
    console.log(
      "\n⚠️   MOCK_DUMP_EMAIL / MOCK_DUMP_PASSWORD not set — skipping admin endpoints.",
    );
    save();
    printDone();
    return;
  }

  console.log("\n🔐  Authenticating …");
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });

  if (!loginRes.ok) {
    console.error(
      `  ✗  Login failed (${loginRes.status}) — skipping admin endpoints.`,
    );
    save();
    printDone();
    return;
  }

  const { accessToken: token } = await loginRes.json();
  console.log("  ✓  Authenticated\n");

  console.log("🛡️   Admin:");
  await dump("/api/dashboard", { token });
  await dump("/api/categories/admin", { token });
  const adminCatalog = await dump("/api/products/admin", {
    token,
    params: { page: 1, pageSize: 100 },
  });
  if (adminCatalog?.totalPages > 1) {
    const pages = await Promise.all(
      Array.from({ length: adminCatalog.totalPages - 1 }, (_, index) =>
        dump("/api/products/admin", {
          token,
          params: { page: index + 2, pageSize: 100 },
          persist: false,
        }),
      ),
    );
    store["products--admin"] = {
      ...adminCatalog,
      items: [adminCatalog.items, ...pages.map(({ items }) => items)].flat(),
    };
  }
  await dump("/api/banners", { token, params: { limit: 100 } });
  await dump("/api/library", { token, params: { limit: 100 } });
  await dump("/api/messages", { token, params: { limit: 100 } });
  await dump("/api/attributes", { token });
  await dump("/api/templates", { token });
  await dump("/api/config", { token });
  await dump("/api/audit", { token, params: { limit: 50 } });
  await dump("/api/users", { token, params: { limit: 50 } });

  // CMS page payloads
  for (const slug of ["home", "about", "catalog", "support"]) {
    await dump(`/api/pages/${slug}/cms`, { token });
  }

  // Keep full detail pages capped, but capture filter and sort fields for every row.
  const completeAdminCatalog = store["products--admin"];
  if (completeAdminCatalog?.items?.length) {
    const metadata = {};
    console.log(
      `\n  📄  ${completeAdminCatalog.items.length} admin product records (full detail capped at ${MAX_PRODUCT_DETAILS}):`,
    );
    for (const [index, item] of completeAdminCatalog.items.entries()) {
      const { product } = await dump(`/api/products/admin/${item.id}`, {
        token,
        persist: index < MAX_PRODUCT_DETAILS,
      });
      const { created_at, is_featured, is_spotlight, name, available_locales } =
        product;
      metadata[item.id] = {
        created_at,
        is_featured,
        is_spotlight,
        name,
        available_locales,
      };
    }
    store["products--admin-meta"] = metadata;
  }

  save();
  printDone();
}

function printDone() {
  console.log(
    "\n✅  Done! Set USE_MOCK_DATA=1 in .env.local and restart: pnpm dev\n",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
