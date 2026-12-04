import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  Scene,
  SphereGeometry,
  Texture,
} from "three";
import { Model3DViewer } from "./model-3d-viewer";

const mocks = vi.hoisted(() => ({
  scene: null as unknown,
  glElement: null as HTMLElement | null,
}));

vi.mock("@react-three/fiber", () => ({
  Canvas: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div data-testid="model-canvas" className={className}>
      {children}
    </div>
  ),
  useThree: () => ({
    camera: {},
    events: {},
    gl: { domElement: mocks.glElement },
  }),
}));
vi.mock("@react-three/drei", () => ({
  Bounds: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Html: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  OrbitControls: () => null,
  useGLTF: () => ({ scene: mocks.scene }),
}));

function createScene() {
  const scene = new Scene();
  const texture = new Texture();
  const mesh = new Mesh(
    new SphereGeometry(),
    new MeshStandardMaterial({ map: texture }),
  );
  scene.add(mesh);
  return { scene, texture };
}

beforeEach(() => {
  const { scene, texture } = createScene();
  mocks.scene = scene;
  mocks.glElement = document.createElement("div");
  mocks.glElement.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 100,
    height: 100,
    right: 100,
    bottom: 100,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  Object.assign(mocks, { texture });
});

describe("Model3DViewer", () => {
  it("shows the model on the configured background and disables texture mipmaps", () => {
    const texture = (mocks as typeof mocks & { texture: Texture }).texture;
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const view = render(
      <Model3DViewer
        url="/speaker.glb"
        backgroundColor="#123456"
        backgroundImage="/studio.jpg"
        touchOrbitLabel="Permitir toque"
        stopTouchOrbitLabel="Bloquear toque"
        className="preview"
      />,
    );
    consoleError.mockRestore();
    expect(
      (view.container.firstElementChild as HTMLElement).style.backgroundColor,
    ).toBe("rgb(18, 52, 86)");
    expect(
      (view.container.firstElementChild as HTMLElement).style.backgroundImage,
    ).toBe('url("/studio.jpg")');
    expect(view.container.firstElementChild).toHaveClass("preview");
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.minFilter).toBe(LinearFilter);
  });

  it("uses the dark fallback and lets touch users toggle orbit controls", () => {
    const view = render(
      <Model3DViewer
        url="/speaker.glb"
        touchOrbitLabel="Permitir toque"
        stopTouchOrbitLabel="Bloquear toque"
      />,
    );
    expect(view.container.firstElementChild).toHaveClass("bg-brand-dark");
    expect(screen.getByTestId("model-canvas")).toHaveClass("touch-pan-y!");
    fireEvent.click(screen.getByRole("button", { name: "Permitir toque" }));
    expect(
      screen.getByRole("button", { name: "Bloquear toque" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("model-canvas")).toHaveClass("touch-none!");
  });
});
