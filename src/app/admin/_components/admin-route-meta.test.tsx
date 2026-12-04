import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const route = vi.hoisted(() => ({ pathname: "/admin/produtos/p-1" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

import {
  AdminRouteMetaProvider,
  useHeaderStepTabs,
  useRegisterStepTabs,
  useRouteLabel,
  useRouteLabels,
} from "./admin-route-meta";

const wrapper = ({ children }: React.PropsWithChildren) => (
  <AdminRouteMetaProvider>{children}</AdminRouteMetaProvider>
);

describe("admin route metadata", () => {
  it("registers dynamic labels and removes them when the value clears or hook unmounts", () => {
    const { result, rerender, unmount } = renderHook(
      ({ label }: { label: string | undefined }) => {
        useRouteLabel(label);
        return useRouteLabels();
      },
      {
        initialProps: { label: "Amplificador" as string | undefined },
        wrapper,
      },
    );
    expect(result.current[route.pathname]).toBe("Amplificador");
    rerender({ label: undefined });
    expect(result.current).toEqual({});
    rerender({ label: "Subwoofer" });
    expect(result.current[route.pathname]).toBe("Subwoofer");
    unmount();
  });

  it("publishes stateful step tabs and clears them when the editor unmounts", () => {
    const onSelect = vi.fn();
    const tabs = { steps: ["Geral", "Mídia"], activeIndex: 1, onSelect };
    const { result, rerender, unmount } = renderHook(
      ({ value }: { value: typeof tabs | null }) => {
        useRegisterStepTabs(value);
        return useHeaderStepTabs();
      },
      { initialProps: { value: tabs as typeof tabs | null }, wrapper },
    );
    expect(result.current).toEqual(tabs);
    act(() => result.current?.onSelect(0));
    expect(onSelect).toHaveBeenCalledWith(0);
    rerender({ value: null });
    expect(result.current).toBeNull();
    unmount();
  });

  it("supports consumers outside the shell provider", () => {
    const { result } = renderHook(() => ({
      labels: useRouteLabels(),
      tabs: useHeaderStepTabs(),
    }));
    expect(result.current).toEqual({ labels: {}, tabs: null });
  });
});
