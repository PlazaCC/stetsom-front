import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/editor/block-text/block-text-editor", () => ({
  BlockTextEditor: ({
    initialContent,
    onChange,
  }: {
    initialContent: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label="Texto rico"
      value={initialContent}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));
vi.mock("@/components/ui/youtube-embed", () => ({
  YouTubeEmbed: ({ url }: { url: string }) => (
    <div data-testid="video-preview">{url}</div>
  ),
}));
vi.mock("./admin-text-editor", () => ({
  AdminTextEditor: ({
    value,
    onChange,
    renderPreview,
  }: {
    value: string;
    onChange: (value: string) => void;
    renderPreview?: (value: string) => React.ReactNode;
  }) => (
    <>
      <textarea
        aria-label="HTML seguro"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {renderPreview?.(value)}
    </>
  ),
}));
vi.mock("./html-block-preview", () => ({
  HtmlBlockPreview: ({ html }: { html: string }) => (
    <div data-testid="html-preview">{html}</div>
  ),
}));
vi.mock("./library-asset-picker", () => ({
  LibraryAssetPicker: ({
    label,
    type,
    value,
    onChange,
  }: {
    label?: string;
    type: string;
    value: unknown;
    onChange: (value: { library_id: string; file_url: string } | null) => void;
  }) => (
    <div>
      <span>{label ?? type}</span>
      <output>{JSON.stringify(value)}</output>
      <button
        type="button"
        onClick={() =>
          onChange({ library_id: "asset-1", file_url: "/asset.jpg" })
        }
      >
        Selecionar {label ?? type}
      </button>
      <button type="button" onClick={() => onChange(null)}>
        Remover {label ?? type}
      </button>
    </div>
  ),
}));

import { PRODUCT_BLOCK_REGISTRY } from "./product-block-registry";

function FormHarness({ type }: { type: keyof typeof PRODUCT_BLOCK_REGISTRY }) {
  const [data, setData] = useState(PRODUCT_BLOCK_REGISTRY[type].defaultData);
  const Form = PRODUCT_BLOCK_REGISTRY[type].Form;
  return <Form data={data} onChange={setData} />;
}

describe("product block registry", () => {
  it("defines defaults and menu visibility for every supported block type", () => {
    expect(Object.keys(PRODUCT_BLOCK_REGISTRY)).toEqual([
      "TEXT",
      "IMAGE",
      "VIDEO",
      "HTML",
      "MODEL3D",
      "GALLERY",
    ]);
    expect(PRODUCT_BLOCK_REGISTRY.IMAGE.defaultData).toMatchObject({
      library_id: "",
      layout: "full",
    });
    expect(PRODUCT_BLOCK_REGISTRY.MODEL3D.defaultData).toMatchObject({
      modelFile: "",
      backgroundImage: "",
    });
    expect(PRODUCT_BLOCK_REGISTRY.GALLERY.hideFromMenu).toBe(true);
    expect(PRODUCT_BLOCK_REGISTRY.VIDEO.hideFromMenu).toBeUndefined();
  });

  it("previews only supported YouTube links and preserves optional video headings", () => {
    const onChange = vi.fn();
    function VideoHarness() {
      const [data, setData] = useState({
        ...PRODUCT_BLOCK_REGISTRY.VIDEO.defaultData,
      });
      const Form = PRODUCT_BLOCK_REGISTRY.VIDEO.Form;
      return (
        <Form
          data={data}
          onChange={(next) => {
            setData(next);
            onChange(next);
          }}
        />
      );
    }
    render(<VideoHarness />);
    fireEvent.change(screen.getByLabelText("Título (opcional)"), {
      target: { value: "Demonstração" },
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Demonstração" }),
    );
    fireEvent.change(screen.getByLabelText("URL do vídeo (YouTube)"), {
      target: { value: "https://www.youtube.com/watch?v=abcdefghijk" },
    });
    expect(screen.getByTestId("video-preview")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("URL do vídeo (YouTube)"), {
      target: { value: "javascript:alert(1)" },
    });
    expect(screen.queryByTestId("video-preview")).not.toBeInTheDocument();
  });

  it("keeps HTML input and preview synchronized", () => {
    render(<FormHarness type="HTML" />);
    fireEvent.change(screen.getByLabelText("HTML seguro"), {
      target: { value: "<section>Detalhes</section>" },
    });
    expect(screen.getByTestId("html-preview")).toHaveTextContent(
      "<section>Detalhes</section>",
    );
    expect(document.querySelector("p")?.textContent).toContain("Scripts");
  });

  it("validates optional image links and synchronizes selected library assets", () => {
    render(<FormHarness type="IMAGE" />);
    const link = screen.getByLabelText("Link da imagem (opcional)");
    fireEvent.change(link, { target: { value: "javascript:alert(1)" } });
    expect(link).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/URL inválida/)).toBeInTheDocument();
    fireEvent.change(link, { target: { value: "/produtos" } });
    expect(link).toHaveAttribute("aria-invalid", "false");
    fireEvent.click(screen.getByRole("button", { name: "Selecionar IMAGE" }));
    expect(screen.getByText(/asset-1/)).toBeInTheDocument();
  });

  it("updates rich text and gallery assets without mutating existing data", () => {
    const { unmount } = render(<FormHarness type="TEXT" />);
    fireEvent.change(screen.getByLabelText("Texto rico"), {
      target: { value: "<p>Conteúdo</p>" },
    });
    expect(screen.getByLabelText("Texto rico")).toHaveValue("<p>Conteúdo</p>");
    unmount();

    render(<FormHarness type="GALLERY" />);
    fireEvent.click(screen.getByRole("button", { name: "Selecionar IMAGE" }));
    expect(screen.getByText(/asset-1/)).toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Remover IMAGE" })[0]!,
    );
    expect(screen.queryByText(/asset-1/)).not.toBeInTheDocument();
  });

  it("keeps model file, background image, and color fields editable", () => {
    render(<FormHarness type="MODEL3D" />);
    fireEvent.change(screen.getByLabelText("Selecionar cor de fundo"), {
      target: { value: "#334455" },
    });
    expect(screen.getByLabelText("Selecionar cor de fundo")).toHaveValue(
      "#334455",
    );
    fireEvent.change(screen.getByLabelText("Cor de fundo (opcional)"), {
      target: { value: "#334455" },
    });
    expect(screen.getByLabelText("Cor de fundo (opcional)")).toHaveValue(
      "#334455",
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Selecionar Imagem de fundo (opcional)",
      }),
    );
    expect(screen.getByText(/asset-1/)).toBeInTheDocument();
  });
});
