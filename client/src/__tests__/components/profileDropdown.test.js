import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import ProfileDropdown from "@/components/ProfileDropdown";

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

jest.mock("next/navigation", () => {
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  };
  return { useRouter: () => router };
});

const USER = { firstName: "Ada", lastName: "Smith", email: "ada@example.com" };

describe("Profile dropdown", () => {
  beforeEach(() => {
    useRouter().push.mockClear();
  });

  it("renders nothing when nobody is signed in", () => {
    const { container } = render(<ProfileDropdown user={null} onSignOut={jest.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens orders, profile settings, and signs out", async () => {
    const user = userEvent.setup();
    const onSignOut = jest.fn().mockResolvedValue(undefined);
    const onSignOutSuccess = jest.fn();
    const onCloseMobileMenu = jest.fn();
    render(
      <ProfileDropdown
        user={USER}
        onSignOut={onSignOut}
        onSignOutSuccess={onSignOutSuccess}
        onCloseMobileMenu={onCloseMobileMenu}
      />,
    );

    expect(screen.getByRole("button", { name: "User menu" })).toHaveTextContent("A");
    await user.click(screen.getByRole("button", { name: "User menu" }));
    expect(screen.getByText("Ada Smith")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Orders" }));
    await waitFor(() => expect(useRouter().push).toHaveBeenCalledWith("/orders"));
    expect(onCloseMobileMenu).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "User menu" }));
    await user.click(screen.getByRole("button", { name: "Profile Settings" }));
    await waitFor(() => expect(useRouter().push).toHaveBeenCalledWith("/account/profile"));

    await user.click(screen.getByRole("button", { name: "User menu" }));
    await user.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(onSignOut).toHaveBeenCalledTimes(1));
    expect(onSignOutSuccess).toHaveBeenCalledWith();
  });

  it("reports a failed sign-out and closes when clicking outside", async () => {
    const user = userEvent.setup();
    const onSignOut = jest.fn().mockRejectedValue(new Error("network"));
    const onSignOutSuccess = jest.fn();
    render(<ProfileDropdown user={USER} onSignOut={onSignOut} onSignOutSuccess={onSignOutSuccess} />);

    await user.click(screen.getByRole("button", { name: "User menu" }));
    await user.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() =>
      expect(onSignOutSuccess).toHaveBeenCalledWith("Failed to sign out. Please try again."),
    );

    await user.click(screen.getByRole("button", { name: "User menu" }));
    expect(screen.getByText("Ada Smith")).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByText("Ada Smith")).not.toBeInTheDocument();
  });
});
