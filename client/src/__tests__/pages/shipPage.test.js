import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { paymentsApi, productsApi, shippingApi } from "@/lib/api";
import ShipPage from "@/app/shop/ship/page";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => "/shop/ship",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/lib/api", () => ({
  paymentsApi: { createCheckout: jest.fn() },
  productsApi: { getAll: jest.fn() },
  shippingApi: {
    getOffer: jest.fn(),
    autocomplete: jest.fn(),
    place: jest.fn(),
  },
}));

async function continueButtons() {
  const buttons = await screen.findAllByRole("button", { name: "Continue to payment" });
  await waitFor(() => expect(buttons[0]).toBeEnabled());
  return buttons;
}

describe("Shipping page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    sessionStorage.clear();
    shippingApi.getOffer.mockResolvedValue({ enabled: true, placesConfigured: false });
    productsApi.getAll.mockResolvedValue([
      { _id: "yirg-1", name: "Ethiopian Yirgacheffe", price: 12 },
    ]);
    paymentsApi.createCheckout.mockResolvedValue({
      checkoutId: "ship-checkout",
      checkoutUrl: "https://payments.example.test/ship",
    });
  });

  it("shows the UPS Ground cost for one bag", async () => {
    render(<ShipPage />);

    expect(await screen.findByRole("heading", { name: "Get it Shipped" })).toBeInTheDocument();
    expect(await screen.findAllByText("$6.95")).not.toHaveLength(0);
    expect(screen.getAllByText("$24.48").length).toBeGreaterThan(0);
    expect(paymentsApi.createCheckout).not.toHaveBeenCalled();
  });

  it("asks for the address before starting payment", async () => {
    const user = userEvent.setup();
    render(<ShipPage />);

    const [submit] = await continueButtons();
    await user.click(submit);

    expect(screen.getByText("First name is required")).toBeInTheDocument();
    expect(screen.getByText("Street address is required")).toBeInTheDocument();
    expect(paymentsApi.createCheckout).not.toHaveBeenCalled();
  });

  it("sends a complete address to the mocked payment handoff", async () => {
    const user = userEvent.setup();
    render(<ShipPage />);
    await continueButtons();

    await user.type(screen.getByLabelText("First name"), "Ada");
    await user.type(screen.getByLabelText("Last name"), "Smith");
    await user.type(screen.getByLabelText("Phone"), "2405550148");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Street address"), "123 Main St");
    await user.type(screen.getByLabelText("City"), "Rockville");
    await user.type(screen.getByLabelText("ZIP"), "20850");
    await user.click(screen.getAllByRole("button", { name: "Continue to payment" })[0]);

    await waitFor(() => expect(paymentsApi.createCheckout).toHaveBeenCalledTimes(1));
    const payload = paymentsApi.createCheckout.mock.calls[0][0];
    expect(payload.customer).toMatchObject({
      firstName: "Ada",
      lastName: "Smith",
      email: "ada@example.com",
    });
    expect(payload.items).toEqual([
      expect.objectContaining({ name: "Ethiopian Yirgacheffe 12 oz", price: 17.53, quantity: 1 }),
      expect.objectContaining({ name: "UPS Ground shipping", price: 6.95, quantity: 1 }),
    ]);
    expect(payload.orderDraft.shipping).toMatchObject({
      line1: "123 Main St",
      city: "Rockville",
      state: "MD",
      postalCode: "20850",
      country: "US",
    });
    expect(payload.amount).toBe(2448);
    await expect(paymentsApi.createCheckout.mock.results[0].value).resolves.toMatchObject({
      checkoutUrl: "https://payments.example.test/ship",
    });
  });
});
