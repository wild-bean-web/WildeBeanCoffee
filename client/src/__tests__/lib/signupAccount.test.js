import { signupFieldErrors } from "@/lib/signupAccount";

describe("signup form contact rules", () => {
  it("accepts a formatted 10-digit phone and a two-letter last name", () => {
    expect(
      signupFieldErrors({
        firstName: "Ada",
        lastName: "Li",
        phone: "(240) 555-0148",
      }),
    ).toEqual({});
  });

  it("rejects a one-letter last name and a short phone", () => {
    expect(
      signupFieldErrors({ firstName: "Ada", lastName: "A", phone: "2405550148" }).lastName,
    ).toMatch(/2 letters/);
    expect(
      signupFieldErrors({ firstName: "Ada", lastName: "Smith", phone: "5550148" }).phone,
    ).toMatch(/10-digit/);
  });
});
