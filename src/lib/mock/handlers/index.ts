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

function getMockHealthDetails() {
  const checkedAt = new Date().toISOString();
  return {
    _mock: true,
    checkedAt,
    durationMs: 8,
    checks: [
      {
        name: "Comunicação CMS → API",
        status: "verified",
        message: "O CMS conseguiu consultar a API.",
        details: "Resultado demonstrativo do modo de desenvolvimento.",
        checkedAt,
        durationMs: 2,
      },
      {
        name: "Banco de dados",
        status: "verified",
        message: "O banco de dados respondeu ao teste.",
        details: "Resultado demonstrativo do modo de desenvolvimento.",
        checkedAt,
        durationMs: 4,
      },
      {
        name: "Armazenamento de arquivos",
        status: "configured",
        message: "O armazenamento está configurado.",
        details:
          "A disponibilidade real não é verificada no modo de demonstração.",
        checkedAt: null,
        durationMs: null,
      },
    ],
  };
}

function readFixture(key: string) {
  return loadMockData(key.split("--"));
}

export function handleMockRequest(
  segments: string[],
  params: URLSearchParams,
): unknown | null {
  const key = segments.join("--");
  if (key === "health--details") return getMockHealthDetails();
  if (key === "health--summary") {
    return {
      _mock: true,
      checkedAt: new Date().toISOString(),
      status: "ok",
      checksCount: 3,
      attentionCount: 0,
    };
  }
  if (key === "categories--admin") return getMockAdminCategories(readFixture);
  if (key in HANDLERS) {
    const data = loadMockData(segments);
    if (data === null) return null;
    return HANDLERS[key](data, params, readFixture);
  }
  return loadMockData(segments);
}
