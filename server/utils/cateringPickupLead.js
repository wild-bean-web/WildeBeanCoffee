export const CATERING_PICKUP_LEAD_MINUTES = 300;
export const CATERING_SECTION = "Catering";

export function formatPickupLead(leadMinutes) {
  if (leadMinutes > 0 && leadMinutes % 60 === 0) {
    const hours = leadMinutes / 60;
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  return `${leadMinutes} minutes`;
}

export function pickupLeadError(pickupTime, leadMinutes, nowMs = Date.now()) {
  if (!pickupTime) return null;
  const when = new Date(pickupTime);
  if (Number.isNaN(when.getTime())) return null;
  if (when.getTime() < nowMs + leadMinutes * 60 * 1000) {
    return `Pickup must be at least ${formatPickupLead(leadMinutes)} from now. Please choose a later pickup time.`;
  }
  return null;
}

export function missingCateringPickupError(pickupTime) {
  if (!pickupTime || Number.isNaN(Date.parse(pickupTime))) {
    return "Catering orders need a pickup time at least 5 hours from now.";
  }
  return null;
}

export function itemsIncludeCatering(menuDocs) {
  return (menuDocs || []).some((doc) => doc?.section === CATERING_SECTION);
}
