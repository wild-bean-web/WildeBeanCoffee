import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CustomizationModal from "@/components/CustomizationModal";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt }) => <img alt={alt} />,
}));

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(({ children, ...props }, ref) => {
        const {
          initial,
          animate,
          exit,
          transition,
          whileHover,
          whileTap,
          ...rest
        } = props;
        return React.createElement(tag, { ...rest, ref }, children);
      });
    }
    return cache[tag];
  };
  return {
    AnimatePresence: ({ children }) => children,
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
  };
});

describe("Customization modal", () => {
  it("traps focus, closes on Escape, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    const trigger = document.createElement("button");
    trigger.textContent = "Customize Latte";
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = render(
      <CustomizationModal
        isOpen
        onClose={onClose}
        onAddToCart={jest.fn()}
        menuItem={{ _id: "latte", name: "Latte", price: 5, modifierGroups: [] }}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Latte" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    const close = screen.getByRole("button", { name: "Close" });
    expect(close).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("button", { name: "Add to Cart" })).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
    unmount();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
