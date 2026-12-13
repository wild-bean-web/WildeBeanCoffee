import {
  accountFieldsToCollect,
  contactFieldErrors,
  signedInContactErrors,
} from "@/lib/checkoutProfile";

const complete = {
  firstName: "Ada",
  lastName: "Lovelace",
  phone: "(240) 555-0148",
  email: "ada@example.com",
};

describe("checkout contact checks", () => {
  it("accepts a complete contact", () => {
    expect(contactFieldErrors(complete)).toEqual({});
  });

  it("rejects a one-letter last name, a dot, and a name with no letters", () => {
    expect(contactFieldErrors({ ...complete, lastName: "A" }).lastName).toMatch(/2 letters/);
    expect(contactFieldErrors({ ...complete, lastName: "." }).lastName).toMatch(/2 letters/);
    expect(contactFieldErrors({ ...complete, lastName: "12" }).lastName).toMatch(/2 letters/);
  });

  it("asks a signed-in account to fill only the fields that would fail payment", () => {
    expect(
      accountFieldsToCollect({
        firstName: "Ada",
        lastName: "A",
        phone: "2405550148",
        email: "",
      }),
    ).toEqual({
      firstName: false,
      lastName: true,
      phone: false,
      email: true,
    });
  });

  it("validates the name the customer types over a short account name", () => {
    const user = { firstName: "Ada", lastName: "A", phone: "2405550148", email: "ada@example.com" };
    const fields = accountFieldsToCollect(user);
    expect(
      signedInContactErrors(user, { lastName: "A" }, fields).lastName,
    ).toBeTruthy();
    expect(
      signedInContactErrors(user, { lastName: "Smith" }, fields),
    ).toEqual({});
  });

  it("does not ask a complete account for extra fields", () => {
    expect(accountFieldsToCollect(complete)).toEqual({
      firstName: false,
      lastName: false,
      phone: false,
      email: false,
    });
  });
});
