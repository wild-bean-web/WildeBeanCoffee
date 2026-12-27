import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth } from "@/hooks/useAuth";
import { locationApi, menuAdminApi, ordersApi } from "@/lib/api";
import KitchenLayout from "@/app/kitchen/layout";
import KitchenPage from "@/app/kitchen/page";
import AvailabilityPage from "@/app/kitchen/availability/page";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        (
          { children, initial, animate, exit, transition, whileInView, viewport, ...props },
          ref,
        ) => React.createElement(tag, { ...props, ref }, children),
      );
    }
    return cache[tag];
  };
  return {
    AnimatePresence: ({ children }) => children,
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
    useScroll: () => ({ scrollYProgress: 0 }),
    useTransform: () => 0,
  };
});

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt }) => <img src={src} alt={alt} />,
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: (...args) => global.__kitchenReplace(...args),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => "/kitchen",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/context/ConfirmAlertContext", () => ({
  useConfirmAlert: () => async () => true,
}));

jest.mock("@/lib/api", () => ({
  ordersApi: {
    getKitchenOrders: jest.fn(),
    getKitchenCheckoutAlerts: jest.fn(),
    updateStatus: jest.fn(),
  },
  locationApi: {
    getLocation: jest.fn(),
  },
  menuAdminApi: {
    search: jest.fn(),
    listUnavailable: jest.fn(),
    setItemAvailable: jest.fn(),
    getDependents: jest.fn(),
  },
}));

const LATTE = {
  _id: "latte-1",
  name: "Latte",
  section: "Coffee & Espresso",
  available: true,
};

const ORDER = {
  _id: "order-ready-1",
  status: "placed",
  fulfillment: "pickup",
  createdAt: "2026-12-14T18:00:00.000Z",
  customer: { name: "Ada Smith", phone: "2405550148" },
  items: [{ name: "Latte", quantity: 1, modifiers: [] }],
  totals: { total: 6 },
};

describe("Kitchen", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("kitchen-audio-enabled", "false");
    global.__kitchenReplace = jest.fn();
    global.EventSource = class FakeEventSource {
      constructor() {
        this.readyState = 0;
      }
      addEventListener() {}
      close() {}
      set onopen(_) {}
      set onerror(_) {}
    };
    global.EventSource.CLOSED = 2;

    ordersApi.getKitchenOrders.mockResolvedValue([ORDER]);
    ordersApi.getKitchenCheckoutAlerts.mockResolvedValue([]);
    ordersApi.updateStatus.mockResolvedValue({});
    locationApi.getLocation.mockResolvedValue({ onlineOrderingPaused: false });
    menuAdminApi.search.mockResolvedValue({ ingredients: [], menuItems: [LATTE] });
    menuAdminApi.listUnavailable.mockResolvedValue([]);
    menuAdminApi.setItemAvailable.mockImplementation(async (id, available) => ({
      ...LATTE,
      _id: id,
      available,
    }));
    useAuth.mockReturnValue({
      user: { email: "ada@example.com" },
      loading: false,
    });
  });

  it("does not show a holiday theme switch", async () => {
    render(<KitchenPage />);
    expect(await screen.findByRole("button", { name: "Mark Ready for Pickup" })).toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "Holiday theme" })).not.toBeInTheDocument();
    expect(screen.queryByText("Holiday theme")).not.toBeInTheDocument();
  });

  it("marks a pickup order ready", async () => {
    const user = userEvent.setup();
    render(<KitchenPage />);

    await user.click(await screen.findByRole("button", { name: "Mark Ready for Pickup" }));

    await waitFor(() =>
      expect(ordersApi.updateStatus).toHaveBeenCalledWith("order-ready-1", "ready"),
    );
  });

  it("takes a drink off the menu and puts it back", async () => {
    const user = userEvent.setup();
    render(<AvailabilityPage />);

    await user.type(
      screen.getByPlaceholderText("Start typing a menu item or ingredient..."),
      "Latte",
    );
    await user.click(await screen.findByRole("button", { name: /Latte/ }));

    const stock = await screen.findByRole("switch", { name: "Toggle stock for Latte" });
    expect(stock).toHaveAttribute("aria-checked", "true");
    await user.click(stock);

    await waitFor(() =>
      expect(menuAdminApi.setItemAvailable).toHaveBeenCalledWith("latte-1", false),
    );
    expect(screen.getByRole("switch", { name: "Toggle stock for Latte" })).toHaveAttribute(
      "aria-checked",
      "false",
    );

    await user.click(screen.getByRole("switch", { name: "Toggle stock for Latte" }));
    await waitFor(() =>
      expect(menuAdminApi.setItemAvailable).toHaveBeenCalledWith("latte-1", true),
    );
    expect(screen.getByRole("switch", { name: "Toggle stock for Latte" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("sends a signed-in customer who is not kitchen staff away", async () => {
    render(
      <KitchenLayout>
        <p>Kitchen board</p>
      </KitchenLayout>,
    );

    await waitFor(() => expect(global.__kitchenReplace).toHaveBeenCalledWith("/"));
    expect(screen.queryByText("Kitchen board")).not.toBeInTheDocument();
  });
});
