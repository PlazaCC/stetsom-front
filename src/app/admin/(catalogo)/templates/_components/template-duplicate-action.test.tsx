import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ post: vi.fn(), invalidate: vi.fn() }));
const toast = vi.hoisted(() => ({ success: vi.fn(), apiError: vi.fn() }));

vi.mock("@/api/stetsom", () => ({
  getGetApiTemplatesQueryKey: () => ["templates"],
  postApiTemplates: api.post,
}));
vi.mock("@/app/admin/_components/crud/admin-row-actions", () => ({
  AdminRowAction: ({
    children,
    onClick,
    disabled,
  }: React.PropsWithChildren<{ onClick: () => void; disabled?: boolean }>) => (
    <button disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
}));
vi.mock("@/hooks/use-admin-toast", () => ({ useAdminToast: () => toast }));
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries: api.invalidate }),
  };
});

import type { Template } from "@/api/stetsom";
import { TemplateDuplicateAction } from "./template-duplicate-action";

const template = {
  id: "template-1",
  created_at: "2026-12-01T10:00:00.000Z",
  updated_at: "2026-12-01T10:00:00.000Z",
  category_id: "audio",
  name: { pt: "Amplificadores", en: "Amplifiers" },
  groups: [
    {
      group_id: "power",
      order: 5,
      attributes: [
        { attribute_id: "impedance", order: 8 },
        { attribute_id: "channels", order: 2 },
      ],
    },
    {
      group_id: "audio",
      order: 1,
      attributes: [{ attribute_id: "response", order: 3 }],
    },
  ],
} satisfies Template;

function renderAction() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <TemplateDuplicateAction template={template} />
    </QueryClientProvider>,
  );
}

describe("TemplateDuplicateAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.post.mockResolvedValue({});
  });

  it("copies localized names and normalized group and attribute order", async () => {
    renderAction();
    fireEvent.click(screen.getByRole("button", { name: "Duplicar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith({
        name: { pt: "Amplificadores (cópia)", en: "Amplifiers (cópia)" },
        category_id: "audio",
        groups: [
          {
            group_id: "audio",
            order: 0,
            attributes: [{ attribute_id: "response", order: 0 }],
          },
          {
            group_id: "power",
            order: 1,
            attributes: [
              { attribute_id: "channels", order: 0 },
              { attribute_id: "impedance", order: 1 },
            ],
          },
        ],
      }),
    );
    expect(api.invalidate).toHaveBeenCalledWith({ queryKey: ["templates"] });
    expect(toast.success).toHaveBeenCalledWith(
      "Template duplicado",
      "A cópia é independente — edite o nome ou os atributos sem afetar o original.",
    );
  });

  it("reports API failures", async () => {
    api.post.mockRejectedValue(new Error("offline"));
    renderAction();
    fireEvent.click(screen.getByRole("button", { name: "Duplicar" }));

    await waitFor(() =>
      expect(toast.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível duplicar o template",
      ),
    );
  });
});
