import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SocialPostsField, type SocialPostDraft } from "./social-posts-field";

vi.mock("@/app/admin/_components/crud/admin-reorder-field", () => ({
  AdminReorderField: ({
    label,
    items,
    onChange,
  }: {
    label: string;
    items: SocialPostDraft[];
    onChange: (items: SocialPostDraft[]) => void;
  }) => (
    <button type="button" onClick={() => onChange([...items].reverse())}>
      {label} de {items.length}
    </button>
  ),
}));

vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { pt?: string };
    onChange: (value: { pt: string }) => void;
  }) => (
    <label>
      {label}
      <textarea
        value={value.pt ?? ""}
        onChange={(event) => onChange({ pt: event.target.value })}
      />
    </label>
  ),
}));

vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryAssetPicker: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { library_id?: string; file_url?: string };
    onChange: (asset: { library_id: string; file_url: string } | null) => void;
  }) => (
    <div>
      <span>{label}</span>
      <span>{value.file_url ?? "Sem imagem"}</span>
      <button
        type="button"
        onClick={() =>
          onChange({ library_id: "image-1", file_url: "/post.webp" })
        }
      >
        Selecionar imagem
      </button>
      <button type="button" onClick={() => onChange(null)}>
        Limpar imagem
      </button>
    </div>
  ),
}));

function Harness({ initial }: { initial: SocialPostDraft[] }) {
  const [posts, setPosts] = useState(initial);
  return (
    <>
      <SocialPostsField label="Publicações" posts={posts} onChange={setPosts} />
      <output>{JSON.stringify(posts)}</output>
    </>
  );
}

describe("SocialPostsField", () => {
  it("adds, edits, uploads, clears, and removes a manual post", () => {
    render(<Harness initial={[]} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar publicação" }),
    );
    expect(
      screen.getByRole("article", { name: "Publicação 1" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selecionar imagem" }));
    fireEvent.change(screen.getByLabelText("Link da publicação"), {
      target: { value: "https://instagram.com/p/test" },
    });
    fireEvent.change(screen.getByLabelText("Legenda"), {
      target: { value: "Nova publicação" },
    });
    fireEvent.change(screen.getByLabelText("Data da publicação"), {
      target: { value: "2026-12-08" },
    });

    expect(screen.getByText("/post.webp")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("https://instagram.com/p/test"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("Nova publicação")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2026-12-08")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Limpar imagem" }));
    expect(screen.getByText("Sem imagem")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Remover publicação 1" }),
    );
    expect(
      screen.queryByRole("article", { name: "Publicação 1" }),
    ).not.toBeInTheDocument();
  });

  it("sends the full draft through the shared reorder field", () => {
    const posts: SocialPostDraft[] = [
      { id: "one", caption: { pt: "Primeira" } },
      { id: "two", caption: { pt: "Segunda" } },
    ];
    const onChange = vi.fn();
    render(
      <SocialPostsField
        label="Publicações"
        posts={posts}
        onChange={onChange}
      />,
    );

    const secondPost = screen.getByLabelText("Publicação 2");
    fireEvent.click(
      within(secondPost).getByRole("button", { name: "Posição de 2" }),
    );
    expect(onChange).toHaveBeenCalledWith([...posts].reverse());
  });

  it("shows the API permalink error and clears it when the field changes", () => {
    const onClearServerError = vi.fn();
    const posts: SocialPostDraft[] = [{ id: "one", permalink: "invalid" }];
    render(
      <SocialPostsField
        label="Publicações"
        posts={posts}
        onChange={vi.fn()}
        serverErrors={{
          "social_feed.posts.0.permalink": "Campo: valor inválido.",
        }}
        errorPathPrefix="social_feed.posts"
        onClearServerError={onClearServerError}
      />,
    );

    const link = screen.getByLabelText("Link da publicação");
    expect(screen.getByText("Campo: valor inválido.")).toBeInTheDocument();
    expect(link).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(link, {
      target: { value: "https://instagram.com/p/test" },
    });
    expect(onClearServerError).toHaveBeenCalledWith(
      "social_feed.posts.0.permalink",
    );
  });
});
