import { render, screen, waitFor } from "@testing-library/react";
import { HolidayThemeProvider, useHolidayTheme } from "@/context/HolidayThemeContext";
import HolidayGreeting, { HOLIDAY_GREETING } from "@/components/holiday/HolidayGreeting";
import LogoSantaHat from "@/components/holiday/LogoSantaHat";

const mockPathname = jest.fn(() => "/");

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

jest.mock("next/font/google", () => ({
  Playfair_Display: () => ({ className: "holiday-display" }),
}));

function ThemeProbe() {
  const { enabled } = useHolidayTheme();
  return <p>{enabled ? "holiday on" : "holiday off"}</p>;
}

describe("Holiday theme", () => {
  beforeEach(() => {
    mockPathname.mockReturnValue("/");
    delete document.documentElement.dataset.theme;
    global.fetch = jest.fn();
  });

  it("sets the holiday attribute on a customer page and themes the kitchen dashboard but not the TV menus or sign-in", async () => {
    global.fetch.mockResolvedValue({
      json: async () => ({ holidayTheme: { enabled: true } }),
    });
    const { rerender, unmount } = render(
      <HolidayThemeProvider>
        <ThemeProbe />
      </HolidayThemeProvider>,
    );

    expect(await screen.findByText("holiday on")).toBeInTheDocument();
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("holiday");
    });

    mockPathname.mockReturnValue("/kitchen");
    rerender(
      <HolidayThemeProvider>
        <ThemeProbe />
      </HolidayThemeProvider>,
    );
    expect(document.documentElement.dataset.theme).toBe("holiday");

    mockPathname.mockReturnValue("/auth");
    rerender(
      <HolidayThemeProvider>
        <ThemeProbe />
      </HolidayThemeProvider>,
    );
    expect(await screen.findByText("holiday off")).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBeUndefined();

    mockPathname.mockReturnValue("/digitalmenu/coffee");
    rerender(
      <HolidayThemeProvider>
        <ThemeProbe />
      </HolidayThemeProvider>,
    );
    expect(document.documentElement.dataset.theme).toBeUndefined();
    unmount();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("renders the greeting and keeps decorations out when the theme is off", async () => {
    render(<HolidayGreeting />);
    expect(screen.getByText(HOLIDAY_GREETING)).toBeInTheDocument();

    global.fetch.mockResolvedValue({
      json: async () => ({ holidayTheme: { enabled: false } }),
    });
    render(
      <HolidayThemeProvider>
        <ThemeProbe />
      </HolidayThemeProvider>,
    );
    expect(await screen.findByText("holiday off")).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(screen.queryByText("Pause snow")).not.toBeInTheDocument();
  });

  it("marks the santa hat as decorative", () => {
    const { container } = render(<LogoSantaHat />);
    expect(container.querySelector("[aria-hidden='true']")).toBeTruthy();
  });
});
