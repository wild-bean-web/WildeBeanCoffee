import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { notFound } from "next/navigation";
import DigitalMenuPage from "@/app/digitalmenu/[menu]/page";
import DigitalMenuClient from "@/app/digitalmenu/[menu]/DigitalMenuClient";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    const error = new Error("NEXT_NOT_FOUND");
    throw error;
  }),
}));

describe("Digital menu", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    notFound.mockClear();
  });

  it("shows the coffee menu image", async () => {
    const ui = await DigitalMenuPage({ params: Promise.resolve({ menu: "coffee" }) });
    render(ui);

    expect(screen.getByRole("img", { name: "Coffee menu" })).toHaveAttribute(
      "src",
      "/images/DigitalMenusSVG/Revised%20Coffee%20Menu.svg",
    );
  });

  it("does not render an unknown menu", async () => {
    await expect(DigitalMenuPage({ params: Promise.resolve({ menu: "pastries" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(notFound).toHaveBeenCalled();
  });

  it("dismisses the fullscreen hint and remembers that choice", async () => {
    const user = userEvent.setup();
    render(<DigitalMenuClient src="/images/menu.svg" label="Smoothies & bowls menu" />);

    expect(await screen.findByRole("button", { name: "Dismiss" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(screen.queryByText(/hide the browser UI/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fullscreen" })).toBeInTheDocument();
    expect(window.sessionStorage.getItem("wildbean_digitalmenu_fullscreen_hint_dismissed")).toBe("1");
  });
});
