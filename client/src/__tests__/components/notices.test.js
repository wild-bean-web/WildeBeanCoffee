import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  const saved = {};

  beforeEach(() => {
    Object.keys(saved).forEach((key) => delete saved[key]);
    if (jest.isMockFunction(localStorage.getItem)) {
      localStorage.getItem.mockImplementation((key) => saved[key] ?? null);
      localStorage.setItem.mockImplementation((key, value) => {
        saved[key] = String(value);
      });
    } else {
      window.localStorage.removeItem("cookieNoticeAccepted");
    }
  });

  it("asks for acceptance and remembers it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<CookieNotice />);

    expect(await screen.findByRole("button", { name: "Accept cookies and continue" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");

    await user.click(screen.getByRole("button", { name: "Accept cookies and continue" }));
    expect(screen.queryByText(/We use cookies/)).not.toBeInTheDocument();
    const accepted = jest.isMockFunction(localStorage.getItem)
      ? localStorage.getItem("cookieNoticeAccepted")
      : window.localStorage.getItem("cookieNoticeAccepted");
    expect(accepted).toBe("true");
    unmount();

    render(<CookieNotice />);
    expect(screen.queryByRole("button", { name: "Accept cookies and continue" })).not.toBeInTheDocument();
  });
});
