import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  remove: vi.fn(),
  uploadVersion: vi.fn(),
  success: vi.fn(),
  apiError: vi.fn(),
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  deleteApiLibraryIdVersionsVersionId: mocks.remove,
}));
vi.mock("@/hooks/use-upload", () => ({
  useLibraryUpload: () => ({ uploadVersion: mocks.uploadVersion }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ success: mocks.success, apiError: mocks.apiError }),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
  }) => <button {...props}>{children}</button>,
}));

import { AssetVersionsTab } from "./asset-versions-tab";
import type { LibraryAsset } from "@/api/stetsom/model";

const asset = (type = "IMAGE") =>
  ({
    id: "asset-1",
    type,
    current_version_id: "version-2",
    versions: [
      {
        version_id: "version-1",
        file_url: "/v1.webp",
        size_bytes: 1024,
        width: 100,
        height: 100,
        created_at: "2026-01-01T12:00:00.000Z",
      },
      {
        version_id: "version-2",
        file_url: "/v2.webp",
        size_bytes: 2048,
        width: 200,
        height: 200,
        created_at: "2026-02-01T12:00:00.000Z",
      },
    ],
  }) as unknown as LibraryAsset;

describe("AssetVersionsTab", () => {
  beforeEach(() => {
    mocks.remove.mockReset().mockResolvedValue(undefined);
    mocks.uploadVersion.mockReset().mockResolvedValue(true);
    mocks.success.mockReset();
    mocks.apiError.mockReset();
  });

  it("lists newest versions first and removes only older versions", async () => {
    const onUploaded = vi.fn();
    render(<AssetVersionsTab asset={asset()} onUploaded={onUploaded} />);
    expect(screen.getByText("v2").closest("li")).toHaveTextContent("Atual");
    expect(screen.getAllByRole("link", { name: "Abrir" })[0]).toHaveAttribute(
      "href",
      "/v2.webp",
    );
    expect(
      screen.getByRole("button", { name: "Remover versão 1" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remover versão 2" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover versão 1" }));
    await waitFor(() =>
      expect(mocks.remove).toHaveBeenCalledWith("asset-1", "version-1"),
    );
    expect(mocks.success).toHaveBeenCalledWith("Versão removida");
    expect(onUploaded).toHaveBeenCalled();
  });

  it("uploads a new version and reports deletion failures", async () => {
    const onUploaded = vi.fn();
    const { container } = render(
      <AssetVersionsTab asset={asset("PDF")} onUploaded={onUploaded} />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(input).toHaveAttribute("accept", "application/pdf");
    fireEvent.change(input, {
      target: {
        files: [new File(["file"], "new.pdf", { type: "application/pdf" })],
      },
    });
    await waitFor(() =>
      expect(mocks.uploadVersion).toHaveBeenCalledWith(
        "asset-1",
        expect.any(File),
      ),
    );
    expect(onUploaded).toHaveBeenCalledTimes(1);

    mocks.remove.mockRejectedValueOnce(new Error("forbidden"));
    fireEvent.click(screen.getByRole("button", { name: "Remover versão 1" }));
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível remover a versão",
      ),
    );
  });

  it("shows image guidance and avoids refreshing when upload is cancelled or rejected", async () => {
    mocks.uploadVersion
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("failed"));
    const onUploaded = vi.fn();
    const { container } = render(
      <AssetVersionsTab asset={asset()} onUploaded={onUploaded} />,
    );
    expect(screen.getByText(/Mantenha a proporção/)).toBeInTheDocument();
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [] } });
    expect(mocks.uploadVersion).not.toHaveBeenCalled();
    fireEvent.change(input, {
      target: { files: [new File(["image"], "new.webp")] },
    });
    await waitFor(() => expect(mocks.uploadVersion).toHaveBeenCalled());
    expect(onUploaded).not.toHaveBeenCalled();
  });
});
