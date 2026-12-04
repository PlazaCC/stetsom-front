import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AdminTagInput } from "./admin-tag-input";

function Harness({ initial = ["amplificador"] }: { initial?: string[] }) {
  const [tags, setTags] = useState(initial);
  return (
    <>
      <AdminTagInput tags={tags} onChange={setTags} className="compact" />
      <output>{tags.join(",")}</output>
    </>
  );
}

describe("AdminTagInput", () => {
  it("normalizes entries, ignores duplicates, and removes tags by button or backspace", () => {
    render(<Harness />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "  subwoofer  " } });
    fireEvent.keyDown(input, { key: "," });
    expect(screen.getByText("amplificador,subwoofer")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "subwoofer" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("amplificador,subwoofer")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Remover tag amplificador" }),
    );
    expect(
      screen.getByText("subwoofer", { selector: "output" }),
    ).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(
      screen.getByPlaceholderText("Digite e pressione Enter"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remover tag subwoofer" }),
    ).not.toBeInTheDocument();
  });

  it("adds a non-empty value on blur and keeps the empty-state placeholder", () => {
    const onChange = vi.fn();
    render(
      <AdminTagInput
        tags={[]}
        onChange={onChange}
        placeholder="Adicionar palavra-chave"
      />,
    );
    const input = screen.getByPlaceholderText("Adicionar palavra-chave");
    fireEvent.change(input, { target: { value: "  premium  " } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(["premium"]);
  });
});
