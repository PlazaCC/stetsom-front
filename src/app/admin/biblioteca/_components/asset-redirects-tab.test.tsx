import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AssetRedirectsTab } from "./asset-redirects-tab";

describe("AssetRedirectsTab", () => {
  beforeEach(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it("adds, updates, and removes legacy paths", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <AssetRedirectsTab value={[]} onChange={onChange} />,
    );
    expect(
      screen.getByText("Nenhum redirecionamento cadastrado."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar caminho" }));
    expect(onChange).toHaveBeenCalledWith([""]);
    rerender(
      <AssetRedirectsTab value={["/antigo/manual"]} onChange={onChange} />,
    );
    fireEvent.change(
      screen.getByPlaceholderText("/produto-x/manuais/manual-xpto"),
      { target: { value: "/novo/manual" } },
    );
    expect(onChange).toHaveBeenCalledWith(["/novo/manual"]);
    fireEvent.click(screen.getByRole("button", { name: "Remover caminho" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it.each([
    ["produto", "Deve começar com /"],
    ["/produto#manual", "Não pode conter domínio ou #"],
    ["/produto/manual teste", "Não pode conter espaços"],
    ["/admin/login", "Caminho reservado por uma rota do site"],
  ])("explains invalid path %s and disables copying", (path, error) => {
    render(<AssetRedirectsTab value={[path]} onChange={vi.fn()} />);
    expect(screen.getByText(error)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copiar URL pública" }),
    ).toBeDisabled();
  });

  it("copies valid public URLs and keeps the component usable if clipboard is unavailable", async () => {
    const writeText = vi.mocked(navigator.clipboard.writeText);
    render(
      <AssetRedirectsTab
        value={["/manuais/manual", "   "]}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getAllByRole("button", { name: "Copiar URL pública" })[0],
    ).toBeEnabled();
    expect(
      screen.getAllByRole("button", { name: "Copiar URL pública" })[1],
    ).toBeDisabled();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Copiar URL pública" })[0]!,
    );
    expect(writeText).toHaveBeenCalledWith(
      "https://www.stetsom.com.br/manuais/manual",
    );
    writeText.mockRejectedValueOnce(new Error("clipboard unavailable"));
    fireEvent.click(
      screen.getAllByRole("button", { name: "Copiar URL pública" })[0]!,
    );
    expect(await screen.findByText(/→ versão atual/)).toBeInTheDocument();
  });
});
