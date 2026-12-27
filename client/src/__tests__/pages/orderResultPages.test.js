import { render, screen } from "@testing-library/react";
import { useSearchParams } from "next/navigation";
import { ordersApi } from "@/lib/api";
import { PICKUP_ARRIVAL_NOTE, PICKUP_COFFEE_FRESHNESS_NOTE } from "@/lib/pickupCoffeeFreshnessNote";
import OrderSuccessPage from "@/app/order/success/page";
import OrderFailurePage from "@/app/order/failure/page";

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
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => "/order/success",
  useSearchParams: jest.fn(() => new URLSearchParams()),
}));

jest.mock("@/lib/api", () => ({
  ordersApi: {
    recoverHostedCheckout: jest.fn(),
  },
}));

function savePendingOrder(order) {
  window.sessionStorage.setItem("pendingOrder", JSON.stringify(order));
}

describe("Order success page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    useSearchParams.mockImplementation(() => new URLSearchParams("checkoutId=chk-1"));
    ordersApi.recoverHostedCheckout.mockReset();
  });

  it("confirms a pickup order and clears the saved cart", async () => {
    window.localStorage.setItem("cart", JSON.stringify([{ name: "Latte", quantity: 1 }]));
    savePendingOrder({
      checkoutId: "chk-1",
      pickupUiHints: { showCoffeeFreshnessNote: true },
    });
    ordersApi.recoverHostedCheckout.mockResolvedValue({
      _id: "abcdef1234567890",
      fulfillment: "pickup",
    });

    render(<OrderSuccessPage />);

    expect(
      await screen.findByRole("heading", { name: "Order Placed Successfully!" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Thank you for your order. We'll have it ready for pickup soon."),
    ).toBeInTheDocument();
    expect(screen.getByText(PICKUP_ARRIVAL_NOTE)).toBeInTheDocument();
    expect(screen.getByText(PICKUP_COFFEE_FRESHNESS_NOTE)).toBeInTheDocument();
    expect(screen.getByText("Order ID: 34567890")).toBeInTheDocument();
    expect(ordersApi.recoverHostedCheckout).toHaveBeenCalledTimes(1);
    expect(ordersApi.recoverHostedCheckout).toHaveBeenCalledWith("chk-1");
    expect(window.localStorage.getItem("cart")).toBeNull();
    expect(window.sessionStorage.getItem("pendingOrder")).toBeNull();
  });

  it("shows the shipping address for a shipped bag", async () => {
    savePendingOrder({ checkoutId: "chk-1" });
    ordersApi.recoverHostedCheckout.mockResolvedValue({
      _id: "shiporder12345678",
      fulfillment: "ship",
      shippingAddress: {
        line1: "123 Main St",
        city: "Rockville",
        state: "MD",
        postalCode: "20850",
      },
    });

    render(<OrderSuccessPage />);

    expect(
      await screen.findByRole("heading", { name: "Order Placed Successfully!" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Thank you. We'll pack your Yirgacheffe and ship it UPS Ground."),
    ).toBeInTheDocument();
    expect(screen.getByText(/123 Main St/)).toBeInTheDocument();
    expect(screen.getByText(/Rockville, MD 20850/)).toBeInTheDocument();
    expect(screen.queryByText(PICKUP_ARRIVAL_NOTE)).not.toBeInTheDocument();
  });

  it("uses the saved checkout when the return URL still has the placeholder", async () => {
    useSearchParams.mockImplementation(
      () => new URLSearchParams("checkoutId=%7BCHECKOUT_SESSION_ID%7D"),
    );
    savePendingOrder({ checkoutId: "stored-1" });
    ordersApi.recoverHostedCheckout.mockResolvedValue({
      _id: "storedorder123456",
      fulfillment: "pickup",
    });

    render(<OrderSuccessPage />);

    expect(
      await screen.findByRole("heading", { name: "Order Placed Successfully!" }),
    ).toBeInTheDocument();
    expect(ordersApi.recoverHostedCheckout).toHaveBeenCalledWith("stored-1");
  });

  it("asks the customer to contact the shop when this browser has no order", async () => {
    useSearchParams.mockImplementation(() => new URLSearchParams());

    render(<OrderSuccessPage />);

    expect(
      await screen.findByText(/No order information was found in this browser/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Email the shop" })).toHaveAttribute(
      "href",
      "mailto:info@wildbeancoffeeshop.com?subject=Online order help",
    );
    expect(ordersApi.recoverHostedCheckout).not.toHaveBeenCalled();
  });

  it("keeps the saved order when payment recovery fails", async () => {
    window.localStorage.setItem("cart", JSON.stringify([{ name: "Latte" }]));
    savePendingOrder({ checkoutId: "chk-1" });
    ordersApi.recoverHostedCheckout.mockRejectedValue(new Error("Payment is still settling"));

    render(<OrderSuccessPage />);

    expect(await screen.findByText("Payment is still settling", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "We Need to Help You Finish This" })).toBeInTheDocument();
    expect(window.sessionStorage.getItem("pendingOrder")).toContain("chk-1");
    expect(window.localStorage.getItem("cart")).toContain("Latte");
  });
});

describe("Order failure page", () => {
  beforeEach(() => {
    useSearchParams.mockImplementation(() => new URLSearchParams("error=Card+declined"));
  });

  it("shows the payment error and a way back to checkout", () => {
    render(<OrderFailurePage />);

    expect(screen.getByRole("heading", { name: "Payment Failed" })).toBeInTheDocument();
    expect(screen.getByText("Card declined")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Try Again" })).toHaveAttribute("href", "/order");
    expect(screen.getByRole("link", { name: "Continue Shopping" })).toHaveAttribute("href", "/shop");
  });

  it("uses a generic message when the return URL has no error", () => {
    useSearchParams.mockImplementation(() => new URLSearchParams());

    render(<OrderFailurePage />);

    expect(screen.getByText("Payment processing failed")).toBeInTheDocument();
  });
});
