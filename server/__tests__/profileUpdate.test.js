import { profileUpdateProblems } from "../utils/validation.js";

describe("profile update rules", () => {
  const complete = {
    firstName: "Ada",
    lastName: "Lovelace",
    phone: "(240) 555-0148",
  };

  it("accepts a name and phone that payment can use", () => {
    expect(profileUpdateProblems(complete)).toEqual([]);
  });

  it("rejects a blank first name, a one-letter last name, and a short phone", () => {
    expect(profileUpdateProblems({ ...complete, firstName: " " })).toContain(
      "First name is required",
    );
    expect(profileUpdateProblems({ ...complete, lastName: "A" })).toContain(
      "Last name must be at least 2 letters",
    );
    expect(profileUpdateProblems({ ...complete, phone: "5550148" })).toContain(
      "A 10-digit phone number is required",
    );
  });
});
