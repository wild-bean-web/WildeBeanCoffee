import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { shippingApi } from "@/lib/api";
import MenuPage from "@/app/menu/page";

const mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
    };
  },
  usePathname() {
    return "/menu";
  },
  useSearchParams() {
    return mockSearchParams;
  },
}));

jest.mock("@/hooks/useMenu", () => ({
  useMenu: () => ({
    menuItems: [
      {
        _id: "latte-1",
        name: "Latte",
        price: 5,
        section: "Coffee & Espresso",
        available: true,
        onlineOrderable: true,
        modifierGroups: [
          {
            name: "Size",
            type: "single",
            required: true,
            options: [
              { name: "Small", price: 0, available: true },
              { name: "Large", price: 1, available: true },
            ],
          },
        ],
      },
    ],
    loading: false,
    error: null,
    refetch: () => {},
  }),
}));

jest.mock("@/lib/api", () => ({
  shippingApi: { getOffer: jest.fn() },
}));

function installStorage() {
  window.localStorage.clear();
  sessionStorage.clear();
}

describe("Menu page", () => {
  beforeEach(() => {
    installStorage();
    shippingApi.getOffer.mockResolvedValue({ pickup: { enabled: false } });
  });

  it("keeps a drink out of the cart until a required modifier is chosen", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);

    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByRole("button", { name: "Add to Cart" })).toBeDisabled();
    expect(localStorage.getItem("cart")).toBeNull();
  });

  it("adds the modifier price to the cart", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);

    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByText("Large"));

    expect(screen.getByText("$6.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to Cart" }));

    const cart = JSON.parse(localStorage.getItem("cart"));
    expect(cart).toHaveLength(1);
    expect(cart[0].name).toBe("Latte");
    expect(cart[0].price).toBe(5);
    expect(cart[0].modifierTotal).toBe(1);
    expect(cart[0].modifiers[0].selectedOptions[0]).toMatchObject({
      name: "Large",
      price: 1,
      quantity: 1,
    });
  });

  it("sells the Yirgacheffe bag from a Roasted Beans category", async () => {
    shippingApi.getOffer.mockResolvedValue({
      pickup: {
        enabled: true,
        productId: "bag-1",
        name: "Ethiopian Yirgacheffe Whole Beans (12 oz)",
        price: 17.53,
        maxBags: 2,
      },
    });
    const user = userEvent.setup();
    render(<MenuPage />);

    await user.click(await screen.findByRole("button", { name: "Roasted Beans" }));
    expect(screen.queryByText("Latte")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to Cart" }));
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();

    const cart = JSON.parse(localStorage.getItem("cart"));
    expect(cart).toHaveLength(1);
    expect(cart[0]).toMatchObject({
      _id: "bag-1",
      itemType: "product",
      price: 17.53,
      quantity: 2,
    });
  });

  it("hides the Roasted Beans category when bags are not sold for pickup", async () => {
    render(<MenuPage />);
    expect(await screen.findByText("Latte")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Roasted Beans" })).not.toBeInTheDocument();
  });
});
