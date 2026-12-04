import { describe, expect, it } from "vitest";
import { buildBreadcrumb, resolveRoute, resolveTabs } from "./resolve-route";

describe("CMS route metadata", () => {
  it("resolves exact routes before dynamic route patterns", () => {
    expect(resolveRoute("/admin/produtos/novo")?.label).toBe(
      "Cadastrar produto",
    );
    expect(resolveRoute("/admin/produtos/sku-42")?.label).toBe(
      "Editar produto",
    );
    expect(resolveRoute("/admin/nao-existe")).toBeUndefined();
  });

  it("builds hierarchical breadcrumbs and applies runtime labels", () => {
    expect(
      buildBreadcrumb("/admin/produtos/sku-42", {
        "/admin/produtos/sku-42": "Amplificador 800W",
      }),
    ).toEqual([
      { label: "Dashboard", href: "/admin", isCurrent: false },
      { label: "Produtos", href: "/admin/produtos", isCurrent: false },
      {
        label: "Amplificador 800W",
        href: "/admin/produtos/sku-42",
        isCurrent: true,
      },
    ]);
  });

  it("returns tabs inherited from the nearest configured parent", () => {
    expect(resolveTabs("/admin/mensagens/contatos")).toEqual(
      resolveTabs("/admin/mensagens"),
    );
    expect(resolveTabs("/admin/mensagens/contatos")).toHaveLength(2);
    expect(resolveTabs("/rota-desconhecida")).toBeUndefined();
  });
});
