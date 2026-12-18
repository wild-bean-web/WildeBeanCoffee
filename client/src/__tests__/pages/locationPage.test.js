import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "@/hooks/useLocation";
import { locationApi } from "@/lib/api";
import LocationPage from "@/app/location/page";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        ({ children, initial, animate, exit, transition, ...props }, ref) =>
          React.createElement(tag, { ...props, ref }, children),
      );
    }
    return cache[tag];
  };
  return {
    AnimatePresence: ({ children }) => children,
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
  };
});

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt }) => <img alt={alt} />,
}));

jest.mock("next/dynamic", () => () => {
  const React = require("react");
  return function MapStub({ children }) {
    return <div>{children}</div>;
  };
});

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

jest.mock("@/hooks/useLocation", () => ({
  useLocation: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  locationApi: {
    calculateDistance: jest.fn(),
  },
}));

const STORE = {
  address1: "1532 Rockville Pike",
  city: "Rockville",
  state: "MD",
  postalCode: "20852",
  phone: "2272807062",
  email: "info@wildbeancoffeeshop.com",
  coordinates: { lat: 39.08, lng: -77.15 },
  hours: [
    { day: "Monday", opens: "07:00", closes: "18:00", closed: false },
    { day: "Sunday", closed: true },
  ],
};

describe("Location page", () => {
  beforeEach(() => {
    useLocation.mockReturnValue({ location: STORE, loading: false, error: null });
    locationApi.calculateDistance.mockReset();
    window.open = jest.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition: jest.fn() },
    });
  });

  it("shows the address, contact, and hours", () => {
    render(<LocationPage />);

    expect(screen.getByRole("heading", { name: "Wild Bean Coffee" })).toBeInTheDocument();
    expect(screen.getAllByText(/1532 Rockville Pike/).length).toBeGreaterThan(0);
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain(
      "CafeOrCoffeeShop",
    );
    expect(screen.getByRole("link", { name: "2272807062" })).toHaveAttribute("href", "tel:2272807062");
    expect(screen.getByRole("link", { name: "info@wildbeancoffeeshop.com" })).toHaveAttribute(
      "href",
      "mailto:info@wildbeancoffeeshop.com",
    );
    expect(screen.getByText("Monday")).toBeInTheDocument();
    expect(screen.getByText("7:00 AM - 6:00 PM")).toBeInTheDocument();
    expect(screen.getByText("Closed")).toBeInTheDocument();
  });

  it("shows a load error and a missing store", () => {
    useLocation.mockReturnValue({ location: null, loading: false, error: "Location is unavailable" });
    const { unmount } = render(<LocationPage />);
    expect(screen.getByText("Location is unavailable")).toBeInTheDocument();
    unmount();

    useLocation.mockReturnValue({ location: null, loading: false, error: null });
    render(<LocationPage />);
    expect(screen.getByText("No location available.")).toBeInTheDocument();
  });

  it("reports a denied location and a calculated distance", async () => {
    const user = userEvent.setup();
    navigator.geolocation.getCurrentPosition.mockImplementation((_ok, fail) => {
      fail({ code: 1, PERMISSION_DENIED: 1 });
    });

    const { unmount } = render(<LocationPage />);
    await user.click(screen.getByRole("button", { name: /Use my location/ }));
    expect(screen.getByText("Location permission denied.")).toBeInTheDocument();
    expect(locationApi.calculateDistance).not.toHaveBeenCalled();
    unmount();

    useLocation.mockReturnValue({ location: STORE, loading: false, error: null });
    navigator.geolocation.getCurrentPosition.mockImplementation((ok) => {
      ok({ coords: { latitude: 39.09, longitude: -77.14 } });
    });
    locationApi.calculateDistance.mockResolvedValue({ miles: 1.25, km: 2.01 });

    render(<LocationPage />);
    await user.click(screen.getByRole("button", { name: /Use my location/ }));
    expect(await screen.findByText("You are ~1.3 mi (2.0 km) away")).toBeInTheDocument();
    expect(locationApi.calculateDistance).toHaveBeenCalledWith({ lat: 39.09, lng: -77.14 });
  });

  it("opens directions for the store address", async () => {
    const user = userEvent.setup();
    render(<LocationPage />);

    await user.click(screen.getByRole("button", { name: "Navigate to store" }));

    expect(window.open).toHaveBeenCalledWith(
      "https://www.google.com/maps/dir/?api=1&destination=1532%20Rockville%20Pike%2C%20Rockville%2C%20MD%2020852",
      "_blank",
    );
  });
});
