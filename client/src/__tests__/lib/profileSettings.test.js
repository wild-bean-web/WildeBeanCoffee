import {
  checkoutAccountBlock,
  profileReturnPath,
  profileSaveEnabled,
} from "@/lib/profileSettings";

const complete = {
  firstName: "Ada",
  lastName: "Lovelace",
  phone: "(240) 555-0148",
  email: "ada@example.com",
};

describe("checkout account block", () => {
  it("sends an invalid email to register a new account even when the last name is also bad", () => {
    expect(
      checkoutAccountBlock({
        firstName: "Ada",
        lastName: "A",
        phone: "555",
        email: "not-an-email",
      }),
    ).toEqual({
      kind: "email",
      message:
        "Unfortunately your email is invalid. Please register a new account to place your order.",
      href: "/auth?signup=1",
    });
  });

  it("sends a bad last name to profile settings that returns to the order", () => {
    expect(
      checkoutAccountBlock({
        firstName: "Ada",
        lastName: "A",
        phone: "2405550148",
        email: "ada@example.com",
      }),
    ).toEqual({
      kind: "profile",
      message: "Unable to continue. Your last name is invalid.",
      href: "/account/profile?returnTo=/order",
    });
  });

  it("names every clover failure when the email is valid", () => {
    expect(
      checkoutAccountBlock({
        firstName: " ",
        lastName: ".",
        phone: "5550148",
        email: "ada@example.com",
      }).message,
    ).toBe(
      "Unable to continue. Your first name, last name, and phone number are invalid.",
    );
  });

  it("lets a complete account continue", () => {
    expect(checkoutAccountBlock(complete)).toBeNull();
  });
});

describe("profile save and return", () => {
  const saved = {
    firstName: "Ada",
    lastName: "A",
    phone: "2405550148",
    email: "ada@example.com",
  };

  it("keeps save off until the change would pass payment", () => {
    expect(profileSaveEnabled(saved, saved)).toBe(false);
    expect(profileSaveEnabled(saved, { ...saved, lastName: "B" })).toBe(false);
    expect(profileSaveEnabled(saved, { ...saved, lastName: "Smith" })).toBe(true);
  });

  it("returns to the order only for the checkout return path", () => {
    expect(profileReturnPath("?returnTo=/order")).toBe("/order");
    expect(profileReturnPath("?returnTo=https://evil.test")).toBeNull();
    expect(profileReturnPath("")).toBeNull();
  });
});
