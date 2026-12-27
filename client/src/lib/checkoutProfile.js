const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function phoneDigits(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}

/**
 * Contact details required before payment. Last-name rules match the Clover
 * checkout check so a short or punctuation-only name cannot pass the button
 * and then fail with no message.
 */
export function contactFieldErrors({ firstName, lastName, phone, email } = {}) {
  const errors = {};
  if (!String(firstName || "").trim()) {
    errors.firstName = "Enter your first name to continue.";
  }
  const last = String(lastName || "").trim();
  if (last.length < 2 || last === "." || !/[A-Za-z]/.test(last)) {
    errors.lastName = "Enter a last name of at least 2 letters to continue.";
  }
  if (phoneDigits(phone).length !== 10) {
    errors.phone = "Enter a 10-digit phone number to continue.";
  }
  const mail = String(email || "").trim();
  if (!mail || !EMAIL_RE.test(mail)) {
    errors.email = "Enter a valid email address to continue.";
  }
  return errors;
}

/** Which account fields are incomplete and must be shown on signed-in checkout. */
export function accountFieldsToCollect(user) {
  if (!user) {
    return { firstName: false, lastName: false, phone: false, email: false };
  }
  const errors = contactFieldErrors(user);
  return {
    firstName: Boolean(errors.firstName),
    lastName: Boolean(errors.lastName),
    phone: Boolean(errors.phone),
    email: Boolean(errors.email),
  };
}

/** Values that will be sent for a signed-in customer, using typed fixes for incomplete account fields. */
export function signedInContactErrors(user, customerInfo, fields) {
  return contactFieldErrors({
    firstName: fields.firstName ? customerInfo.firstName : user.firstName,
    lastName: fields.lastName ? customerInfo.lastName : user.lastName,
    phone: fields.phone ? customerInfo.phone : user.phone,
    email: fields.email ? customerInfo.email : user.email,
  });
}
