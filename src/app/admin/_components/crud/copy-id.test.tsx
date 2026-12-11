import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyId } from "./copy-id";

afterEach(() => vi.restoreAllMocks());

describe("CopyId", () => {
  it("copies an identifier and confirms the action accessibly", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(<CopyId value="attribute-123" />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Copiar identificador attribute-123",
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Identificador copiado" }),
      ).toBeInTheDocument(),
    );
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("attribute-123");
  });

  it("falls back to a temporary textarea when clipboard permission is denied", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn(() => true),
    });
    const execCommand = vi.mocked(document.execCommand);
    render(<CopyId value="group-9" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Copiar identificador group-9" }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Identificador copiado" }),
      ).toBeInTheDocument(),
    );
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });
});
