import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    ({
      photoCounter: `${values?.current}/${values?.total}`,
      lightboxClose: "Fechar galeria",
      lightboxPrevious: "Foto anterior",
      lightboxNext: "Próxima foto",
      thumbnail: `Foto ${values?.index}: ${values?.name}`,
    })[key] ?? key,
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

import { ProductLightbox } from "./product-lightbox";

describe("ProductLightbox", () => {
  it("navigates images with arrows, thumbnails, and keyboard and restores body scroll", async () => {
    const onIndexChange = vi.fn();
    const onClose = vi.fn();
    document.body.style.overflow = "auto";
    const { rerender, unmount } = render(
      <ProductLightbox
        images={["/one.webp", "/two.webp", "/three.webp"]}
        index={0}
        alt="Amplificador"
        onIndexChange={onIndexChange}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole("dialog", { name: "1/3" })).toHaveAttribute(
      "aria-modal",
      "true",
    );
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("img", { name: "Amplificador" })).toHaveAttribute(
      "data-src",
      "/one.webp",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Foto 2: Amplificador" }),
    );
    expect(onIndexChange).toHaveBeenCalledWith(1);
    rerender(
      <ProductLightbox
        images={["/one.webp", "/two.webp", "/three.webp"]}
        index={1}
        alt="Amplificador"
        onIndexChange={onIndexChange}
        onClose={onClose}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Foto 2: Amplificador" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "Foto anterior" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
    unmount();
    await waitFor(() => expect(document.body.style.overflow).toBe("auto"));
  });

  it("supports a single preview image and renders nothing for an empty gallery", () => {
    const close = vi.fn();
    const { rerender } = render(
      <ProductLightbox
        images={["blob:preview"]}
        index={4}
        alt="Prévia"
        previewMode
        onIndexChange={vi.fn()}
        onClose={close}
      />,
    );
    expect(screen.getByRole("dialog", { name: "1/1" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Prévia" })).toHaveAttribute(
      "src",
      "blob:preview",
    );
    expect(
      screen.queryByRole("button", { name: "Próxima foto" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar galeria" }));
    expect(close).toHaveBeenCalled();
    rerender(
      <ProductLightbox
        images={[]}
        index={0}
        alt="Sem fotos"
        onIndexChange={vi.fn()}
        onClose={close}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
