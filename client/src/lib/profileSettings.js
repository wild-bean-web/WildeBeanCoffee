import { contactFieldErrors } from "@/lib/checkoutProfile";

const ORDER_RETURN_PATH = "/order";

function problemLabels(user) {
  const errors = contactFieldErrors({ ...user, email: "ok@example.com" });
  const labels = [];
  if (errors.firstName) labels.push("first name");
  if (errors.lastName) labels.push("last name");
  if (errors.phone) labels.push("phone number");
  return labels;
}

function invalidList(labels) {
  if (labels.length === 1) return `Your ${labels[0]} is invalid.`;
  if (labels.length === 2) return `Your ${labels[0]} and ${labels[1]} are invalid.`;
  return `Your ${labels[0]}, ${labels[1]}, and ${labels[2]} are invalid.`;
}

/** Why a signed-in account cannot continue to payment, or null when it can. */
export function checkoutAccountBlock(user) {
  if (!user) return null;
  const errors = contactFieldErrors(user);
  if (errors.email) {
    return {
      kind: "email",
      message:
        "Unfortunately your email is invalid. Please register a new account to place your order.",
      href: "/auth?signup=1",
    };
  }
  const labels = problemLabels(user);
  if (labels.length === 0) return null;
  return {
    kind: "profile",
    message: `Unable to continue. ${invalidList(labels)}`,
    href: "/account/profile?returnTo=/order",
  };
}

/** Save is available only after a real edit that payment will accept. */
export function profileSaveEnabled(saved, draft) {
  const changed = ["firstName", "lastName", "phone"].some(
    (field) => String(draft?.[field] ?? "") !== String(saved?.[field] ?? ""),
  );
  if (!changed) return false;
  const errors = contactFieldErrors({
    firstName: draft?.firstName,
    lastName: draft?.lastName,
    phone: draft?.phone,
    email: "ok@example.com",
  });
  return !errors.firstName && !errors.lastName && !errors.phone;
}

export function profileFieldErrors(draft) {
  const errors = contactFieldErrors({
    firstName: draft?.firstName,
    lastName: draft?.lastName,
    phone: draft?.phone,
    email: "ok@example.com",
  });
  delete errors.email;
  return errors;
}

/** Only the checkout return path is honored. Anything else stays on the profile page. */
export function profileReturnPath(search) {
  const params = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  return params.get("returnTo") === ORDER_RETURN_PATH ? ORDER_RETURN_PATH : null;
}
