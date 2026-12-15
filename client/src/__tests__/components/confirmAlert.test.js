import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import ConfirmAlert from "@/components/ConfirmAlert";
import { ConfirmAlertProvider, useConfirmAlert } from "@/context/ConfirmAlertContext";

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

function Ask({ options }) {
  const confirmAlert = useConfirmAlert();
  const [answer, setAnswer] = useState("");
  return (
    <>
      <button type="button" onClick={async () => setAnswer(String(await confirmAlert(options)))}>
        Ask
      </button>
      <p>Answer: {answer}</p>
    </>
  );
}

describe("Confirm alert", () => {
  it("stays closed until it is opened, then confirms or cancels", async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const { rerender } = render(
      <ConfirmAlert open={false} message="Remove this drink?" onConfirm={onConfirm} onCancel={onCancel} />,
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    rerender(
      <ConfirmAlert
        open
        title="Remove drink?"
        message="Customers will not see it online."
        confirmLabel="Remove"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("alertdialog", { name: "Remove drink?" })).toBeInTheDocument();
    expect(screen.getByText("Customers will not see it online.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Dismiss dialog backdrop" }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("resolves true on confirm and false on cancel", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmAlertProvider>
        <Ask options={{ title: "Mark ready?", message: "The customer can pick this up.", confirmLabel: "Mark ready" }} />
      </ConfirmAlertProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByRole("alertdialog", { name: "Mark ready?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark ready" }));
    expect(await screen.findByText("Answer: true")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ask" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("Answer: false")).toBeInTheDocument();
  });

  it("requires the provider", () => {
    function Bare() {
      useConfirmAlert();
      return null;
    }
    expect(() => render(<Bare />)).toThrow("useConfirmAlert must be used within a ConfirmAlertProvider");
  });
});
