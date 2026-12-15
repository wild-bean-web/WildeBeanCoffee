import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useProducts } from "@/hooks/useProducts";
import { shippingApi } from "@/lib/api";
import ShopPage from "@/app/shop/page";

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
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => "/shop",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/hooks/useProducts", () => ({
  useProducts: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  shippingApi: {
    getOffer: jest.fn(),
  },
}));

const YIRGACHEFFE = {
  _id: "yirg-1",
  name: "Ethiopian Yirgacheffe",
  price: 12,
  comingSoon: true,
  inStock: false,
  inStoreOnly: false,
};

const SIDAMA = {
  _id: "sidama-1",
  name: "Sidama",
  price: 16,
  comingSoon: true,
  inStock: false,
  origin: "Ethiopia",
};

const HARRAR = {
  _id: "harrar-1",
  name: "Harrar",
  price: 15,
  comingSoon: true,
  inStock: false,
  origin: "Ethiopia",
};

describe("Shop page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useProducts.mockReturnValue({
      products: [YIRGACHEFFE, SIDAMA, HARRAR],
      loading: false,
      error: null,
      refetch: jest.fn(),
    });
    shippingApi.getOffer.mockResolvedValue({ enabled: true });
  });

  it("shows the featured bag and the beans that are not for sale yet", async () => {
    render(<ShopPage />);

    expect(await screen.findByRole("heading", { name: "Ethiopian Yirgacheffe" })).toBeInTheDocument();
    expect(screen.getAllByText("$17.53").length).toBeGreaterThan(0);
    expect(await screen.findByRole("link", { name: /get it shipped/i })).toHaveAttribute(
      "href",
      "/shop/ship",
    );

    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText("Search coffee beans..."), "Sidama");
    expect(screen.getByRole("heading", { name: "Sidama" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Harrar" })).not.toBeInTheDocument();
  });

  it("does not put a coming-soon bean in the cart", async () => {
    render(<ShopPage />);

    expect(await screen.findByRole("heading", { name: "Sidama" })).toBeInTheDocument();
    expect(screen.getAllByText("Coming Soon").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Add to Cart" })).not.toBeInTheDocument();
    expect(window.localStorage.getItem("cart")).toBeNull();
  });

  it("adds an in-stock bag and leaves coming-soon and in-store bags unchanged", async () => {
    const user = userEvent.setup();
    useProducts.mockReturnValue({
      products: [
        YIRGACHEFFE,
        SIDAMA,
        {
          _id: "guji-1",
          name: "Guji",
          price: 18,
          comingSoon: false,
          inStock: true,
          inStoreOnly: false,
        },
        {
          _id: "kochere-1",
          name: "Kochere",
          price: 19,
          comingSoon: false,
          inStock: true,
          inStoreOnly: true,
        },
      ],
      loading: false,
      error: null,
      refetch: jest.fn(),
    });
    render(<ShopPage />);

    expect(await screen.findByRole("heading", { name: "Ethiopian Yirgacheffe" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { name: "Ethiopian Yirgacheffe" })).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Sidama" })).toBeInTheDocument();
    expect(screen.getAllByText("Coming Soon").length).toBeGreaterThan(0);
    expect(screen.queryByRole("heading", { name: "Kochere" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add to Cart" }));

    const cart = JSON.parse(window.localStorage.getItem("cart"));
    expect(cart).toEqual([
      expect.objectContaining({
        _id: "guji-1",
        name: "Guji",
        price: 18,
        quantity: 1,
        itemType: "product",
      }),
    ]);
  });
});
