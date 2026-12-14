import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthPage from "@/app/auth/page";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import SignInForm from "@/components/auth/SignInForm";
import SignUpForm from "@/components/auth/SignUpForm";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    refetch: jest.fn(),
  }),
}));

const mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
    };
  },
  usePathname() {
    return "/auth";
  },
  useSearchParams() {
    return mockSearchParams;
  },
}));

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function installFetch(handler) {
  global.fetch = jest.fn(async (url, options) => {
    if (String(url).includes("/animations/")) return jsonResponse({});
    return handler(String(url), options);
  });
}

function callsTo(part) {
  return global.fetch.mock.calls.filter(([url]) => String(url).includes(part));
}

async function reachSignUpForm(user) {
  installFetch((url) => {
    if (url.includes("/api/email-verification/")) return jsonResponse({});
    return jsonResponse({});
  });
  await user.type(
    screen.getByLabelText("Email Address *"),
    "ada@example.com",
  );
  await user.click(screen.getByRole("button", { name: "Send Verification Code" }));
  await screen.findByLabelText("Verification Code *");
  await user.type(screen.getByLabelText("Verification Code *"), "123456");
  await user.click(screen.getByRole("button", { name: "Verify Code" }));
  await screen.findByRole("button", { name: "Sign Up" });
}

async function reachPasswordReset(user) {
  installFetch((url) => {
    if (url.includes("/api/auth/forgot-password")) return jsonResponse({});
    if (url.includes("/api/auth/verify-reset-code")) return jsonResponse({});
    return jsonResponse({});
  });
  await user.type(
    screen.getByLabelText("Email Address *"),
    "ada@example.com",
  );
  await user.click(screen.getByRole("button", { name: "Send Reset Code" }));
  await screen.findByLabelText("Verification Code *");
  await user.type(screen.getByLabelText("Verification Code *"), "123456");
  await user.click(screen.getByRole("button", { name: "Verify Code" }));
  await screen.findByLabelText("New Password *");
}

describe("Sign in form", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows an email error and does not call the API", async () => {
    const user = userEvent.setup();
    installFetch(() => jsonResponse({}));
    render(<SignInForm onSuccess={jest.fn()} onError={jest.fn()} />);

    await user.type(screen.getByLabelText("Email *"), "ada@example");
    await user.type(screen.getByLabelText("Password *"), "password1");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(screen.getByText("Invalid email format")).toBeInTheDocument();
    expect(callsTo("/api/auth/signin")).toHaveLength(0);
  });

  it("stores the session after a valid sign in", async () => {
    const user = userEvent.setup();
    const onSuccess = jest.fn();
    installFetch((url) => {
      if (!url.includes("/api/auth/signin")) return jsonResponse({});
      return jsonResponse({
        data: {
          token: "sign-in-token",
          user: { email: "ada@example.com", firstName: "Ada" },
        },
      });
    });
    render(<SignInForm onSuccess={onSuccess} onError={jest.fn()} />);

    await user.type(screen.getByLabelText("Email *"), "ada@example.com");
    await user.type(screen.getByLabelText("Password *"), "password1");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess.mock.calls[0][0]).toMatchObject({
      token: "sign-in-token",
      user: { email: "ada@example.com" },
    });
    expect(window.localStorage.getItem("token")).toBe("sign-in-token");
    const body = JSON.parse(callsTo("/api/auth/signin")[0][1].body);
    expect(body).toEqual({ email: "ada@example.com", password: "password1" });
  });

  it("shows a failed sign in to the customer", async () => {
    const user = userEvent.setup();
    installFetch((url) => {
      if (!url.includes("/api/auth/signin")) return jsonResponse({});
      return jsonResponse(
        { error: "The roaster is offline." },
        { ok: false, status: 500 },
      );
    });
    render(<AuthPage />);

    await user.type(screen.getByLabelText("Email *"), "ada@example.com");
    await user.type(screen.getByLabelText("Password *"), "password1");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(await screen.findByText("The roaster is offline.")).toBeInTheDocument();
  });
});

describe("Sign up form", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows a last name error and does not create an account", async () => {
    const user = userEvent.setup();
    render(<SignUpForm onSuccess={jest.fn()} onError={jest.fn()} />);
    await reachSignUpForm(user);

    await user.type(screen.getByLabelText("First Name *"), "Ada");
    await user.type(screen.getByLabelText("Last Name *"), "A");
    await user.type(screen.getByLabelText("Password *"), "password1");
    await user.type(screen.getByLabelText("Confirm Password *"), "password1");
    await user.type(screen.getByLabelText("Phone Number *"), "2405550148");
    await user.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(screen.getByText("Last name must be at least 2 letters")).toBeInTheDocument();
    expect(callsTo("/api/auth/signup")).toHaveLength(0);
  });

  it("creates an account after the email code is verified", async () => {
    const user = userEvent.setup();
    const onSuccess = jest.fn();
    render(<SignUpForm onSuccess={onSuccess} onError={jest.fn()} />);
    await reachSignUpForm(user);
    installFetch((url) => {
      if (!url.includes("/api/auth/signup")) return jsonResponse({});
      return jsonResponse({
        data: {
          token: "sign-up-token",
          user: { email: "ada@example.com", firstName: "Ada", lastName: "Smith" },
        },
      });
    });

    await user.type(screen.getByLabelText("First Name *"), "Ada");
    await user.type(screen.getByLabelText("Last Name *"), "Smith");
    await user.type(screen.getByLabelText("Password *"), "password1");
    await user.type(screen.getByLabelText("Confirm Password *"), "password1");
    await user.type(screen.getByLabelText("Phone Number *"), "2405550148");
    await user.click(screen.getByRole("button", { name: "Sign Up" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    const body = JSON.parse(callsTo("/api/auth/signup")[0][1].body);
    expect(body).toMatchObject({
      firstName: "Ada",
      lastName: "Smith",
      email: "ada@example.com",
      phone: "2405550148",
      password: "password1",
    });
    expect(window.localStorage.getItem("token")).toBe("sign-up-token");
  });

  it("shows an email verification failure", async () => {
    const user = userEvent.setup();
    installFetch((url) => {
      if (!url.includes("/api/email-verification/send")) return jsonResponse({});
      return jsonResponse(
        { error: "We could not send a code to that email." },
        { ok: false, status: 400 },
      );
    });
    render(<SignUpForm onSuccess={jest.fn()} onError={jest.fn()} />);

    await user.type(
      screen.getByLabelText("Email Address *"),
      "ada@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Send Verification Code" }));

    expect(
      await screen.findByText("We could not send a code to that email."),
    ).toBeInTheDocument();
  });
});

describe("Forgot password form", () => {
  it("shows an email error and does not request a code", async () => {
    const user = userEvent.setup();
    installFetch(() => jsonResponse({}));
    render(
      <ForgotPasswordForm onSuccess={jest.fn()} onError={jest.fn()} />,
    );

    await user.type(screen.getByLabelText("Email Address *"), "ada@example");
    await user.click(screen.getByRole("button", { name: "Send Reset Code" }));

    expect(screen.getByText("Invalid email format")).toBeInTheDocument();
    expect(callsTo("/api/auth/forgot-password")).toHaveLength(0);
  });

  it("resets the password after the code is verified", async () => {
    const user = userEvent.setup();
    const onSuccess = jest.fn();
    render(
      <ForgotPasswordForm onSuccess={onSuccess} onError={jest.fn()} />,
    );
    await reachPasswordReset(user);
    installFetch((url) => {
      if (!url.includes("/api/auth/reset-password")) return jsonResponse({});
      return jsonResponse({ message: "ok" });
    });

    await user.type(screen.getByLabelText("New Password *"), "password2");
    await user.type(screen.getByLabelText("Confirm New Password *"), "password2");
    await user.click(screen.getByRole("button", { name: "Reset Password" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess.mock.calls[0][0].message).toMatch(/password reset successfully/i);
    const body = JSON.parse(callsTo("/api/auth/reset-password")[0][1].body);
    expect(body).toMatchObject({
      email: "ada@example.com",
      code: "123456",
      newPassword: "password2",
    });
  });

  it("shows a reset-code failure", async () => {
    const user = userEvent.setup();
    installFetch((url) => {
      if (!url.includes("/api/auth/forgot-password")) return jsonResponse({});
      return jsonResponse(
        { error: "We could not send a reset code." },
        { ok: false, status: 404 },
      );
    });
    render(
      <ForgotPasswordForm onSuccess={jest.fn()} onError={jest.fn()} />,
    );

    await user.type(
      screen.getByLabelText("Email Address *"),
      "ada@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Send Reset Code" }));

    expect(await screen.findByText("We could not send a reset code.")).toBeInTheDocument();
  });
});
