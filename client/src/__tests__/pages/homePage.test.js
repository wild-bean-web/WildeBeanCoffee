import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BEAN_STAMPS_ENABLED } from "@/lib/loyaltyConstants";
import HomePage from "@/app/page";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        (
          { children, initial, animate, exit, transition, whileInView, viewport, whileHover, whileTap, ...props },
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

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

describe("Home page", () => {
  it("offers the menu, online ordering, and the shop", async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: "Wild Bean Coffee" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View Menu" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "View Menu" }).every((link) => link.getAttribute("href") === "/menu")).toBe(true);
    expect(screen.getAllByRole("link", { name: "Order Online" }).every((link) => link.getAttribute("href") === "/order")).toBe(true);
    expect(
      screen.getByRole("link", { name: /Now serving fresh roasted whole beans/ }),
    ).toHaveAttribute("href", "/shop");
    expect(screen.queryByText("We're opening soon!")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next slide" }));

    expect(screen.getByRole("heading", { name: "Premium Coffee Beans" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse Shop" })).toHaveAttribute("href", "/shop");
    expect(screen.getByRole("link", { name: "Visit Us" })).toHaveAttribute("href", "/location");

    if (BEAN_STAMPS_ENABLED) {
      expect(
        screen.getByRole("heading", { name: "Bean Stamps — your online rewards perk" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Join free & start earning" })).toHaveAttribute(
        "href",
        "/auth?signup=1",
      );
    }
  });
});
