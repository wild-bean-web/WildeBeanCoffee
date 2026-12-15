import { render, screen } from "@testing-library/react";
import RetailBeansShowcase from "@/components/RetailBeansShowcase";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        (
          { children, initial, animate, exit, transition, whileInView, viewport, style, ...props },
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
  default: ({ alt }) => <img alt={alt} />,
}));

describe("Retail beans showcase", () => {
  it("sends shoppers to shipping when bags can be shipped", () => {
    render(<RetailBeansShowcase variant="shop" shippingEnabled />);

    expect(screen.getByRole("heading", { name: "Ethiopian Yirgacheffe" })).toBeInTheDocument();
    expect(screen.getByText("Ships in the US")).toBeInTheDocument();
    expect(screen.getByText("$17.53")).toBeInTheDocument();
    expect(screen.getByText("Jasmine")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Get it Shipped/ })).toHaveAttribute("href", "/shop/ship");
  });

  it("points to the cafe when shipping is off", () => {
    render(<RetailBeansShowcase variant="shop" shippingEnabled={false} />);

    expect(screen.getByText("In store only")).toBeInTheDocument();
    expect(screen.getByText(/Not sold online/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Visit us in store/ })).toHaveAttribute("href", "/location");
  });

  it("offers directions and the shop from the home layout", () => {
    render(<RetailBeansShowcase />);

    expect(screen.getByRole("heading", { name: /Ethiopian Yirgacheffe/ })).toBeInTheDocument();
    expect(screen.getByText("Whole beans for your kitchen")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Get directions/ })).toHaveAttribute("href", "/location");
    expect(screen.getByRole("link", { name: "View in shop" })).toHaveAttribute("href", "/shop");
  });
});
