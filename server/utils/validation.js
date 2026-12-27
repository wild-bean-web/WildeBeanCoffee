import mongoose from "mongoose";

export const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export function validateQueryBoolean(value) {
  if (value === undefined) return undefined;
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

export function errorResponse(res, status, message, details) {
  return res.status(status).json({ error: message, details });
}

export function safeParseNumber(value) {
  if (value === undefined) return undefined;
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
}

/**
 * Validate email format
 * @param {string} email - Email address to validate
 * @returns {boolean} True if email is valid
 */
export function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Phone digits payment will accept: exactly 10, after a leading 1 is removed.
 */
export function paymentPhoneDigits(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}

/**
 * Problems that would make a new account fail payment later.
 * Last name and phone match the Clover checkout checks.
 */
export function signupAccountProblems({ firstName, lastName, email, phone } = {}) {
  const problems = [];
  if (!String(firstName || "").trim()) {
    problems.push("First name is required");
  }
  const last = String(lastName || "").trim();
  if (last.length < 2 || last === "." || !/[A-Za-z]/.test(last)) {
    problems.push("Last name must be at least 2 letters");
  }
  if (!String(email || "").trim()) {
    problems.push("Email is required");
  } else if (!isValidEmail(email)) {
    problems.push("Invalid email format");
  }
  if (paymentPhoneDigits(phone).length !== 10) {
    problems.push("A 10-digit phone number is required");
  }
  return problems;
}

/**
 * Profile edits for first name, last name, and phone. Email is not accepted here.
 */
export function profileUpdateProblems({ firstName, lastName, phone } = {}) {
  const problems = [];
  if (!String(firstName || "").trim()) {
    problems.push("First name is required");
  }
  const last = String(lastName || "").trim();
  if (last.length < 2 || last === "." || !/[A-Za-z]/.test(last)) {
    problems.push("Last name must be at least 2 letters");
  }
  if (paymentPhoneDigits(phone).length !== 10) {
    problems.push("A 10-digit phone number is required");
  }
  return problems;
}

/**
 * Trim, lowercase, and fix common typos (e.g. consecutive dots in the local part)
 * so third-party payment APIs that validate strictly are less likely to reject checkout.
 * @param {string} email
 * @returns {string} Normalized email, or "" if there is no usable @domain.
 */
export function normalizeEmailForPayment(email) {
  const s = String(email ?? "").trim().toLowerCase();
  const at = s.lastIndexOf("@");
  if (at <= 0 || at >= s.length - 1) return "";
  let local = s.slice(0, at);
  const domain = s.slice(at + 1).replace(/\.+/g, ".").replace(/^\.+|\.+$/g, "");
  local = local.replace(/\.+/g, ".").replace(/^\.+|\.+$/g, "");
  if (!local || !domain) return "";
  return `${local}@${domain}`;
}

/**
 * Validate password strength
 * Simple validation: min 8 characters, at least one letter and one number
 * @param {string} password - Password to validate
 * @returns {{ valid: boolean, message?: string }} Validation result
 */
export function validatePassword(password) {
  if (!password || typeof password !== "string") {
    return { valid: false, message: "Password is required" };
  }
  
  if (password.length < 8) {
    return { valid: false, message: "Password must be at least 8 characters long" };
  }
  
  // At least one letter
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, message: "Password must contain at least one letter" };
  }
  
  // At least one number
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: "Password must contain at least one number" };
  }
  
  return { valid: true };
}

