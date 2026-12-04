import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  patch: vi.fn(),
  invalidate: vi.fn(),
  close: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  getGetApiConfigQueryKey: () => ["config"],
  getGetApiContactDepartmentsQueryKey: () => ["departments"],
  patchApiConfig: mocks.patch,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: unknown) => unknown;
    onSuccess?: () => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
    mutate: async (value: unknown) => {
      try {
        await options.mutationFn(value);
        await options.onSuccess?.();
      } catch (error) {
        options.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: React.PropsWithChildren<{ open: boolean }>) => (
    <div>{children}</div>
  ),
  DialogContent: ({ children }: React.PropsWithChildren) => (
    <section role="dialog">{children}</section>
  ),
  DialogBody: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DialogDescription: ({ children }: React.PropsWithChildren) => (
    <p>{children}</p>
  ),
  DialogFooter: ({ children }: React.PropsWithChildren) => (
    <footer>{children}</footer>
  ),
  DialogHeader: ({ children }: React.PropsWithChildren) => (
    <header>{children}</header>
  ),
  DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
}));
vi.mock("@/components/ui/field", () => ({
  Field: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  FieldDescription: ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p {...props}>{children}</p>
  ),
  FieldLabel: ({
    children,
    ...props
  }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
    <label {...props}>{children}</label>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-empty-state", () => ({
  AdminEmptyState: ({
    title,
    description,
    action,
  }: {
    title: string;
    description: string;
    action: React.ReactNode;
  }) => (
    <div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
    editorControlRef,
  }: {
    label: string;
    value: { pt: string; en?: string; es?: string };
    onChange: (value: { pt: string; en?: string; es?: string }) => void;
    editorControlRef?: (input: HTMLInputElement | null) => void;
  }) => (
    <label>
      {label}
      <input
        ref={editorControlRef}
        aria-label={label}
        value={value.pt}
        onChange={(event) => onChange({ ...value, pt: event.target.value })}
      />
    </label>
  ),
}));

import { DepartmentRoutingModal } from "./department-routing-modal";

describe("DepartmentRoutingModal", () => {
  beforeEach(() => {
    for (const fn of [mocks.patch, mocks.invalidate, mocks.close])
      fn.mockReset();
    mocks.patch.mockResolvedValue({});
    mocks.invalidate.mockResolvedValue(undefined);
  });

  it("adds and saves a localized department with its generated identifier", async () => {
    render(
      <DepartmentRoutingModal initialDepartments={[]} onClose={mocks.close} />,
    );
    expect(
      screen.getByText("Nenhum departamento configurado"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar departamento" }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Nome no formulário" }),
      { target: { value: "Suporte Técnico" } },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "E-mail de destino" }),
      { target: { value: "suporte@example.com" } },
    );
    expect(screen.getByRole("textbox", { name: "Identificador" })).toHaveValue(
      "suporte_tecnico",
    );
    expect(
      screen.getByText(
        "Quando faltar uma tradução, o site exibe o nome em português.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith({
        contact_departments: [
          {
            slug: "suporte_tecnico",
            label: { pt: "Suporte Técnico", en: undefined, es: undefined },
            email: "suporte@example.com",
          },
        ],
      }),
    );
    expect(mocks.invalidate).toHaveBeenCalledTimes(2);
    expect(mocks.close).toHaveBeenCalledOnce();
  });

  it("rejects duplicate identifiers and removes unsaved rows", () => {
    render(
      <DepartmentRoutingModal initialDepartments={[]} onClose={mocks.close} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar departamento" }),
    );
    fireEvent.change(
      screen.getAllByRole("textbox", {
        name: "Nome no formulário",
      })[0] as HTMLInputElement,
      { target: { value: "Vendas" } },
    );
    fireEvent.change(
      screen.getAllByRole("textbox", {
        name: "E-mail de destino",
      })[0] as HTMLInputElement,
      { target: { value: "vendas@example.com" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar departamento" }),
    );
    fireEvent.change(
      screen.getAllByRole("textbox", {
        name: "Nome no formulário",
      })[1] as HTMLInputElement,
      { target: { value: "Vendas" } },
    );
    fireEvent.change(
      screen.getAllByRole("textbox", {
        name: "E-mail de destino",
      })[1] as HTMLInputElement,
      { target: { value: "outro@example.com" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use um identificador único por departamento.",
    );
    expect(mocks.patch).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Remover departamento 2" }),
    );
    expect(screen.getAllByRole("group")).toHaveLength(1);
  });

  it("validates required department data and clears the error as fields are corrected", () => {
    const { container } = render(
      <DepartmentRoutingModal initialDepartments={[]} onClose={mocks.close} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar departamento" }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Nome no formulário" }),
      {
        target: { value: "Atendimento" },
      },
    );

    const form = container.querySelector("form");
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Preencha o identificador, o nome em português e o e-mail.",
    );

    fireEvent.change(
      screen.getByRole("textbox", { name: "E-mail de destino" }),
      {
        target: { value: "atendimento@example.com" },
      },
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Identificador" })).toHaveValue(
      "atendimento",
    );
  });

  it("keeps a manually edited identifier and reports save errors without discarding edits", async () => {
    mocks.patch.mockRejectedValueOnce(new Error("offline"));
    const { container } = render(
      <DepartmentRoutingModal initialDepartments={[]} onClose={mocks.close} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar departamento" }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Nome no formulário" }),
      {
        target: { value: "Atendimento" },
      },
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Identificador" }), {
      target: { value: "support_team" },
    });
    fireEvent.change(
      screen.getByRole("textbox", { name: "Nome no formulário" }),
      {
        target: { value: "Suporte" },
      },
    );
    expect(screen.getByRole("textbox", { name: "Identificador" })).toHaveValue(
      "support_team",
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "E-mail de destino" }),
      {
        target: { value: "suporte@example.com" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("offline"),
    );
    expect(
      screen.getByRole("textbox", { name: "Nome no formulário" }),
    ).toHaveValue("Suporte");
    expect(container.querySelector("form")).toBeInTheDocument();
  });
});
