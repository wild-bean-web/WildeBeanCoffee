import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { specialsApi } from "@/lib/api";
import SpecialsPage from "@/app/specials/page";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        ({ children, initial, animate, exit, transition, layout, ...props }, ref) =>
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

jest.mock("@/lib/api", () => ({
  specialsApi: {
    getAll: jest.fn(),
  },
}));

const HONEY_LATTE = {
  _id: "special-1",
  name: "Honey Latte",
  category: "Coffee",
  weekLabel: "Dec 14",
  base: ["Espresso"],
  build: [{ item: "Honey", oz16: "1 pump", oz20: "2 pumps" }],
  toppings: ["Foam"],
  method: ["Steam the milk"],
};

describe("Specials page", () => {
  beforeEach(() => {
    specialsApi.getAll.mockReset();
  });

  it("shows a recipe with its size build", async () => {
    specialsApi.getAll.mockResolvedValue({ data: [HONEY_LATTE] });

    render(<SpecialsPage />);

    expect(await screen.findByRole("heading", { name: "Honey Latte" })).toBeInTheDocument();
    expect(screen.getByText("Week of Dec 14")).toBeInTheDocument();
    expect(screen.getByText("Espresso")).toBeInTheDocument();
    expect(screen.getByText("Honey")).toBeInTheDocument();
    expect(screen.getByText("1 pump")).toBeInTheDocument();
    expect(screen.getByText("2 pumps")).toBeInTheDocument();
    expect(screen.getByText("Foam")).toBeInTheDocument();
    expect(screen.getByText("Steam the milk")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Coffee/ })).toBeInTheDocument();
    expect(specialsApi.getAll).toHaveBeenCalledWith({});
  });

  it("filters by category and search", async () => {
    const user = userEvent.setup();
    specialsApi.getAll.mockResolvedValue({ data: [HONEY_LATTE] });

    render(<SpecialsPage />);
    await screen.findByRole("heading", { name: "Honey Latte" });

    await user.click(screen.getByRole("tab", { name: "Chai" }));
    await waitFor(() => {
      expect(specialsApi.getAll).toHaveBeenLastCalledWith({ category: "Chai" });
    });

    await user.type(screen.getByRole("searchbox", { name: "Search specials" }), "honey");
    await waitFor(() => {
      expect(specialsApi.getAll).toHaveBeenLastCalledWith({
        category: "Chai",
        search: "honey",
      });
    });
  });

  it("shows an empty result and a load error", async () => {
    specialsApi.getAll.mockResolvedValue({ data: [] });
    const { unmount } = render(<SpecialsPage />);
    expect(await screen.findByText("No specials found")).toBeInTheDocument();
    unmount();

    specialsApi.getAll.mockRejectedValue(new Error("Failed to load specials"));
    render(<SpecialsPage />);
    expect(await screen.findByText("Failed to load specials")).toBeInTheDocument();
    expect(screen.queryByText("No specials found")).not.toBeInTheDocument();
  });
});
