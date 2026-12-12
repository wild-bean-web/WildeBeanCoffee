import {
  CATERING_PICKUP_LEAD_MINUTES,
  cartHasCatering,
  firstSlotAtLeastLeadFromNow,
  nextOpenMorning,
} from "@/lib/pickupSlots";

const hours = { openHour: 7, openMinute: 0, closeHour: 18, closeMinute: 0 };

function at(hour, minute, second = 0) {
  return new Date(2026, 11, 14, hour, minute, second, 0); // Monday
}

describe("catering pickup slots", () => {
  it("starts a catering day at the next 10-minute mark at least 5 hours out", () => {
    expect(CATERING_PICKUP_LEAD_MINUTES).toBe(300);
    expect(
      firstSlotAtLeastLeadFromNow(at(10, 3), {
        ...hours,
        leadMinutes: CATERING_PICKUP_LEAD_MINUTES,
      }),
    ).toEqual({ hour: 15, minute: 10 });
    expect(
      firstSlotAtLeastLeadFromNow(at(12, 50), {
        ...hours,
        leadMinutes: CATERING_PICKUP_LEAD_MINUTES,
      }),
    ).toEqual({ hour: 17, minute: 50 });
  });

  it("offers no same-day slot after 1:00 PM and the next open morning instead", () => {
    const now = at(13, 0);
    expect(
      firstSlotAtLeastLeadFromNow(now, {
        ...hours,
        leadMinutes: CATERING_PICKUP_LEAD_MINUTES,
      }),
    ).toBeNull();
    expect(nextOpenMorning(now)).toEqual({ hour: 7, minute: 0 });
  });

  it("uses 8:00 AM when the next morning is Sunday", () => {
    const saturday = new Date(2026, 11, 12, 13, 0, 0, 0);
    expect(saturday.getDay()).toBe(6);
    expect(nextOpenMorning(saturday)).toEqual({ hour: 8, minute: 0 });
  });

  it("keeps a non-catering first slot on the next 10 minutes, not 5 hours", () => {
    expect(
      firstSlotAtLeastLeadFromNow(at(10, 3), { ...hours, leadMinutes: 0 }),
    ).toEqual({ hour: 10, minute: 10 });
  });

  it("treats any Catering line as a catering cart", () => {
    expect(cartHasCatering([{ section: "Coffee & Espresso" }])).toBe(false);
    expect(
      cartHasCatering([
        { section: "Coffee & Espresso" },
        { section: "Catering" },
      ]),
    ).toBe(true);
  });
});
