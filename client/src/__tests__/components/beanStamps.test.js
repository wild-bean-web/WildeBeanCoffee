import { render, screen } from "@testing-library/react";
import { useAuth } from "@/hooks/useAuth";
import BeanStampsPromo from "@/components/BeanStampsPromo";
import BeanStampSlotPlaceholder from "@/components/BeanStampSlotPlaceholder";

let stampsEnabled = true;

jest.mock("@/lib/loyaltyConstants", () => {
  const actual = jest.requireActual("@/lib/loyaltyConstants");
  return {
    ...actual,
    get BEAN_STAMPS_ENABLED() {
      return stampsEnabled;
    },
  };
});

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt, onError }) => <img alt={alt} onError={onError} />,
}));

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        ({ children, initial, animate, exit, transition, whileInView, viewport, ...props }, ref) =>
          React.createElement(tag, { ...props, ref }, children),
      );
    }
    return cache[tag];
  };
  return {
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
  };
});

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(() => ({ user: null, loading: false })),
}));

describe("Bean stamp slot", () => {
  it("shows the unearned bean mark", () => {
    render(<BeanStampSlotPlaceholder />);
    expect(document.querySelector("svg title")).toHaveTextContent("Unearned stamp");
  });
});

describe("Bean Stamps promo", () => {
  beforeEach(() => {
    stampsEnabled = true;
    useAuth.mockReturnValue({ user: null, loading: false });
  });

  it("invites a guest to join from the menu and checkout", () => {
    const { unmount } = render(<BeanStampsPromo />);

    expect(screen.getByRole("region", { name: "Bean Stamps rewards" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join free" })).toHaveAttribute("href", "/auth?signup=1");
    expect(screen.getByRole("link", { name: "Learn more" })).toHaveAttribute("href", "/rewards");
    unmount();

    render(<BeanStampsPromo variant="checkout" />);
    expect(screen.getByRole("region", { name: "Bean Stamps rewards program" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up free" })).toHaveAttribute("href", "/auth?signup=1");
    expect(screen.getByRole("link", { name: "Already have an account? Sign in" })).toHaveAttribute(
      "href",
      "/auth",
    );
  });

  it("sends a signed-in customer to their rewards card and hides the checkout pitch", () => {
    useAuth.mockReturnValue({ user: { firstName: "Ada" }, loading: false });
    const { unmount } = render(<BeanStampsPromo />);

    expect(screen.getByText(/You're earning stamps/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open rewards card" })).toHaveAttribute("href", "/rewards");
    unmount();

    const { container } = render(<BeanStampsPromo variant="checkout" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when the program is off", () => {
    stampsEnabled = false;
    const { container } = render(<BeanStampsPromo />);
    expect(container).toBeEmptyDOMElement();
  });
});
