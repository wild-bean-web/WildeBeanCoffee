import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Toast from "@/components/Toast";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        ({ children, initial, animate, exit, transition, onClick, ...props }, ref) =>
          React.createElement(tag, { ...props, onClick, ref }, children),
      );
    }
    return cache[tag];
  };
  return {
    AnimatePresence: ({ children }) => children,
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
  };
});

describe("Toast", () => {
  it("shows a success message and closes from the button", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <Toast
        message="Added to your cart"
        autoClose={false}
        onClose={onClose}
        actionButton={<button type="button">View cart</button>}
      />,
    );

    expect(screen.getByText("Added to your cart")).toBeInTheDocument();
    expect(screen.getByText("✓")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View cart" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Added to your cart")).not.toBeInTheDocument();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows an error and stays until it is closed", () => {
    const onClose = jest.fn();
    render(<Toast message="Payment failed" type="error" autoClose={false} onClose={onClose} />);

    expect(screen.getByText("Payment failed")).toBeInTheDocument();
    expect(screen.getByText("✕")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes itself after the duration", async () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    render(<Toast message="Order saved" duration={1000} onClose={onClose} />);

    expect(screen.getByText("Order saved")).toBeInTheDocument();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByText("Order saved")).not.toBeInTheDocument();
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
