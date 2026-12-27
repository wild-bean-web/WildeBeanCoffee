import { render, screen } from "@testing-library/react";
import { PICKUP_ARRIVAL_NOTE } from "@/lib/pickupCoffeeFreshnessNote";
import PickupArrivalNotice from "@/components/PickupArrivalNotice";
import CookieNotice from "@/components/CookieNotice";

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

describe("Pickup arrival notice", () => {
  it("tells the customer to check in with the team", () => {
    render(<PickupArrivalNotice className="mb-4" />);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent(PICKUP_ARRIVAL_NOTE);
    expect(note).toHaveClass("mb-4");
  });
});

describe("Cookie notice", () => {
  it("does not show a consent banner", () => {
    render(<CookieNotice />);
    expect(screen.queryByRole("button", { name: "Accept cookies and continue" })).not.toBeInTheDocument();
    expect(screen.queryByText(/We use cookies/)).not.toBeInTheDocument();
  });
});
