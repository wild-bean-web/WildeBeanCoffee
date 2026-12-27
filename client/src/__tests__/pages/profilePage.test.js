import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/lib/api";
import ProfilePage from "@/app/account/profile/page";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  authApi: {
    updateProfile: jest.fn(),
  },
}));

jest.mock("next/navigation", () => ({
  useRouter() {
    return {
      push: (...args) => global.__profileRouterPush(...args),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
    };
  },
  usePathname() {
    return "/account/profile";
  },
  useSearchParams() {
    return new URLSearchParams(global.__profileSearch || "");
  },
}));

const SAVED_USER = {
  firstName: "Ada",
  lastName: "A",
  phone: "2405550148",
  email: "ada@example.com",
};

describe("Profile page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.__profileRouterPush = jest.fn();
    global.__profileSearch = "returnTo=/order";
    useAuth.mockReturnValue({ user: SAVED_USER, loading: false });
    authApi.updateProfile.mockReset();
  });

  it("keeps save off until the name and phone would pass checkout", async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);

    const save = await screen.findByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    expect(screen.getByDisplayValue("ada@example.com")).toHaveAttribute("readonly");

    const lastName = screen.getByDisplayValue("A");
    await user.clear(lastName);
    await user.type(lastName, "B");

    expect(
      screen.getByText("Enter a last name of at least 2 letters to continue."),
    ).toBeInTheDocument();
    expect(save).toBeDisabled();
    expect(authApi.updateProfile).not.toHaveBeenCalled();
  });

  it("saves the name and phone and returns to the order", async () => {
    const user = userEvent.setup();
    const updated = {
      ...SAVED_USER,
      lastName: "Smith",
    };
    authApi.updateProfile.mockResolvedValue(updated);
    render(<ProfilePage />);

    const lastName = await screen.findByDisplayValue("A");
    await user.clear(lastName);
    await user.type(lastName, "Smith");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(authApi.updateProfile).toHaveBeenCalledTimes(1));
    expect(authApi.updateProfile).toHaveBeenCalledWith({
      firstName: "Ada",
      lastName: "Smith",
      phone: "2405550148",
    });
    expect(JSON.parse(window.localStorage.getItem("user"))).toMatchObject(updated);
    expect(global.__profileRouterPush).toHaveBeenCalledWith("/order");
  });

  it("shows a save failure from the API", async () => {
    const user = userEvent.setup();
    authApi.updateProfile.mockRejectedValue(new Error("Could not save your profile."));
    render(<ProfilePage />);

    const lastName = await screen.findByDisplayValue("A");
    await user.clear(lastName);
    await user.type(lastName, "Smith");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Could not save your profile.")).toBeInTheDocument();
    expect(global.__profileRouterPush).not.toHaveBeenCalled();
  });
});
