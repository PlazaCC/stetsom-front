import {
  fireEvent,
  render,
  screen,
  act,
  cleanup,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const resizeObservers: Array<{
  callback: ResizeObserverCallback;
  disconnect: ReturnType<typeof vi.fn>;
}> = [];

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("motion/react", () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div
        {...props}
        data-testid={props.onPointerDown ? "drag-strip" : undefined}
      >
        {children}
      </div>
    ),
  },
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/progress", () => ({
  Progress: (props: { value: number }) => (
    <output data-testid="progress" data-value={props.value} />
  ),
}));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content?: string }) => <div>{content}</div>,
}));
vi.mock("next/image", () => ({
  default: ({
    fill,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => (
    <span
      role="img"
      aria-label={props.alt}
      data-src={props.src}
      data-fill={String(fill)}
    />
  ),
}));

import { TimelineCarousel } from "./timeline-carousel";

const events = [
  { id: "one", year: "1990", title: "Primeiro", description: "Início" },
  {
    id: "two",
    year: "2000",
    title: "Segundo",
    description: "Expansão",
    image: "/second.webp",
  },
  { id: "three", year: "2010", title: "Terceiro", description: "Hoje" },
];

describe("TimelineCarousel", () => {
  beforeEach(() => {
    resizeObservers.length = 0;
    vi.stubGlobal("PointerEvent", MouseEvent);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        callback: ResizeObserverCallback;
        disconnect = vi.fn();
        observe = vi.fn();
        constructor(callback: ResizeObserverCallback) {
          this.callback = callback;
          resizeObservers.push(this);
        }
      },
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the empty state and clamps the initial selection", () => {
    const { container } = render(<TimelineCarousel events={[]} />);
    expect(container.firstChild).toBeNull();
    render(<TimelineCarousel events={events} initialActiveIndex={99} />);
    expect(
      screen.getByRole("button", { name: "Terceiro" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "timelineNext" })).toBeDisabled();
  });

  it("navigates with buttons, cards, keyboard, and desktop measurements", () => {
    render(
      <TimelineCarousel
        events={events}
        label="História"
        title="Nossa história"
        description="Desde 1990"
      />,
    );
    expect(
      screen.getByRole("button", { name: "timelinePrevious" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "timelineNext" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "timelineNext" }));
    expect(screen.getByTestId("progress")).toHaveAttribute("data-value", "50");

    act(() =>
      resizeObservers[0]?.callback(
        [{ contentRect: { width: 1280 } } as ResizeObserverEntry],
        {} as ResizeObserver,
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Primeiro" }));
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByTestId("progress")).toHaveAttribute("data-value", "50");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByTestId("progress")).toHaveAttribute("data-value", "0");
    expect(screen.getByText("Nossa história")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Segundo" })).toHaveAttribute(
      "data-src",
      "/second.webp",
    );
  });

  it("uses pointer drags to navigate and disconnects its observer", () => {
    const { container, unmount } = render(<TimelineCarousel events={events} />);
    const strip = container.querySelector(
      '[class*="touch-action"]',
    ) as HTMLElement;
    fireEvent.pointerDown(strip, { clientX: 200 });
    fireEvent.pointerMove(strip, { clientX: 120 });
    fireEvent.pointerUp(strip, { clientX: 120 });
    expect(screen.getByTestId("progress")).toHaveAttribute("data-value", "50");
    unmount();
    expect(resizeObservers[0]?.disconnect).toHaveBeenCalledOnce();
  });
});
