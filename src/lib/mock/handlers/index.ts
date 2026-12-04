import { loadMockData } from "../loader";
import { adminProductsHandler, getMockAdminCategories } from "./admin-products";
import { productsHandler } from "./products";

type MockHandler = (
  data: unknown,
  params: URLSearchParams,
  store: (key: string) => unknown,
) => unknown | null;

const HANDLERS: Record<string, MockHandler> = {
  products: productsHandler,
  "products--admin": adminProductsHandler,
};

function readFixture(key: string) {
  return loadMockData(key.split("--"));
}

export function handleMockRequest(
  segments: string[],
  params: URLSearchParams,
): unknown | null {
  const key = segments.join("--");
  if (key === "categories--admin") return getMockAdminCategories(readFixture);
  if (key in HANDLERS) {
    const data = loadMockData(segments);
    if (data === null) return null;
    return HANDLERS[key](data, params, readFixture);
  }
  return loadMockData(segments);
}
