import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { PartnerLocation } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ParceirosContent } from "./parceiros-content";

const mocks = vi.hoisted(() => ({
  locations: [] as PartnerLocation[],
  countries: [{ code: "BR", name: "Brasil" }],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  confirmLocation: vi.fn(),
  resolveOne: vi.fn(),
  resolveBatch: vi.fn(),
  preview: vi.fn(),
  invalidate: vi.fn(),
  success: vi.fn(),
  apiError: vi.fn(),
  capture: vi.fn(),
  clear: vi.fn(),
  push: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));

vi.mock("@/api/stetsom", () => ({
  deleteApiPartnerLocationsId: mocks.remove,
  getGetApiPartnerLocationsAdminQueryKey: () => ["partners"],
  postApiPartnerLocations: mocks.create,
  patchApiPartnerLocationsId: mocks.update,
  postApiPartnerLocationsIdLocationResolution: mocks.resolveOne,
  postApiPartnerLocationsLocationPreview: mocks.preview,
  postApiPartnerLocationsLocationResolutions: mocks.resolveBatch,
  putApiPartnerLocationsIdLocation: mocks.confirmLocation,
  useGetApiGeocodeCountries: () => ({ data: { countries: mocks.countries } }),
  useGetApiPartnerLocationsAdmin: () => ({
    data: mocks.locations,
    isLoading: false,
    isSuccess: true,
  }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: unknown) => unknown | Promise<unknown>;
    onSuccess?: (value: unknown) => unknown;
    onError?: (error: unknown) => unknown;
  }) => ({
    isPending: false,
    mutate: async (value: unknown) => {
      try {
        const result = await options.mutationFn(value);
        await options.onSuccess?.(result);
      } catch (error) {
        options.onError?.(error);
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({
    success: mocks.success,
    apiError: mocks.apiError,
    error: mocks.apiError,
  }),
}));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => ({
    errors: {},
    capture: mocks.capture,
    clear: mocks.clear,
  }),
}));
vi.mock("next/dynamic", () => ({
  default:
    () =>
    ({
      onLocationRequest,
    }: {
      onLocationRequest: (lat: number, lng: number) => void;
    }) => (
      <button type="button" onClick={() => onLocationRequest(-22.9, -43.2)}>
        Marcar ponto no mapa
      </button>
    ),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    header,
    footer,
  }: {
    children: React.ReactNode;
    header?: React.ReactNode;
    footer?: React.ReactNode;
  }) => (
    <main>
      {header}
      {children}
      {footer}
    </main>
  ),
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
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        <p>{description}</p>
        <button type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel}>
          Cancelar confirmação
        </button>
      </div>
    ) : null,
}));
vi.mock("@/app/admin/_components/crud/admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    toolbar,
    action,
    emptyTitle,
    emptyDescription,
  }: {
    columns: {
      key: string;
      header: React.ReactNode;
      render?: (row: PartnerLocation, index: number) => React.ReactNode;
    }[];
    data: PartnerLocation[];
    toolbar: React.ReactNode;
    action: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
  }) => (
    <section>
      {toolbar}
      {action}
      {data.length ? (
        <div>
          {columns.map((column) => (
            <div key={column.key}>{column.header}</div>
          ))}
          {data.map((row, index) => (
            <article key={row.id} aria-label={row.name}>
              {columns.map((column) => (
                <div key={column.key}>{column.render?.(row, index)}</div>
              ))}
            </article>
          ))}
        </div>
      ) : (
        <div>
          <h2>{emptyTitle}</h2>
          <p>{emptyDescription}</p>
        </div>
      )}
    </section>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-search-input", () => ({
  AdminSearchInput: ({
    value,
    onChange,
    placeholder,
  }: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
  }) => (
    <input
      aria-label={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-row-actions", () => ({
  AdminRowActions: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AdminRowAction: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <div role="dialog">{children}</div>
  ),
  DialogBody: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    render,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    render?: React.ReactElement;
  }) =>
    render ? (
      <a href="#map">{children}</a>
    ) : (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ),
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({
    children,
    ...props
  }: {
    children: React.ReactNode;
    "aria-label"?: string;
  }) => (
    <button type="button" aria-label={props["aria-label"] ?? "Ações"}>
      {children}
    </button>
  ),
}));
vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: () => null,
  TooltipTrigger: ({
    children,
    render,
  }: {
    children: React.ReactNode;
    render?: React.ReactNode;
  }) => (
    <>
      {render}
      {children}
    </>
  ),
}));
vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    onCheckedChange,
    ...props
  }: {
    checked: boolean;
    onCheckedChange: (value: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      type="checkbox"
      checked={checked}
      aria-label={props["aria-label"]}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));
vi.mock("./import-partners-dialog", () => ({
  ImportPartnersDialog: ({
    noun,
    onClose,
    onImported,
  }: {
    noun: string;
    onClose: () => void;
    onImported: () => void;
  }) => (
    <div role="dialog">
      Importação {noun}
      <button type="button" onClick={onImported}>
        Concluir importação
      </button>
      <button type="button" onClick={onClose}>
        Fechar importação
      </button>
    </div>
  ),
}));

const location = (
  id: string,
  overrides: Partial<PartnerLocation> = {},
): PartnerLocation => ({
  id,
  type: "REPRESENTATIVE",
  name: `Parceiro ${id}`,
  country_code: "BR",
  address: "Rua Central, 10",
  city: "São Paulo",
  state: "SP",
  zip: "01000-000",
  is_active: true,
  location_verified: false,
  location_precision: "APPROXIMATE",
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
  ...overrides,
});

beforeEach(() => {
  mocks.locations = [];
  for (const mock of [
    mocks.create,
    mocks.update,
    mocks.remove,
    mocks.confirmLocation,
    mocks.resolveOne,
    mocks.resolveBatch,
    mocks.preview,
    mocks.invalidate,
    mocks.success,
    mocks.apiError,
    mocks.capture,
    mocks.clear,
  ])
    mock.mockReset();
  mocks.create.mockResolvedValue(location("created"));
  mocks.update.mockResolvedValue(location("edited"));
  mocks.confirmLocation.mockResolvedValue({});
  mocks.preview.mockResolvedValue({
    status: "INSUFFICIENT_DATA",
    reason: "Informe CEP ou cidade para buscar uma sugestão.",
  });
});

describe("ParceirosContent", () => {
  it("renders representative creation as a dedicated page instead of a dialog", () => {
    render(
      <ParceirosContent activeType="REPRESENTATIVE" editorMode="create" />,
    );

    expect(
      screen.getByRole("heading", { name: "Novo Representante", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeInTheDocument();
  });

  it("loads a representative edit route directly as a dedicated page", () => {
    mocks.locations = [location("direct-edit", { name: "Rede Direta" })];
    render(
      <ParceirosContent activeType="REPRESENTATIVE" editorMode="direct-edit" />,
    );

    expect(
      screen.getByRole("heading", { name: "Editar Representante", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Rede Direta",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders service center creation and direct editing as dedicated pages", () => {
    const { unmount } = render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );
    expect(
      screen.getByRole("heading", {
        name: "Nova Assistência Técnica",
        level: 1,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    unmount();

    mocks.locations = [
      location("direct-center", {
        type: "SERVICE_CENTER",
        name: "Oficina Direta",
      }),
    ];
    render(
      <ParceirosContent
        activeType="SERVICE_CENTER"
        editorMode="direct-center"
      />,
    );
    expect(
      screen.getByRole("heading", {
        name: "Editar Assistência Técnica",
        level: 1,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Oficina Direta",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("retries only location confirmation after a representative was created", async () => {
    mocks.confirmLocation.mockRejectedValueOnce(new Error("location failed"));
    render(
      <ParceirosContent activeType="REPRESENTATIVE" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Rede ABC" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua A, 12" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "São Paulo" },
    });
    fireEvent.change(screen.getByPlaceholderText("-23.5505"), {
      target: { value: "-23.55, -46.63" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e confirmar" }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.apiError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.stringContaining("Os dados foram salvos"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar e confirmar" }));
    await waitFor(() => expect(mocks.confirmLocation).toHaveBeenCalledTimes(2));
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("creates a representative with paired map coordinates and confirms the location", async () => {
    render(
      <ParceirosContent activeType="REPRESENTATIVE" editorMode="create" />,
    );
    expect(
      screen.getByRole("heading", { name: "Novo Representante", level: 1 }),
    ).toBeInTheDocument();

    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Rede ABC" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua A, 12" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "São Paulo" },
    });
    fireEvent.change(screen.getByPlaceholderText("-23.5505"), {
      target: { value: "-23.55, -46.63" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e confirmar" }));

    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "REPRESENTATIVE",
          name: "Rede ABC",
          address: "Rua A, 12",
          city: "São Paulo",
          country_code: "BR",
          lat: -23.55,
          lng: -46.63,
          is_active: true,
        }),
      ),
    );
    expect(mocks.confirmLocation).toHaveBeenCalledWith("created", {
      lat: -23.55,
      lng: -46.63,
    });
    expect(mocks.success).toHaveBeenCalledWith(
      "Representante criado com sucesso.",
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["partners"] });
  });

  it("saves as pending when Enter submits the editor", async () => {
    const user = userEvent.setup();
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Oficina ABC" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua A, 12" },
    });
    const city = document.getElementById("partner-location-city")!;
    fireEvent.change(city, { target: { value: "São Paulo" } });
    city.focus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    expect(mocks.confirmLocation).not.toHaveBeenCalled();
  });

  it("shows the correct entity when an assistance record is absent", () => {
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="missing" />,
    );
    expect(
      screen.getByRole("heading", {
        name: "Assistência técnica não encontrada",
      }),
    ).toBeInTheDocument();
  });

  it("requires coordinate pairs and applies a GeoNames suggestion before confirmation", async () => {
    mocks.preview.mockResolvedValue({
      status: "FOUND",
      display_name: "São Paulo",
      precision: "CITY",
      lat: -23.55,
      lng: -46.63,
    });
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Oficina ABC" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua A, 12" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "São Paulo" },
    });
    fireEvent.change(screen.getByPlaceholderText("-23.5505"), {
      target: { value: "-23.55" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar como pendente" }),
    );
    expect(
      screen.getByText("Informe latitude e longitude válidas juntas."),
    ).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText("-46.6333"), {
      target: { value: "-46.63" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buscar localidade" }));
    await waitFor(() =>
      expect(
        screen.getByText("Sugestão GeoNames · São Paulo"),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Usar sugestão" }));
    expect(screen.getByPlaceholderText("-23.5505")).toHaveValue("-23.55");
    fireEvent.click(screen.getByRole("button", { name: "Salvar e confirmar" }));
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "SERVICE_CENTER",
          lat: -23.55,
          lng: -46.63,
        }),
      ),
    );
    expect(mocks.confirmLocation).toHaveBeenCalledWith("created", {
      lat: -23.55,
      lng: -46.63,
    });
  });

  it("keeps the form usable when the location preview service fails", async () => {
    mocks.preview.mockRejectedValue(new Error("service unavailable"));
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Oficina Curitiba" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua Central, 10" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "Curitiba" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buscar localidade" }));
    expect(
      await screen.findByText(
        "Não foi possível consultar o catálogo GeoNames agora.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Salvar como pendente" }),
    ).toBeEnabled();
  });

  it("validates coordinate ranges and explains insufficient search data", async () => {
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Buscar localidade" }));
    expect(
      await screen.findByText(
        "Informe CEP ou cidade para buscar uma sugestão.",
      ),
    ).toBeInTheDocument();

    const latitude = screen.getByPlaceholderText("-23.5505");
    fireEvent.change(latitude, { target: { value: "91" } });
    expect(
      screen.getByText("A coordenada está fora dos limites geográficos."),
    ).toBeInTheDocument();
    fireEvent.change(latitude, { target: { value: "-120, 200" } });
    expect(
      screen.getByText(
        "As coordenadas coladas estão fora dos limites geográficos.",
      ),
    ).toBeInTheDocument();
    fireEvent.change(latitude, { target: { value: "" } });

    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "Curitiba" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Cidade, região ou código postal"),
      { target: { value: "80000-000" } },
    );
    fireEvent.change(
      screen
        .getByText("Estado / província")
        .parentElement!.querySelector("input")!,
      { target: { value: "PR" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Buscar localidade" }));
    await waitFor(() =>
      expect(mocks.preview).toHaveBeenCalledWith({
        country_code: "BR",
        zip: "80000-000",
        city: "Curitiba",
        state: "PR",
      }),
    );
  });

  it("preserves valid editor data and reports an API error when creating a partner fails", async () => {
    mocks.create.mockRejectedValueOnce(new Error("service unavailable"));
    render(
      <ParceirosContent activeType="REPRESENTATIVE" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Rede ABC" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua A, 12" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "São Paulo" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar como pendente" }),
    );

    await waitFor(() =>
      expect(mocks.capture).toHaveBeenCalledWith(expect.any(Error)),
    );
    expect(mocks.apiError).toHaveBeenCalledWith(
      expect.any(Error),
      "Não foi possível criar representante.",
    );
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Rede ABC",
    );
  });

  it("reports a failed bulk lookup and keeps selected partners available for retry", async () => {
    mocks.locations = [location("p-1"), location("p-2")];
    mocks.resolveBatch.mockRejectedValueOnce(new Error("service unavailable"));
    render(<ParceirosContent activeType="REPRESENTATIVE" />);
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Selecionar parceiros visíveis" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Encontrar localizações (2)" }),
    );

    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível localizar os parceiros selecionados",
      ),
    );
    expect(
      screen.getByRole("button", { name: "Encontrar localizações (2)" }),
    ).toBeEnabled();
  });

  it("confirms map-picked coordinates, lets editors revert them, and saves the confirmed point", async () => {
    mocks.locations = [
      location("map-partner", {
        type: "SERVICE_CENTER",
        lat: -23.5,
        lng: -46.6,
      }),
    ];
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="map-partner" />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Marcar ponto no mapa" }),
    );
    expect(screen.getAllByRole("dialog").at(-1)).toHaveTextContent(
      "Alterar ponto no mapa?",
    );
    fireEvent.click(screen.getByRole("button", { name: "Usar este ponto" }));
    expect(screen.getByPlaceholderText("-23.5505")).toHaveValue("-22.9");
    expect(
      screen.getByText(
        "Coordenadas alteradas em relação ao cadastro original.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Reverter coordenadas" }),
    );
    expect(screen.getByPlaceholderText("-23.5505")).toHaveValue("-23.5");
    fireEvent.click(
      screen.getByRole("button", { name: "Marcar ponto no mapa" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Usar este ponto" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar e confirmar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        "map-partner",
        expect.objectContaining({ lat: -22.9, lng: -43.2 }),
      ),
    );
    expect(mocks.confirmLocation).toHaveBeenCalledWith("edited", {
      lat: -22.9,
      lng: -43.2,
    });
  });

  it("rejects incomplete coordinates and supports search, state/map filters and bulk resolution", async () => {
    mocks.locations = Array.from({ length: 12 }, (_, index) =>
      location(`p-${index + 1}`, {
        state: index < 11 ? "SP" : "RJ",
        lat: index === 0 ? undefined : -23.5,
        lng: index === 0 ? undefined : -46.6,
        location_verified: index === 1,
        name: index === 0 ? "Sem coordenadas" : `Parceiro ${index + 1}`,
      }),
    );
    mocks.resolveBatch.mockImplementation(
      async ({ ids }: { ids: string[] }) => ({
        processed: ids.length,
        resolved: ids.length,
        not_found: 0,
        insufficient_data: 0,
        skipped_confirmed: 0,
      }),
    );
    render(<ParceirosContent activeType="REPRESENTATIVE" />);
    fireEvent.change(screen.getByLabelText("Buscar por nome ou cidade"), {
      target: { value: "Sem coordenadas" },
    });
    expect(
      within(
        screen.getByRole("article", { name: "Sem coordenadas" }),
      ).getByText("Sem coordenadas"),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Buscar por nome ou cidade"), {
      target: { value: "" },
    });
    fireEvent.change(screen.getAllByRole("combobox")[0]!, {
      target: { value: "SP" },
    });
    expect(
      within(
        screen.getByRole("article", { name: "Sem coordenadas" }),
      ).getByText("São Paulo/SP"),
    ).toBeInTheDocument();
    fireEvent.change(screen.getAllByRole("combobox")[1]!, {
      target: { value: "MISSING" },
    });
    expect(
      screen.getByRole("article", { name: "Sem coordenadas" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getAllByRole("combobox")[1]!, {
      target: { value: "" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Selecionar parceiros visíveis" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Selecionar parceiros visíveis" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Selecionar parceiros visíveis" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar todos os 11 resultados" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Selecionar parceiros visíveis" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Selecionar parceiros visíveis" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar todos os 11 resultados" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Encontrar localizações (11)" }),
    );
    await waitFor(() =>
      expect(mocks.resolveBatch).toHaveBeenCalledWith({
        ids: Array.from({ length: 11 }, (_, index) => `p-${index + 1}`),
      }),
    );
    expect(mocks.success).toHaveBeenCalledWith(
      expect.stringContaining("11 localizações preenchidas"),
    );
  });

  it("edits, toggles, deletes, resolves and opens the partner import workflow", async () => {
    mocks.locations = [
      location("partner-1", { type: "SERVICE_CENTER", lat: -23.5, lng: -46.6 }),
    ];
    mocks.resolveOne.mockResolvedValue({});
    mocks.remove.mockResolvedValue({});
    render(<ParceirosContent activeType="SERVICE_CENTER" />);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(mocks.push).toHaveBeenCalledWith(
      "/painel-web/parceiros/assistencias/partner-1",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Ações para Parceiro partner-1" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Localizar no mapa" }));
    await waitFor(() =>
      expect(mocks.resolveOne).toHaveBeenCalledWith("partner-1"),
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Ações para Parceiro partner-1" }),
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Desativar" }).at(-1)!,
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Desativar assistência?",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Cancelar confirmação" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ações para Parceiro partner-1" }),
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Desativar" }).at(-1)!,
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Desativar" }).at(-1)!,
    );
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("partner-1", {
        is_active: false,
      }),
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Ações para Parceiro partner-1" }),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" }).at(-1)!);
    fireEvent.click(
      screen.getByRole("button", { name: "Cancelar confirmação" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ações para Parceiro partner-1" }),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" }).at(-1)!);
    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" }).at(-1)!);
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("partner-1"));

    fireEvent.click(screen.getByRole("button", { name: "Importar planilha" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Importação assistência",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Concluir importação" }),
    );
    expect(mocks.invalidate).toHaveBeenCalled();
  });

  it("reactivates an inactive service center and explains a failed location lookup", async () => {
    mocks.locations = [
      location("inactive-center", { type: "SERVICE_CENTER", is_active: false }),
    ];
    mocks.resolveOne.mockRejectedValueOnce(new Error("offline"));
    render(<ParceirosContent activeType="SERVICE_CENTER" />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Ações para Parceiro inactive-center",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Ativar" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Parceiro inactive-center será ativada.",
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Ativar" }).at(-1)!);
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("inactive-center", {
        is_active: true,
      }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Ações para Parceiro inactive-center",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Localizar no mapa" }));
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível localizar o parceiro",
      ),
    );
  });

  it("saves the selected country, service details, contacts and pasted coordinate pair", async () => {
    mocks.countries = [
      { code: "BR", name: "Brasil" },
      { code: "US", name: "Estados Unidos" },
    ];
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Stetsom Miami" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "100 Main Street" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "Miami" },
    });
    fireEvent.change(
      document.getElementById("partner-location-country-code")!,
      {
        target: { value: "US" },
      },
    );
    fireEvent.change(
      screen
        .getByText("Estado / província")
        .parentElement!.querySelector("input")!,
      { target: { value: "FL" } },
    );
    fireEvent.change(
      screen.getByText("Especialidade").parentElement!.querySelector("input")!,
      { target: { value: "Instalação de áudio" } },
    );
    fireEvent.change(
      screen.getByText("Telefone").parentElement!.querySelector("input")!,
      { target: { value: "+1 305 555 0100" } },
    );
    fireEvent.change(
      screen.getByText("E-mail").parentElement!.querySelector("input")!,
      { target: { value: "contato@example.test" } },
    );
    fireEvent.change(
      screen.getByText("Website").parentElement!.querySelector("input")!,
      { target: { value: "https://example.test" } },
    );
    fireEvent.paste(screen.getByPlaceholderText("-46.6333"), {
      clipboardData: { getData: () => "38.89, -77.03" },
    });

    expect(screen.getByPlaceholderText("-23.5505")).toHaveValue("38.89");
    expect(screen.getByPlaceholderText("-46.6333")).toHaveValue("-77.03");
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar como pendente" }),
    );

    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "SERVICE_CENTER",
          country_code: "US",
          state: "FL",
          specialty: "Instalação de áudio",
          phone: "+1 305 555 0100",
          email: "contato@example.test",
          website: "https://example.test",
          lat: 38.89,
          lng: -77.03,
        }),
      ),
    );
    expect(mocks.confirmLocation).not.toHaveBeenCalled();
  });

  it("toggles an individual partner in and out of the bulk selection", () => {
    mocks.locations = [location("p-1"), location("p-2")];
    render(<ParceirosContent activeType="REPRESENTATIVE" />);

    const firstPartner = screen.getByRole("checkbox", {
      name: "Selecionar Parceiro p-1",
    });
    fireEvent.click(firstPartner);
    expect(
      screen.getByRole("button", { name: "Encontrar localizações (1)" }),
    ).toBeInTheDocument();

    fireEvent.click(firstPartner);
    expect(
      screen.queryByRole("button", { name: /Encontrar localizações/ }),
    ).not.toBeInTheDocument();
  });

  it("filters map locations consistently across confirmed, pending and missing states", () => {
    mocks.locations = [
      location("confirmed", {
        location_verified: true,
        lat: -23.5,
        lng: -46.6,
      }),
      location("pending", { lat: -22.9, lng: -43.2 }),
      location("missing"),
    ];
    render(<ParceirosContent activeType="REPRESENTATIVE" />);
    const mapFilter = screen.getAllByRole("combobox")[1]!;

    fireEvent.change(mapFilter, { target: { value: "CONFIRMED" } });
    expect(
      screen.getByRole("article", { name: "Parceiro confirmed" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("article", { name: "Parceiro pending" }),
    ).not.toBeInTheDocument();

    fireEvent.change(mapFilter, {
      target: { value: "PENDING_CONFIRMATION" },
    });
    expect(
      screen.getByRole("article", { name: "Parceiro pending" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("article", { name: "Parceiro confirmed" }),
    ).not.toBeInTheDocument();

    fireEvent.change(mapFilter, { target: { value: "MISSING" } });
    expect(
      screen.getByRole("article", { name: "Parceiro missing" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("article", { name: "Parceiro pending" }),
    ).not.toBeInTheDocument();
  });

  it("clears a pasted coordinate pair before saving the location as pending", async () => {
    render(
      <ParceirosContent activeType="SERVICE_CENTER" editorMode="create" />,
    );
    fireEvent.change(document.getElementById("partner-location-name")!, {
      target: { value: "Oficina sem ponto confirmado" },
    });
    fireEvent.change(document.getElementById("partner-location-address")!, {
      target: { value: "Rua Central, 10" },
    });
    fireEvent.change(document.getElementById("partner-location-city")!, {
      target: { value: "Curitiba" },
    });
    fireEvent.change(screen.getByPlaceholderText("-23.5505"), {
      target: { value: "-25.43" },
    });
    fireEvent.change(screen.getByPlaceholderText("-46.6333"), {
      target: { value: "-49.27" },
    });

    fireEvent.change(screen.getByPlaceholderText("-23.5505"), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByPlaceholderText("-46.6333"), {
      target: { value: "" },
    });
    expect(screen.getByPlaceholderText("-23.5505")).toHaveValue("");
    expect(screen.getByPlaceholderText("-46.6333")).toHaveValue("");

    fireEvent.click(
      screen.getByRole("button", { name: "Salvar como pendente" }),
    );
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({ lat: null, lng: null }),
      ),
    );
    expect(mocks.confirmLocation).not.toHaveBeenCalled();
  });
});
