import { render, screen, waitFor } from "@testing-library/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/lib/api";
import { formatStoreDateTime } from "@/lib/dateTime";
import { PICKUP_ARRIVAL_NOTE } from "@/lib/pickupCoffeeFreshnessNote";
import OrdersPage from "@/app/orders/page";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  authApi: {
    getUserOrders: jest.fn(),
  },
}));

jest.mock("next/navigation", () => {
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  };
  return {
    useRouter: () => router,
    usePathname: () => "/orders",
    useSearchParams: jest.fn(() => new URLSearchParams()),
  };
});

const USER = { _id: "user-1", email: "ada@example.com", firstName: "Ada" };
const CREATED_AT = "2026-06-15T15:00:00.000Z";
const PICKUP_AT = "2026-06-15T16:30:00.000Z";

function order(overrides) {
  return {
    _id: "abcdef1234567890",
    status: "ready",
    createdAt: CREATED_AT,
    totals: { total: 12.5 },
    items: [{ name: "Latte", quantity: 2, price: 5 }],
    ...overrides,
  };
}

describe("Orders page", () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
  });

  beforeEach(() => {
    useAuth.mockReturnValue({ user: USER, loading: false });
    useSearchParams.mockImplementation(() => new URLSearchParams());
    authApi.getUserOrders.mockReset();
    useRouter().push.mockClear();
  });

  it("sends a signed-out visitor to sign in", async () => {
    useAuth.mockReturnValue({ user: null, loading: false });

    render(<OrdersPage />);

    expect(await screen.findByText("Loading your orders...")).toBeInTheDocument();
    expect(useRouter().push).toHaveBeenCalledWith("/auth");
    expect(authApi.getUserOrders).not.toHaveBeenCalled();
  });

  it("shows an empty list when the customer has no orders", async () => {
    authApi.getUserOrders.mockResolvedValue([]);

    render(<OrdersPage />);

    expect(await screen.findByRole("heading", { name: "Your Orders" })).toBeInTheDocument();
    expect(screen.getByText("You haven't placed any orders yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Place Your First Order" })).toHaveAttribute("href", "/order");
    expect(screen.queryByText(PICKUP_ARRIVAL_NOTE)).not.toBeInTheDocument();
  });

  it("lists pickup orders with customer-facing status", async () => {
    authApi.getUserOrders.mockResolvedValue([
      order({ pickupTime: PICKUP_AT }),
      order({
        _id: "1111111122222222",
        status: "placed",
        totals: { total: 4 },
        items: [{ name: "Drip", quantity: 1, price: 4 }],
      }),
      order({
        _id: "3333333344444444",
        status: "preparing",
        totals: { total: 6 },
        items: [{ name: "Mocha", quantity: 1, price: 6 }],
      }),
      order({
        _id: "5555555566666666",
        status: "cancelled",
        totals: { total: 3 },
        items: [{ name: "Tea", quantity: 1, price: 3 }],
      }),
      order({
        _id: "7777777788888888",
        status: "completed",
        totals: { total: 8 },
        items: [{ name: "Cortado", quantity: 1, price: 8 }],
      }),
    ]);

    render(<OrdersPage />);

    expect(await screen.findByRole("heading", { name: "Order #34567890" })).toBeInTheDocument();
    expect(screen.getByText(PICKUP_ARRIVAL_NOTE)).toBeInTheDocument();
    expect(screen.getByText("Ready for pick up")).toBeInTheDocument();
    expect(screen.getAllByText("In Progress")).toHaveLength(2);
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Latte x2")).toBeInTheDocument();
    expect(screen.getByText("$10.00")).toBeInTheDocument();
    expect(screen.getByText("$12.50")).toBeInTheDocument();
    expect(screen.getAllByText(formatStoreDateTime(CREATED_AT, {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }))).toHaveLength(5);
    expect(screen.getByText(new RegExp(formatStoreDateTime(PICKUP_AT, {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })))).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order #22222222" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order #44444444" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order #66666666" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order #88888888" })).toBeInTheDocument();
    expect(authApi.getUserOrders).toHaveBeenCalledTimes(1);
  });

  it("shows the load error and does not pretend the list is empty", async () => {
    authApi.getUserOrders.mockRejectedValue(new Error("Could not load your orders"));

    render(<OrdersPage />);

    expect(await screen.findByText("Could not load your orders")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Your Orders" })).not.toBeInTheDocument();
    expect(screen.queryByText("You haven't placed any orders yet.")).not.toBeInTheDocument();
  });

  it("highlights the order named in the link", async () => {
    useSearchParams.mockImplementation(() => new URLSearchParams("orderId=abcdef1234567890"));
    authApi.getUserOrders.mockResolvedValue([order({ pickupTime: PICKUP_AT })]);

    render(<OrdersPage />);

    expect(await screen.findByRole("heading", { name: "Order #34567890" })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.getElementById("order-abcdef1234567890").className).toContain("ring-4");
    });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
