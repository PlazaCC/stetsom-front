import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GetApiPartnerLocations200Item } from "@/api/stetsom/model";
import { OrvalApiError } from "@/api/stetsom/orval-client";

const { geocodeSearch } = vi.hoisted(() => ({ geocodeSearch: vi.fn() }));

vi.mock("@/api/stetsom", () => ({ getApiGeocodeSearch: geocodeSearch }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));
vi.mock("next/dynamic", () => ({
  default: () =>
    function MapMock(props: {
      locations: GetApiPartnerLocations200Item[];
      selectedId: string | null;
      onSelectLocation: (id: string) => void;
      onSearchLocationChange: (location: { lat: number; lng: number }) => void;
    }) {
      return (
        <div data-testid="map" data-count={props.locations.length}>
          <button onClick={() => props.onSelectLocation("center-1")}>
            map select
          </button>
          <button
            onClick={() => props.onSearchLocationChange({ lat: -8, lng: -34 })}
          >
            map search
          </button>
          <span>{props.selectedId}</span>
        </div>
      );
    },
}));
vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({
        index,
        key: `row-${index}`,
        start: index * 100,
      })),
    getTotalSize: () => count * 100,
    measureElement: vi.fn(),
    scrollToOffset: vi.fn(),
  }),
}));
vi.mock("@/components/ui/public-empty-state", () => ({
  PublicEmptyState: ({ title }: { title: string }) => <div>{title}</div>,
}));

import { ServiceCentersExplorer } from "./service-centers-explorer";

const location = (
  overrides: Partial<GetApiPartnerLocations200Item> = {},
): GetApiPartnerLocations200Item => ({
  id: "center-1",
  name: "Assistência Recife",
  type: "SERVICE_CENTER",
  address: "Rua A",
  city: "Recife",
  state: "PE",
  zip: "50000-000",
  country_code: "BR",
  lat: -8.05,
  lng: -34.9,
  location_precision: "CONFIRMED",
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ServiceCentersExplorer", () => {
  it("shows the empty network state without mounting the map", () => {
    render(<ServiceCentersExplorer serviceCenters={[]} />);

    expect(screen.getByText("emptyNetworkTitle")).toBeInTheDocument();
    expect(screen.queryByTestId("map")).not.toBeInTheDocument();
  });

  it("keeps only mappable locations, selects a center, and exposes show all", () => {
    render(
      <ServiceCentersExplorer
        serviceCenters={[
          location(),
          location({ id: "invalid", lat: 100, lng: 10 }),
        ]}
      />,
    );

    expect(screen.getByTestId("map")).toHaveAttribute("data-count", "1");
    expect(screen.getByText("Assistência Recife")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "map select" }));
    expect(screen.getByText("center-1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "showAll" }));
    expect(
      screen.queryByRole("button", { name: "showAll" }),
    ).not.toBeInTheDocument();
  });

  it("reports overlong searches and clears the query without losing the network", () => {
    render(<ServiceCentersExplorer serviceCenters={[location()]} />);
    const input = screen.getByRole("textbox");

    fireEvent.change(input, { target: { value: "a".repeat(121) } });
    expect(screen.getByRole("status")).toHaveTextContent(
      "locationSearchTooLong",
    );
    expect(input).toHaveAttribute("aria-invalid", "true");

    fireEvent.click(screen.getByRole("button", { name: "clearSearch" }));
    expect(input).toHaveValue("");
    expect(screen.queryByText("locationSearchTooLong")).not.toBeInTheDocument();
  });

  it("debounces geocoding and applies a selected suggestion to the map", async () => {
    vi.useFakeTimers();
    geocodeSearch.mockResolvedValue({
      results: [
        {
          id: "recife",
          displayName: "Recife, PE",
          city: "Recife",
          state: "PE",
          country_code: "BR",
          lat: -8.05,
          lng: -34.9,
          kind: "CITY",
          match_precision: "EXACT",
        },
      ],
    });
    render(<ServiceCentersExplorer serviceCenters={[location()]} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Re" } });

    await act(async () => {
      vi.advanceTimersByTime(300);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole("option")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option"));

    expect(screen.getByRole("textbox")).toHaveValue("Recife, PE");
    expect(geocodeSearch).toHaveBeenCalledWith(
      { q: "Re" },
      expect.any(AbortSignal),
    );
  });

  it("shows a distinct geolocation error and retries with the current position", () => {
    const getCurrentPosition = vi
      .fn()
      .mockImplementationOnce(
        (_success: PositionCallback, error: PositionErrorCallback) =>
          error({ code: 1, message: "denied" } as GeolocationPositionError),
      )
      .mockImplementationOnce((success: PositionCallback) =>
        success({
          coords: { latitude: -8.05, longitude: -34.9 },
        } as GeolocationPosition),
      );
    vi.stubGlobal("navigator", {
      ...window.navigator,
      geolocation: { getCurrentPosition },
    });
    render(<ServiceCentersExplorer serviceCenters={[location()]} />);

    fireEvent.click(screen.getByRole("button", { name: "useMyLocation" }));
    expect(screen.getByRole("status")).toHaveTextContent("locationDenied");

    fireEvent.click(screen.getByRole("button", { name: "locationRetry" }));
    expect(screen.getByRole("textbox")).toHaveValue("currentLocation");
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(getCurrentPosition).toHaveBeenLastCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ maximumAge: 300000 }),
    );
  });

  it("distinguishes unsupported geolocation from an invalid device position", () => {
    vi.stubGlobal("navigator", { ...window.navigator });
    render(<ServiceCentersExplorer serviceCenters={[location()]} />);

    fireEvent.click(screen.getByRole("button", { name: "useMyLocation" }));
    expect(screen.getByRole("status")).toHaveTextContent("locationUnsupported");

    vi.stubGlobal("navigator", {
      ...window.navigator,
      geolocation: {
        getCurrentPosition: (success: PositionCallback) =>
          success({
            coords: { latitude: 100, longitude: 10 },
          } as GeolocationPosition),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "locationRetry" }));
    expect(screen.getByRole("status")).toHaveTextContent("locationUnavailable");
  });

  it("reports geocoding rate limits and clears the message on a new query", async () => {
    vi.useFakeTimers();
    geocodeSearch.mockRejectedValueOnce(
      new OrvalApiError(429, "TOO_MANY_REQUESTS", "rate limited"),
    );
    render(<ServiceCentersExplorer serviceCenters={[location()]} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Recife" },
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "locationSearchLimited",
    );

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Rio" } });
    expect(screen.queryByText("locationSearchLimited")).not.toBeInTheDocument();
  });
});
