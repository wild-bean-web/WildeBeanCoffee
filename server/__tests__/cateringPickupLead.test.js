import {
  CATERING_PICKUP_LEAD_MINUTES,
  itemsIncludeCatering,
  missingCateringPickupError,
  pickupLeadError,
} from "../utils/cateringPickupLead.js";

const NOW = new Date("2026-12-14T15:00:00.000Z").getTime();

describe("catering pickup lead", () => {
  it("rejects a catering order with no pickup time", () => {
    expect(missingCateringPickupError(undefined)).toMatch(/5 hours/);
    expect(missingCateringPickupError("not-a-date")).toMatch(/5 hours/);
    expect(missingCateringPickupError(new Date(NOW).toISOString())).toBeNull();
  });

  it("rejects a pickup under 5 hours and accepts one 5 hours out", () => {
    const tooSoon = new Date(NOW + 4 * 60 * 60 * 1000).toISOString();
    const ok = new Date(NOW + CATERING_PICKUP_LEAD_MINUTES * 60 * 1000).toISOString();
    expect(pickupLeadError(tooSoon, CATERING_PICKUP_LEAD_MINUTES, NOW)).toMatch(
      /5 hours/,
    );
    expect(pickupLeadError(ok, CATERING_PICKUP_LEAD_MINUTES, NOW)).toBeNull();
  });

  it("still allows a non-catering pickup at the 15-minute lead", () => {
    const ok = new Date(NOW + 15 * 60 * 1000).toISOString();
    const tooSoon = new Date(NOW + 10 * 60 * 1000).toISOString();
    expect(pickupLeadError(ok, 15, NOW)).toBeNull();
    expect(pickupLeadError(tooSoon, 15, NOW)).toMatch(/15 minutes/);
  });

  it("detects catering from the menu section stored in the database", () => {
    expect(itemsIncludeCatering([{ section: "Coffee & Espresso" }])).toBe(false);
    expect(
      itemsIncludeCatering([
        { section: "Coffee & Espresso" },
        { section: "Catering" },
      ]),
    ).toBe(true);
  });
});
