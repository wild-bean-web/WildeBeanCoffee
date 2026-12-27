import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { loyaltyApi } from "@/lib/api";
import { BEAN_STAMPS_ENABLED } from "@/lib/loyaltyConstants";
import RewardsPage from "@/app/rewards/page";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt }) => <img alt={alt} />,
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  loyaltyApi: {
    getMe: jest.fn(),
  },
}));

jest.mock("next/navigation", () => {
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  };
  return {
    useRouter: () => router,
  };
});

const USER = { _id: "user-1", firstName: "Ada", email: "ada@example.com" };

describe("Rewards page", () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ user: USER, loading: false });
    loyaltyApi.getMe.mockReset();
    useRouter().push.mockClear();
  });

  it("waits while sign-in is loading", () => {
    useAuth.mockReturnValue({ user: null, loading: true });

    render(<RewardsPage />);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(loyaltyApi.getMe).not.toHaveBeenCalled();
  });

  it("invites a guest to join or explains that stamps are off", () => {
    useAuth.mockReturnValue({ user: null, loading: false });

    render(<RewardsPage />);

    if (BEAN_STAMPS_ENABLED) {
      expect(screen.getByRole("heading", { name: "Bean Stamps are live" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Join free — start earning" })).toHaveAttribute(
        "href",
        "/auth?signup=1",
      );
      expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/auth");
    } else {
      expect(screen.getByText("Bean Stamps are not available here right now.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Back home" })).toHaveAttribute("href", "/");
    }
    expect(loyaltyApi.getMe).not.toHaveBeenCalled();
  });

  it("shows an empty card, earned stamps, and a ready reward", async () => {
    loyaltyApi.getMe.mockResolvedValue({ stamps: 0, rewardReady: false });
    const { unmount } = render(<RewardsPage />);
    expect(await screen.findByText("Start your collection")).toBeInTheDocument();
    expect(screen.getByText("0 / 20 stamps")).toBeInTheDocument();
    unmount();

    loyaltyApi.getMe.mockResolvedValue({ stamps: 3, rewardReady: false });
    const second = render(<RewardsPage />);
    expect(await screen.findByText("3 / 20 stamps")).toBeInTheDocument();
    expect(screen.getByAltText("Stamp 1 earned")).toBeInTheDocument();
    expect(screen.getByAltText("Stamp 3 earned")).toBeInTheDocument();
    expect(screen.queryByAltText("Stamp 4 earned")).not.toBeInTheDocument();
    second.unmount();

    loyaltyApi.getMe.mockResolvedValue({ stamps: 20, rewardReady: true });
    render(<RewardsPage />);
    expect(await screen.findByText("You have a reward ready!")).toBeInTheDocument();
    expect(screen.getByText("Full card — redeem at checkout!")).toBeInTheDocument();
    expect(screen.getAllByAltText(/Stamp \d+ earned/)).toHaveLength(20);
  });

  it("shows a load error and still offers online ordering", async () => {
    const user = userEvent.setup();
    loyaltyApi.getMe.mockRejectedValue(new Error("Could not load rewards"));

    render(<RewardsPage />);

    expect(await screen.findByText("Could not load rewards")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Order online" }));
    expect(useRouter().push).toHaveBeenCalledWith("/order");
  });
});
