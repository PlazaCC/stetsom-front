import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrvalApiError } from "@/api/stetsom/orval-client";

const { toast } = vi.hoisted(() => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

vi.mock("sonner", () => ({ toast }));

import { useAdminToast } from "./use-admin-toast";

beforeEach(() => vi.clearAllMocks());

describe("useAdminToast", () => {
  it("keeps concise feedback defaults and supports named actions", () => {
    const messages = useAdminToast();
    messages.success("Salvo");
    messages.error("Falha");
    messages.draft("Página inicial");
    messages.deleted("Página inicial");

    expect(toast.success).toHaveBeenNthCalledWith(1, "Salvo", {
      description: undefined,
    });
    expect(toast.error).toHaveBeenCalledWith("Falha", {
      description: "Tente novamente ou contate o suporte.",
    });
    expect(toast.success).toHaveBeenNthCalledWith(
      2,
      '"Página inicial" salvo como rascunho',
      {
        description: "Complete os campos obrigatórios para publicar.",
      },
    );
    expect(toast.success).toHaveBeenLastCalledWith(
      '"Página inicial" excluído com sucesso',
    );
  });

  it("shows one API field directly and summarizes multiple field errors", () => {
    const messages = useAdminToast();
    messages.apiError(
      new OrvalApiError(400, "VALIDATION_ERROR", "Dados inválidos", {
        email: "E-mail inválido",
      }),
      "Falha genérica",
    );
    expect(toast.error).toHaveBeenCalledWith("E-mail inválido");

    messages.apiError(
      new OrvalApiError(400, "VALIDATION_ERROR", "Dados inválidos", {
        name: "Informe o nome",
        city: "Informe a cidade",
        address: "Informe o endereço",
        country: "Informe o país",
      }),
      "Falha genérica",
    );
    const [summary, options] = toast.error.mock.calls.at(-1) ?? [];
    expect(summary).toBe("Corrija 4 campos");
    expect(options.description.props.children).toBe(
      "Informe o nome\nInforme a cidade\nInforme o endereço\n+ 1 campo(s) com erro.",
    );
  });
});
