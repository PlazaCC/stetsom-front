import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const runtime = vi.hoisted(() => {
  const handlers = new Map<string, (...args: never[]) => unknown>();
  const source = {
    setData: vi.fn(),
    getClusterExpansionZoom: vi.fn(async () => 9),
  };
  const map = {
    on: vi.fn(
      (
        event: string,
        layerOrHandler: unknown,
        handler?: (...args: never[]) => unknown,
      ) => {
        handlers.set(
          handler ? `${event}:${String(layerOrHandler)}` : event,
          (handler ?? layerOrHandler) as (...args: never[]) => unknown,
        );
        return map;
      },
    ),
    addControl: vi.fn(),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    getCanvas: vi.fn(() => ({ style: { cursor: "" } })),
    queryRenderedFeatures: vi.fn(() => [] as never[]),
    getSource: vi.fn(() => source),
    fitBounds: vi.fn(),
    setFilter: vi.fn(),
    flyTo: vi.fn(),
    easeTo: vi.fn(),
    getZoom: vi.fn(() => 5),
    remove: vi.fn(),
  };
  const popup = {
    setLngLat: vi.fn(),
    setDOMContent: vi.fn(),
    addTo: vi.fn(),
    remove: vi.fn(),
  };
  const marker = {
    setLngLat: vi.fn(),
    addTo: vi.fn(),
    on: vi.fn(),
    remove: vi.fn(),
    getLngLat: vi.fn(() => ({ lat: -23.6, lng: -46.7 })),
  };
  return { handlers, source, map, popup, marker, throwOnInit: false };
});

vi.mock("maplibre-gl", () => ({
  default: {
    Map: class {
      constructor() {
        if (runtime.throwOnInit) {
          const error = new Error("GPU context unavailable");
          error.name = "GPUInitializationError";
          throw error;
        }
        return runtime.map;
      }
    },
    NavigationControl: class {},
    Popup: class {
      constructor() {
        return runtime.popup;
      }
    },
    Marker: class {
      constructor() {
        return runtime.marker;
      }
    },
  },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

import { ServiceCenterMap } from "./service-center-map";

const location = {
  id: "center-1",
  name: "Centro São Paulo",
  city: "São Paulo",
  state: "SP",
  address: "Rua Central, 10",
  phone: "11999999999",
  lat: -23.55,
  lng: -46.63,
  location_precision: "CONFIRMED",
} as never;

describe("ServiceCenterMap", () => {
  beforeEach(() => {
    runtime.handlers.clear();
    runtime.throwOnInit = false;
    vi.clearAllMocks();
    runtime.map.on.mockImplementation((event, layerOrHandler, handler) => {
      runtime.handlers.set(
        handler ? `${event}:${String(layerOrHandler)}` : event,
        (handler ?? layerOrHandler) as (...args: never[]) => unknown,
      );
      return runtime.map;
    });
    runtime.map.getSource.mockReturnValue(runtime.source as never);
    runtime.marker.setLngLat.mockReturnValue(runtime.marker as never);
    runtime.marker.addTo.mockReturnValue(runtime.marker as never);
    runtime.popup.setLngLat.mockReturnValue(runtime.popup as never);
    runtime.popup.setDOMContent.mockReturnValue(runtime.popup as never);
    runtime.popup.addTo.mockReturnValue(runtime.popup as never);
  });

  afterEach(() => vi.useRealTimers());

  it("loads valid locations, fits bounds, selects a point, and syncs active search markers", () => {
    const onSelect = vi.fn();
    const onSearchLocationChange = vi.fn();
    const view = render(
      <ServiceCenterMap
        locations={[location]}
        searchLocation={{ lat: -23.6, lng: -46.7 }}
        selectedId="center-1"
        onSelectLocation={onSelect}
        onSearchLocationChange={onSearchLocationChange}
        fitAllTrigger={1}
      />,
    );
    act(() => runtime.handlers.get("load")?.());

    expect(runtime.map.addSource).toHaveBeenCalledWith(
      "service-centers",
      expect.objectContaining({ cluster: true }),
    );
    expect(runtime.map.addLayer).toHaveBeenCalledTimes(5);
    expect(runtime.map.fitBounds).toHaveBeenCalled();
    expect(runtime.map.setFilter).toHaveBeenCalledWith(
      "service-center-selected",
      ["==", ["get", "id"], "center-1"],
    );
    expect(runtime.map.flyTo).toHaveBeenCalled();
    expect(runtime.marker.setLngLat).toHaveBeenCalledWith([-46.7, -23.6]);

    runtime.marker.on.mock.calls[0]?.[1]?.();
    expect(onSearchLocationChange).toHaveBeenCalledWith({
      lat: -23.6,
      lng: -46.7,
    });

    runtime.map.queryRenderedFeatures.mockReturnValueOnce([
      {
        properties: { id: "center-1" },
        geometry: { type: "Point", coordinates: [-46.63, -23.55] },
      },
    ] as never);
    act(() =>
      runtime.handlers.get("click:service-center-points-hit")?.({
        point: { x: 2, y: 3 },
      } as never),
    );
    expect(onSelect).toHaveBeenCalledWith("center-1");
    expect(runtime.popup.setDOMContent).toHaveBeenCalledWith(
      expect.any(HTMLElement),
    );

    view.rerender(
      <ServiceCenterMap
        locations={[]}
        searchLocation={null}
        selectedId={null}
        onSelectLocation={onSelect}
        fitAllTrigger={2}
      />,
    );
    expect(runtime.source.setData).toHaveBeenCalledWith({
      type: "FeatureCollection",
      features: [],
    });
    view.unmount();
    expect(runtime.map.remove).toHaveBeenCalledOnce();
    expect(runtime.popup.remove).toHaveBeenCalled();
  });

  it("shows an unavailable map when the browser cannot initialize GPU rendering", () => {
    vi.useFakeTimers();
    runtime.throwOnInit = true;
    const view = render(
      <ServiceCenterMap
        locations={[]}
        searchLocation={null}
        selectedId={null}
        onSelectLocation={vi.fn()}
        fitAllTrigger={0}
      />,
    );
    act(() => vi.runAllTimers());
    expect(view.getByText("mapUnavailable")).toBeInTheDocument();
  });
});
