/**
 * Signup contact rules that match payment. A one-letter last name or a phone
 * that is not 10 digits can be stored today and then block Continue to Payment.
 */
export function signupFieldErrors({ firstName, lastName, phone } = {}) {
  const errors = {};
  if (!String(firstName || "").trim()) {
    errors.firstName = "First name is required";
  }
  const last = String(lastName || "").trim();
  if (last.length < 2 || last === "." || !/[A-Za-z]/.test(last)) {
    errors.lastName = "Last name must be at least 2 letters";
  }
  const digits = String(phone || "").replace(/\D/g, "");
  const normalized = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (normalized.length !== 10) {
    errors.phone = "Enter a 10-digit phone number";
  }
  return errors;
}
