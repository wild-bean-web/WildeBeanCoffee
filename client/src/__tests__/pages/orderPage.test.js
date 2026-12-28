import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth } from "@/hooks/useAuth";
import { locationApi, loyaltyApi, menuApi, paymentsApi, shippingApi } from "@/lib/api";
import OrderPage from "@/app/order/page";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  menuApi: {
    getAll: jest.fn(),
    getById: jest.fn(),
  },
  locationApi: {
    getLocation: jest.fn(),
  },
  paymentsApi: {
    createCheckout: jest.fn(),
  },
  ordersApi: {
    create: jest.fn(),
  },
  loyaltyApi: {
    getMe: jest.fn(),
  },
  shippingApi: {
    getOffer: jest.fn(),
  },
}));

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const CART = [
  {
    _id: "latte-1",
    name: "Latte",
    price: 5,
    quantity: 1,
    itemType: "menu",
    section: "Coffee & Espresso",
    modifierTotal: 1,
  },
];

function installStorage(cart = CART) {
  window.localStorage.clear();
  window.localStorage.setItem("cart", JSON.stringify(cart));
  sessionStorage.clear();
}

async function chooseFirstPickupTime(user) {
  await user.click(screen.getByRole("button", { name: "Select Time" }));
  const slots = screen
    .getAllByRole("button")
    .filter((button) => /^\d{1,2}:\d{2} (AM|PM)$/.test(button.textContent.trim()));
  await user.click(slots[slots.length - 1]);
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Continue to Payment" }),
    ).toBeEnabled(),
  );
}

async function fillGuestContact(user) {
  await user.type(screen.getByPlaceholderText("John"), "Ada");
  await user.type(screen.getByPlaceholderText("Doe"), "Smith");
  await user.type(screen.getByPlaceholderText("(555) 123-4567"), "2405550148");
  await user.type(screen.getByPlaceholderText("john@example.com"), "ada@example.com");
}

describe("Order page", () => {
  beforeEach(() => {
    installStorage();
    Element.prototype.scrollIntoView = jest.fn();

    useAuth.mockReturnValue({ user: null, loading: false });
    menuApi.getAll.mockResolvedValue([]);
    locationApi.getLocation.mockResolvedValue({
      onlineOrderingPaused: false,
      hours: DAYS.map((day) => ({
        day,
        opens: "06:00",
        closes: "23:00",
        closed: false,
      })),
    });
    loyaltyApi.getMe.mockResolvedValue({ rewardReady: false });
    paymentsApi.createCheckout.mockResolvedValue({
      checkoutId: "checkout-test",
      checkoutUrl: "https://payments.example.test/checkout",
    });
  });

  it("keeps payment closed until a pickup time is chosen", async () => {
    render(<OrderPage />);

    const continueButton = await screen.findByRole("button", {
      name: "Continue to Payment",
    });

    expect(continueButton).toBeDisabled();
    expect(
      screen.getByText("Please select a pickup date and time to continue"),
    ).toBeInTheDocument();
    expect(paymentsApi.createCheckout).not.toHaveBeenCalled();
  });

  it("does not start payment when contact details are missing or too short", async () => {
    const user = userEvent.setup();
    render(<OrderPage />);

    await screen.findByRole("button", { name: "Continue to Payment" });
    await chooseFirstPickupTime(user);
    await user.click(screen.getByRole("button", { name: "Continue to Payment" }));

    expect(screen.getByPlaceholderText("John")).toBeRequired();
    expect(paymentsApi.createCheckout).not.toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText("John"), "Ada");
    await user.type(screen.getByPlaceholderText("Doe"), "A");
    await user.type(screen.getByPlaceholderText("(555) 123-4567"), "2405550148");
    await user.type(
      screen.getByPlaceholderText("john@example.com"),
      "ada@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Continue to Payment" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a last name of at least 2 letters to continue.",
    );
    expect(paymentsApi.createCheckout).not.toHaveBeenCalled();
  });

  it("sends a signed-in customer with an invalid last name to their profile", async () => {
    useAuth.mockReturnValue({
      user: {
        firstName: "Ada",
        lastName: "A",
        phone: "2405550148",
        email: "ada@example.com",
      },
      loading: false,
    });
    const user = userEvent.setup();
    render(<OrderPage />);

    await screen.findByRole("button", { name: "Continue to Payment" });
    await chooseFirstPickupTime(user);
    await user.click(screen.getByRole("button", { name: "Continue to Payment" }));

    expect(
      screen.getByText("Unable to continue. Your last name is invalid."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Update profile" }),
    ).toBeInTheDocument();
    expect(paymentsApi.createCheckout).not.toHaveBeenCalled();
  });

  it("starts a mocked payment handoff for a complete guest order", async () => {
    const user = userEvent.setup();
    render(<OrderPage />);

    await screen.findByRole("button", { name: "Continue to Payment" });
    await fillGuestContact(user);
    await chooseFirstPickupTime(user);
    await user.click(screen.getByRole("button", { name: "Continue to Payment" }));

    await waitFor(() => expect(paymentsApi.createCheckout).toHaveBeenCalledTimes(1));
    const payload = paymentsApi.createCheckout.mock.calls[0][0];
    expect(payload.customer).toMatchObject({
      firstName: "Ada",
      lastName: "Smith",
      email: "ada@example.com",
    });
    expect(payload.orderDraft.items[0]).toMatchObject({
      name: "Latte",
      price: 6,
    });
    expect(payload.orderDraft.pickupTime).toEqual(expect.any(String));
    await expect(paymentsApi.createCheckout.mock.results[0].value).resolves.toEqual({
      checkoutId: "checkout-test",
      checkoutUrl: "https://payments.example.test/checkout",
    });
  });

  describe("bags of beans", () => {
    const OFFER = {
      enabled: true,
      productId: "bag-1",
      name: "Ethiopian Yirgacheffe Whole Beans (12 oz)",
      price: 17.53,
      maxBags: 6,
    };
    const BAG = {
      _id: "bag-1",
      cartKey: "bag-1",
      itemType: "product",
      name: OFFER.name,
      price: 17.53,
      quantity: 1,
    };

    async function checkout(cart) {
      installStorage(cart);
      const user = userEvent.setup();
      render(<OrderPage />);
      await screen.findByRole("button", { name: "Continue to Payment" });
      await fillGuestContact(user);
      await chooseFirstPickupTime(user);
      await user.click(screen.getByRole("button", { name: "Continue to Payment" }));
      await waitFor(() => expect(paymentsApi.createCheckout).toHaveBeenCalledTimes(1));
      return paymentsApi.createCheckout.mock.calls[0][0];
    }

    beforeEach(() => {
      paymentsApi.createCheckout.mockClear();
      shippingApi.getOffer.mockResolvedValue({ pickup: OFFER });
    });

    it("charges exactly the store price for one bag", async () => {
      const payload = await checkout([BAG]);
      expect(payload.amount).toBe(1753);
      expect(payload.orderDraft.items[0]).toMatchObject({
        itemType: "product",
        itemId: "bag-1",
        price: 17.53,
      });
      expect(payload.orderDraft.pickupTime).toEqual(expect.any(String));
    });

    it("taxes the drink but not the bag", async () => {
      const payload = await checkout([...CART, BAG]);
      // $6.00 latte + $0.36 tax + $17.53 bag
      expect(payload.amount).toBe(2389);
    });

    it("corrects an old bag price and removes bags when pickup is off", async () => {
      installStorage([...CART, { ...BAG, price: 12 }]);
      const { unmount } = render(<OrderPage />);
      expect((await screen.findAllByText("$17.53")).length).toBeGreaterThan(0);
      unmount();

      shippingApi.getOffer.mockResolvedValue({ pickup: { enabled: false } });
      installStorage([...CART, BAG]);
      render(<OrderPage />);
      expect(await screen.findByText("Latte")).toBeInTheDocument();
      expect(screen.queryByText(OFFER.name)).not.toBeInTheDocument();
    });
  });
});
