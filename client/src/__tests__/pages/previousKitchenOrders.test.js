import { render, screen, waitFor } from "@testing-library/react";
import { useAuth } from "@/hooks/useAuth";
import { ordersApi } from "@/lib/api";
import { toLocalDateString } from "@/lib/kitchenDateRange";
import KitchenLayout from "@/app/kitchen/layout";
import PreviousKitchenOrders from "@/app/kitchen/previous/page";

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

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: (...args) => global.__kitchenReplace(...args),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => "/kitchen/previous",
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  ordersApi: {
    getPreviousKitchenOrders: jest.fn(),
    updateStatus: jest.fn(),
  },
}));

const ORDER = {
  _id: "abcdef1234567890",
  status: "completed",
  updatedAt: "2026-12-15T18:00:00.000Z",
  customer: { name: "Ada Smith", phone: "2405550148", email: "ada@example.com" },
  items: [{ name: "Latte", quantity: 1, modifiers: [] }],
  totals: { total: 6 },
};

describe("Previous kitchen orders", () => {
  beforeEach(() => {
    global.__kitchenReplace = jest.fn();
    ordersApi.getPreviousKitchenOrders.mockReset();
    useAuth.mockReturnValue({
      user: { email: "info@wildbeancoffeeshop.com" },
      loading: false,
    });
  });

  it("shows a picked-up order", async () => {
    ordersApi.getPreviousKitchenOrders.mockResolvedValue([ORDER]);

    render(<PreviousKitchenOrders />);

    expect(await screen.findByRole("heading", { name: "Order #34567890" })).toBeInTheDocument();
    expect(screen.getByText("Ada Smith")).toBeInTheDocument();
    expect(screen.getByText(/Latte/)).toBeInTheDocument();
    expect(screen.getByText("PICKED UP")).toBeInTheDocument();
    expect(screen.getByText("$6.00")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Orders (1)" })).toBeInTheDocument();
    const today = toLocalDateString(new Date());
    expect(ordersApi.getPreviousKitchenOrders).toHaveBeenCalledWith(today, today, false);
  });

  it("says when the selected day has no orders", async () => {
    ordersApi.getPreviousKitchenOrders.mockResolvedValue([]);

    render(<PreviousKitchenOrders />);

    expect(await screen.findByText("No orders found for the selected date range")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Orders (0)" })).toBeInTheDocument();
  });

  it("shows the load error instead of an empty day", async () => {
    ordersApi.getPreviousKitchenOrders.mockRejectedValue(new Error("Could not load previous orders"));

    render(<PreviousKitchenOrders />);

    expect(await screen.findByText("Could not load previous orders")).toBeInTheDocument();
    expect(screen.queryByText("No orders found for the selected date range")).not.toBeInTheDocument();
  });

  it("sends a signed-in customer who is not kitchen staff away", async () => {
    useAuth.mockReturnValue({ user: { email: "ada@example.com" }, loading: false });

    render(
      <KitchenLayout>
        <PreviousKitchenOrders />
      </KitchenLayout>,
    );

    await waitFor(() => expect(global.__kitchenReplace).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("heading", { name: "Previous Kitchen Orders" })).not.toBeInTheDocument();
    expect(ordersApi.getPreviousKitchenOrders).not.toHaveBeenCalled();
  });
});
