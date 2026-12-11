import { loadMockData } from "../loader";
import { adminProductsHandler, getMockAdminCategories } from "./admin-products";
import { productsHandler } from "./products";

type MockHandler = (
  data: unknown,
  params: URLSearchParams,
  store: (key: string) => unknown,
) => unknown | null;

const HANDLERS: Record<string, MockHandler> = {
  messages: messagesHandler,
  products: productsHandler,
  "products--admin": adminProductsHandler,
  "pages--home": sharedSocialFeedPageHandler,
  "pages--about": sharedSocialFeedPageHandler,
};

function messagesHandler(data: unknown, params: URLSearchParams) {
  const payload = data as {
    items?: {
      name: string;
      email: string;
      subject: string;
      message: string;
      department: string;
      is_read: boolean;
    }[];
    total?: number;
  };
  const search = params.get("search")?.trim().toLocaleLowerCase("pt-BR");
  const department = params.get("department");
  const isRead = params.get("is_read");
  const items = (payload.items ?? []).filter(
    (item) =>
      (!department || item.department === department) &&
      (isRead === null || item.is_read === (isRead === "true")) &&
      (!search ||
        [item.name, item.email, item.subject, item.message].some((value) =>
          value.toLocaleLowerCase("pt-BR").includes(search),
        )),
  );
  const limit = Math.min(Number(params.get("limit")) || 20, 200);
  const offset = Math.max(Number(params.get("offset")) || 0, 0);
  return { items: items.slice(offset, offset + limit), total: items.length };
}

function sharedSocialFeedPageHandler(
  data: unknown,
  _params: URLSearchParams,
  store: (key: string) => unknown,
) {
  if (
    !data ||
    typeof data !== "object" ||
    !Array.isArray((data as { blocks?: unknown }).blocks)
  ) {
    return data;
  }

  const feed = (store("config--public") as { social_feed?: unknown } | null)
    ?.social_feed;
  const page = data as {
    blocks: { section_id: string; data: unknown }[];
  };
  return {
    ...page,
    blocks: page.blocks.map((block) =>
      block.section_id === "social" ? { ...block, data: feed ?? {} } : block,
    ),
  };
}

function getMockHealthDetails() {
  const checkedAt = new Date().toISOString();
  return {
    _mock: true,
    checkedAt,
    durationMs: 8,
    checks: [
      {
        id: "cms-api",
        name: "Comunicação CMS → API",
        status: "verified",
        message: "O CMS conseguiu consultar a API.",
        details: "Resultado demonstrativo do modo de desenvolvimento.",
        checkedAt,
        durationMs: 2,
        requiresAttention: false,
      },
      {
        id: "database",
        name: "Banco de dados",
        status: "verified",
        message: "O banco de dados respondeu ao teste.",
        details: "Resultado demonstrativo do modo de desenvolvimento.",
        checkedAt,
        durationMs: 4,
        requiresAttention: false,
      },
      {
        id: "storage",
        name: "Armazenamento de arquivos",
        status: "configured",
        message: "O armazenamento está configurado.",
        details:
          "A disponibilidade real não é verificada no modo de demonstração.",
        checkedAt: null,
        durationMs: null,
        requiresAttention: false,
      },
    ],
    attentionCount: 0,
  };
}

function getMockDepartmentSummary() {
  const messages = loadMockData(["messages"]) as {
    items?: { department: string; is_read: boolean }[];
  } | null;
  const summaries = new Map<
    string,
    { department: string; total: number; unread: number }
  >();
  for (const message of messages?.items ?? []) {
    const summary = summaries.get(message.department) ?? {
      department: message.department,
      total: 0,
      unread: 0,
    };
    summary.total += 1;
    if (!message.is_read) summary.unread += 1;
    summaries.set(message.department, summary);
  }
  return [...summaries.values()];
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
  if (key === "messages--department-summary") return getMockDepartmentSummary();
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
  if (key === "users--invitations")
    return loadMockData(segments) ?? { items: [] };
  if (key in HANDLERS) {
    const data = loadMockData(segments);
    if (data === null) return null;
    return HANDLERS[key](data, params, readFixture);
  }
  return loadMockData(segments);
}
