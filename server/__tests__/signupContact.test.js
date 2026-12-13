import { signupAccountProblems } from "../utils/validation.js";

const complete = {
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  phone: "(240) 555-0148",
};

describe("signup account rules", () => {
  it("accepts a name and phone that payment can use", () => {
    expect(signupAccountProblems(complete)).toEqual([]);
    expect(signupAccountProblems({ ...complete, phone: "1-240-555-0148" })).toEqual([]);
  });

  it("rejects a last name that is one letter, a dot, or has no letters", () => {
    expect(signupAccountProblems({ ...complete, lastName: "A" })).toContain(
      "Last name must be at least 2 letters",
    );
    expect(signupAccountProblems({ ...complete, lastName: "." })).toContain(
      "Last name must be at least 2 letters",
    );
    expect(signupAccountProblems({ ...complete, lastName: "12" })).toContain(
      "Last name must be at least 2 letters",
    );
  });

  it("rejects a phone that is not 10 digits", () => {
    expect(signupAccountProblems({ ...complete, phone: "555-0148" })).toContain(
      "A 10-digit phone number is required",
    );
    expect(signupAccountProblems({ ...complete, phone: "" })).toContain(
      "A 10-digit phone number is required",
    );
  });
});
