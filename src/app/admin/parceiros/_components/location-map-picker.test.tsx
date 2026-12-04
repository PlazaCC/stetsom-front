import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const listeners: Record<
    string,
    (event?: { lngLat: { lat: number; lng: number } }) => void
  > = {};
  const markerListeners: Record<string, () => void> = {};
  const map = {
    addControl: vi.fn(),
    on: vi.fn(
      (
        name: string,
        callback: (event?: { lngLat: { lat: number; lng: number } }) => void,
      ) => {
        listeners[name] = callback;
      },
    ),
    remove: vi.fn(),
    easeTo: vi.fn(),
    getZoom: vi.fn(() => 8),
  };
  const marker = {
    setLngLat: vi.fn().mockReturnThis(),
    addTo: vi.fn().mockReturnThis(),
    on: vi.fn((name: string, callback: () => void) => {
      markerListeners[name] = callback;
    }),
    remove: vi.fn(),
    getLngLat: vi.fn(() => ({ lat: -22.9, lng: -43.2 })),
  };
  return {
    listeners,
    markerListeners,
    map,
    marker,
    mapCtor: vi.fn(function MapConstructor() {
      return map;
    }),
    markerCtor: vi.fn(function MarkerConstructor() {
      return marker;
    }),
    controlCtor: vi.fn(function ControlConstructor() {
      return {};
    }),
  };
});

vi.mock("maplibre-gl", () => ({
  default: {
    Map: mocks.mapCtor,
    Marker: mocks.markerCtor,
    NavigationControl: mocks.controlCtor,
  },
}));

import { LocationMapPicker } from "./location-map-picker";

beforeEach(() => {
  for (const mock of [
    mocks.map.addControl,
    mocks.map.on,
    mocks.map.remove,
    mocks.map.easeTo,
    mocks.map.getZoom,
    mocks.marker.setLngLat,
    mocks.marker.addTo,
    mocks.marker.on,
    mocks.marker.remove,
    mocks.marker.getLngLat,
    mocks.mapCtor,
    mocks.markerCtor,
    mocks.controlCtor,
  ])
    mock.mockClear();
  for (const listeners of [mocks.listeners, mocks.markerListeners])
    for (const key of Object.keys(listeners)) delete listeners[key];
});

describe("LocationMapPicker", () => {
  it("starts centered on São Paulo without coordinates and forwards map clicks", () => {
    const onLocationRequest = vi.fn();
    render(
      <LocationMapPicker
        lat={null}
        lng={null}
        onLocationRequest={onLocationRequest}
      />,
    );
    expect(
      screen.getByText(/Clique no mapa para posicionar/),
    ).toBeInTheDocument();
    expect(mocks.mapCtor).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [-46.6333, -23.5505],
        zoom: 4,
        cooperativeGestures: true,
      }),
    );
    expect(mocks.map.addControl).toHaveBeenCalled();
    mocks.listeners.click?.({ lngLat: { lat: -22.9, lng: -43.2 } });
    expect(onLocationRequest).toHaveBeenCalledWith(-22.9, -43.2);
  });

  it("places a draggable marker, follows updated coordinates, and cleans up", () => {
    const onLocationRequest = vi.fn();
    const view = render(
      <LocationMapPicker
        lat={-23.5}
        lng={-46.6}
        onLocationRequest={onLocationRequest}
      />,
    );
    expect(
      screen.queryByText(/Clique no mapa para posicionar/),
    ).not.toBeInTheDocument();
    expect(mocks.mapCtor).toHaveBeenCalledWith(
      expect.objectContaining({ center: [-46.6, -23.5], zoom: 14 }),
    );
    expect(mocks.markerCtor).toHaveBeenCalledWith(
      expect.objectContaining({ draggable: true }),
    );
    expect(mocks.map.easeTo).toHaveBeenCalledWith(
      expect.objectContaining({ center: [-46.6, -23.5], zoom: 14 }),
    );
    mocks.markerListeners.dragend?.();
    expect(onLocationRequest).toHaveBeenCalledWith(-22.9, -43.2);

    view.rerender(
      <LocationMapPicker
        lat={-22.9}
        lng={-43.2}
        onLocationRequest={onLocationRequest}
      />,
    );
    expect(mocks.marker.remove).toHaveBeenCalled();
    expect(mocks.marker.setLngLat).toHaveBeenLastCalledWith([-43.2, -22.9]);
    view.unmount();
    expect(mocks.map.remove).toHaveBeenCalledOnce();
  });

  it("does not create a marker for invalid or incomplete coordinates", () => {
    const view = render(
      <LocationMapPicker lat={120} lng={-46} onLocationRequest={vi.fn()} />,
    );
    expect(mocks.markerCtor).not.toHaveBeenCalled();
    view.rerender(
      <LocationMapPicker lat={-23} lng={null} onLocationRequest={vi.fn()} />,
    );
    expect(mocks.markerCtor).not.toHaveBeenCalled();
  });
});
