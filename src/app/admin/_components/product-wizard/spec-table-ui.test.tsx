import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Attribute, AttributeGroup } from "@/api/stetsom/model";
import { newSpec, type WizardSpec } from "./wizard-store";

vi.mock("@/app/admin/_components/crud/sortable-list", () => ({
  SortableList: ({
    items,
    renderItem,
    append,
  }: {
    items: unknown[];
    renderItem: (item: never, handle: React.ReactNode) => React.ReactNode;
    append?: React.ReactNode;
  }) => (
    <div>
      {items.map((item, index) => (
        <div key={index}>{renderItem(item as never, <span />)}</div>
      ))}
      {append}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-field-error", () => ({
  AdminFieldError: ({ message }: { message?: string }) =>
    message ? <p>{message}</p> : null,
}));
vi.mock("@/app/admin/_components/crud/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    title,
    description,
    confirmLabel,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <p>{title}</p>
        <p>{description}</p>
        <button onClick={onConfirm}>{confirmLabel ?? "Confirmar"}</button>
        <button onClick={onCancel}>Cancelar</button>
      </div>
    ) : null,
}));
vi.mock("@/components/ui/combobox", () => ({
  Combobox: ({
    items,
    value,
    onValueChange,
    itemToStringLabel,
  }: {
    items: { id: string; name: { pt: string } }[];
    value: { id: string } | null;
    onValueChange: (item: { id: string; name: { pt: string } } | null) => void;
    itemToStringLabel: (item: { id: string; name: { pt: string } }) => string;
  }) => (
    <select
      aria-label="Atributo"
      value={value?.id ?? ""}
      onChange={(event) =>
        onValueChange(
          items.find((item) => item.id === event.target.value) ?? null,
        )
      }
    >
      <option value="">Selecione</option>
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {itemToStringLabel(item)}
        </option>
      ))}
    </select>
  ),
  ComboboxContent: () => null,
  ComboboxEmpty: () => null,
  ComboboxInput: () => null,
  ComboboxItem: () => null,
  ComboboxList: () => null,
  ComboboxTrigger: () => null,
  ComboboxValue: () => null,
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string;
    onValueChange: (value: string) => void;
    children: React.ReactNode;
  }) => (
    <div>
      {value ? (
        <select
          aria-label="Mover atributo para outro grupo"
          onChange={(event) => onValueChange(event.target.value)}
        >
          <option value="">Grupo</option>
          <option value="audio">Áudio</option>
        </select>
      ) : (
        <select
          aria-label="Adicionar grupo de especificações"
          onChange={(event) => onValueChange(event.target.value)}
        >
          <option value="">Adicionar</option>
          <option value="audio">Áudio</option>
          <option value="power">Potência</option>
        </select>
      )}
      {children}
    </div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  SelectItem: () => null,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));
vi.mock("./toggle-switch", () => ({
  ToggleSwitch: ({
    checked,
    onChange,
    disabled,
    ariaDisabled,
    "aria-label": ariaLabel,
    onFocus,
    onBlur,
  }: {
    checked: boolean;
    onChange: (value: boolean) => void;
    disabled?: boolean;
    ariaDisabled?: boolean;
    "aria-label"?: string;
    onFocus?: React.FocusEventHandler<HTMLInputElement>;
    onBlur?: React.FocusEventHandler<HTMLInputElement>;
  }) => (
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-disabled={ariaDisabled || undefined}
      aria-label={ariaLabel}
      onFocus={onFocus}
      onBlur={onBlur}
      onChange={(event) => onChange(event.target.checked)}
    />
  ),
}));

import { SpecTable } from "./spec-table";

const groups = [
  { id: "power", name: { pt: "Potência" } },
  { id: "audio", name: { pt: "Áudio" } },
] as AttributeGroup[];
const attributes = [{ id: "voltage", name: { pt: "Tensão" } }] as Attribute[];

function spec(id = "spec-1", groupId = "power"): WizardSpec {
  return {
    ...newSpec(0, groupId),
    id,
    attribute_id: "voltage",
    value: { pt: "12 V", en: "12 V" },
    description: { pt: "", en: "label" },
  };
}

function renderTable(
  overrides: Partial<React.ComponentProps<typeof SpecTable>> = {},
) {
  const onChange = vi.fn();
  const onClearError = vi.fn();
  render(
    <SpecTable
      specs={[spec()]}
      attributes={attributes}
      attributeGroups={groups}
      templateLayout={null}
      maxHighlights={2}
      locale="en"
      onChange={onChange}
      variationIndex={0}
      errors={{}}
      onClearError={onClearError}
      {...overrides}
    />,
  );
  return { onChange, onClearError };
}

describe("SpecTable interactions", () => {
  it("keeps the disabled highlight reason available on focus without tabIndex", async () => {
    renderTable({ specs: [{ ...spec(), attribute_id: "" }] });

    const highlight = screen.getByRole("checkbox", {
      name: "Marcar como destaque",
    });
    expect(highlight).toHaveAttribute("aria-disabled", "true");
    expect(highlight).not.toBeDisabled();
    highlight.focus();
    expect(document.activeElement).toBe(highlight);
    expect(
      await screen.findByText(
        "Selecione um atributo para marcar como destaque.",
      ),
    ).toBeVisible();
  });

  it("keeps the disabled add-entry reason available on focus without tabIndex", async () => {
    renderTable({ specs: [{ ...spec(), highlighted: true }] });

    const addEntry = screen.getByRole("button", { name: "Adicionar entrada" });
    expect(addEntry).toHaveAttribute("aria-disabled", "true");
    expect(addEntry).not.toBeDisabled();
    addEntry.focus();
    expect(
      await screen.findByText(
        "Remova o destaque para adicionar mais entradas.",
      ),
    ).toBeVisible();
  });

  it("edits the active locale, adds a line, highlights, moves groups, and confirms deletion", () => {
    const { onChange, onClearError } = renderTable();
    const value = screen.getByPlaceholderText("Valor — ex: 1 x 3500W");
    fireEvent.change(value, { target: { value: "14 V" } });
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ value: { pt: "12 V", en: "14 V" } }),
    ]);
    expect(onClearError).toHaveBeenCalledWith(
      "variants.0.attributes.0.value.en",
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar entrada" }));
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "spec-1" }),
      expect.objectContaining({ attribute_id: "voltage", group_id: "power" }),
    ]);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Marcar como destaque" }),
    );
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ highlighted: true }),
    ]);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Mover atributo para outro grupo" }),
      { target: { value: "audio" } },
    );
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ group_id: "audio" }),
    ]);

    fireEvent.click(
      screen.getByRole("button", { name: "Remover especificação" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("edits the Portuguese value while preserving its other translations", () => {
    const { onChange } = renderTable({ locale: "pt" });
    const value = screen.getByPlaceholderText("Valor — ex: 1 x 3500W");

    expect(value).toBeRequired();
    fireEvent.change(value, { target: { value: "Potência nominal" } });

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({
        value: { pt: "Potência nominal", en: "12 V" },
      }),
    ]);
  });

  it("adds a group selected from the product template layout", () => {
    const templateLayout = new Map([["voltage", "power"]]);
    const { onChange } = renderTable({ templateLayout, specs: [] });
    fireEvent.change(
      screen.getByRole("combobox", {
        name: "Adicionar grupo de especificações",
      }),
      { target: { value: "power" } },
    );
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ attribute_id: "", group_id: "power" }),
    ]);
  });

  it("adds an attribute row inside its group and clears structural errors", () => {
    const onChange = vi.fn();
    const onClearError = vi.fn();
    renderTable({ onChange, onClearError });

    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar atributo em Potência" }),
    );

    expect(onClearError).toHaveBeenCalledWith("variants.0.attributes");
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: "spec-1", attribute_id: "voltage" }),
      expect.objectContaining({ group_id: "power", attribute_id: "" }),
    ]);
  });

  it("moves attributes into an existing group and adds unrestricted groups without a template", () => {
    const onChange = vi.fn();
    renderTable({
      specs: [spec("power-line", "power"), spec("audio-line", "audio")],
      onChange,
    });

    fireEvent.change(
      screen.getAllByRole("combobox", {
        name: "Mover atributo para outro grupo",
      })[0]!,
      { target: { value: "audio" } },
    );
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "audio-line", group_id: "audio" }),
      expect.objectContaining({ id: "power-line", group_id: "audio" }),
    ]);

    const { onChange: addGroup } = renderTable({ specs: [] });
    fireEvent.change(
      screen.getByRole("combobox", {
        name: "Adicionar grupo de especificações",
      }),
      { target: { value: "power" } },
    );
    expect(addGroup).toHaveBeenCalledWith([
      expect.objectContaining({ group_id: "power", attribute_id: "" }),
    ]);
  });

  it("explains why empty, repeated, or over-budget attributes cannot be highlighted", async () => {
    const empty = { ...spec("pending", "power"), attribute_id: "" };
    renderTable({ specs: [empty] });
    const emptyHighlight = screen.getByRole("checkbox", {
      name: "Marcar como destaque",
    });
    expect(emptyHighlight).toHaveAttribute("aria-disabled", "true");
    fireEvent.focus(emptyHighlight);
    expect(
      await screen.findByText(
        "Selecione um atributo para marcar como destaque.",
      ),
    ).toBeVisible();
  });

  it("keeps one highlight per attribute and prevents highlighting beyond the limit", async () => {
    const secondAttribute: Attribute = {
      id: "impedance",
      name: { pt: "Impedância" },
      created_at: "",
      updated_at: "",
    };
    const highlighted = {
      ...spec("highlighted", "power"),
      highlighted: true,
    };
    const repeated = {
      ...spec("repeated", "power"),
      order: 1,
    };
    const other = {
      ...spec("other", "audio"),
      attribute_id: "impedance",
      highlighted: false,
    };

    render(
      <SpecTable
        specs={[highlighted, repeated, other]}
        attributes={[...attributes, secondAttribute]}
        attributeGroups={groups}
        templateLayout={null}
        maxHighlights={1}
        locale="pt"
        onChange={vi.fn()}
        variationIndex={0}
      />,
    );

    const switches = screen.getAllByRole("checkbox", {
      name: "Marcar como destaque",
    });
    expect(switches[0]).toHaveAttribute("aria-disabled", "true");
    fireEvent.focus(switches[0]);
    expect(
      await screen.findByText(
        "Atributos com várias entradas não podem ser destacados.",
      ),
    ).toBeVisible();
    expect(switches).toHaveLength(2);
    expect(switches[1]).toHaveAttribute("aria-disabled", "true");
    fireEvent.focus(switches[1]);
    expect(
      await screen.findByText("Você pode destacar no máximo 1 atributos."),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Adicionar entrada" })[0],
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("assigns an attribute to an empty row and clears its field error", () => {
    const onClearError = vi.fn();
    const onChange = vi.fn();
    const pending = { ...spec("pending", "power"), attribute_id: "" };
    renderTable({
      specs: [pending],
      errors: {
        "variants.0.attributes.0.attribute_id": "Selecione um atributo.",
      },
      onClearError,
      onChange,
    });

    fireEvent.change(screen.getByRole("combobox", { name: "Atributo" }), {
      target: { value: "voltage" },
    });

    expect(onClearError).toHaveBeenCalledWith(
      "variants.0.attributes.0.attribute_id",
    );
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({
        id: "pending",
        attribute_id: "voltage",
        attribute_name: attributes[0]?.name,
      }),
    ]);
  });

  it("edits translated row labels, removes one entry and confirms group deletion", () => {
    const first = spec("line-1");
    const second = { ...spec("line-2"), order: 1 };
    const onChange = vi.fn();
    const onClearError = vi.fn();
    renderTable({
      specs: [first, second],
      onChange,
      onClearError,
      errors: { "variants.0.attributes.0.description.en": "Revise o rótulo." },
    });

    fireEvent.change(
      screen.getAllByPlaceholderText("Rótulo (opcional) — ex: @1 Ohm")[0]!,
      { target: { value: "Bridge" } },
    );
    expect(onClearError).toHaveBeenCalledWith(
      "variants.0.attributes.0.description.en",
    );
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({
        id: "line-1",
        description: { pt: "", en: "Bridge" },
      }),
      expect.objectContaining({ id: "line-2" }),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Remover linha 2" }));
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "line-1", order: 0 }),
    ]);

    fireEvent.click(
      screen.getByRole("button", { name: "Remover grupo e seus atributos" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Excluir grupo de especificações?",
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onChange).toHaveBeenCalledTimes(2);

    fireEvent.click(
      screen.getByRole("button", { name: "Remover grupo e seus atributos" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("deletes one attribute group while preserving other groups and cancels without mutation", () => {
    const onChange = vi.fn();
    renderTable({
      specs: [spec("power-line"), spec("audio-line", "audio")],
      attributeGroups: groups,
      onChange,
    });

    fireEvent.click(
      screen.getAllByRole("button", { name: "Remover especificação" })[0]!,
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Excluir especificação?",
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Tensão");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Remover especificação" })[0]!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "audio-line", group_id: "audio" }),
    ]);
  });

  it("removes one attribute row without disturbing the other row in its group", () => {
    const onChange = vi.fn();
    const onClearError = vi.fn();
    renderTable({
      specs: [
        spec("voltage-line"),
        { ...spec("power-line"), attribute_id: "power" },
      ],
      onChange,
      onClearError,
    });

    fireEvent.click(
      screen.getAllByRole("button", { name: "Remover especificação" })[0]!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "power-line", attribute_id: "power" }),
    ]);
    expect(onClearError).not.toHaveBeenCalled();
  });

  it("keeps legacy groups visible and guides setup when no attribute groups exist", () => {
    renderTable({
      specs: [spec("legacy-line", "removed-group")],
      attributeGroups: [],
    });

    expect(screen.getByText("Grupo")).toBeInTheDocument();
    expect(
      screen.getByText(/Nenhum grupo de atributos cadastrado/),
    ).toBeInTheDocument();
  });
});
