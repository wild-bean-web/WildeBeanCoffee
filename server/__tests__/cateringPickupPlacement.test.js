import { setupTestDB, teardownTestDB, clearDatabase } from "./setup.js";
import { createTestLocation, createTestMenuItem } from "./helpers.js";
import { placeOnlineOrder } from "../services/onlineOrderPlacement.js";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function localTomorrow(hour, minute) {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function orderBody(item, pickupTime, paymentRef) {
  return {
    customer: {
      name: "Alex Smith",
      phone: "2405550148",
      email: "alex@example.com",
    },
    items: [
      {
        itemType: "menu",
        itemId: item._id.toString(),
        name: item.name,
        price: item.price,
        quantity: 1,
      },
    ],
    pickupTime,
    taxRate: 0.06,
    paymentStatus: "paid",
    paymentRef,
  };
}

describe("catering pickup placement", () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    await createTestLocation({
      hours: DAYS.map((day) => ({
        day,
        opens: "07:00",
        closes: "18:00",
        closed: false,
      })),
    });
  });

  it("rejects a catering order with no pickup time, a too-soon time, or a time before open", async () => {
    const traveler = await createTestMenuItem({
      name: "Hot Water Traveler (HOT)",
      section: "Catering",
      price: 19.99,
    });

    const missing = await placeOnlineOrder(
      orderBody(traveler, undefined, `catering-missing-${Date.now()}`),
      null,
    );
    expect(missing.ok).toBe(false);
    expect(missing.message).toMatch(/5 hours/);

    const tooSoon = await placeOnlineOrder(
      orderBody(
        traveler,
        new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        `catering-soon-${Date.now()}`,
      ),
      null,
    );
    expect(tooSoon.ok).toBe(false);
    expect(tooSoon.message).toMatch(/5 hours/);

    const beforeOpen = await placeOnlineOrder(
      orderBody(traveler, localTomorrow(5, 30), `catering-early-${Date.now()}`),
      null,
    );
    expect(beforeOpen.ok).toBe(false);
    expect(beforeOpen.message).toMatch(/before opening/i);
  });

  it("stores one pickup time for a catering order at least 5 hours out during open hours", async () => {
    const traveler = await createTestMenuItem({
      name: "Hot Water Traveler (HOT)",
      section: "Catering",
      price: 19.99,
    });
    const pickupTime = localTomorrow(14, 0);
    const result = await placeOnlineOrder(
      orderBody(traveler, pickupTime, `catering-ok-${Date.now()}`),
      null,
    );
    expect(result.ok).toBe(true);
    expect(new Date(result.order.pickupTime).toISOString()).toBe(pickupTime);
  });

  it("still accepts a non-catering order on the regular lead", async () => {
    const latte = await createTestMenuItem({
      name: "Latte",
      section: "Coffee & Espresso",
      price: 5.8,
    });
    const result = await placeOnlineOrder(
      orderBody(latte, localTomorrow(14, 0), `latte-ok-${Date.now()}`),
      null,
    );
    expect(result.ok).toBe(true);
  });

  it("lets kitchen recovery record a catering order after its pickup time has passed", async () => {
    const traveler = await createTestMenuItem({
      name: "Hot Water Traveler (HOT)",
      section: "Catering",
      price: 19.99,
    });
    const result = await placeOnlineOrder(
      orderBody(
        traveler,
        new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        `catering-recovery-${Date.now()}`,
      ),
      null,
      { hostedCheckoutPaidPlacementBypassPickupScheduling: true },
    );
    expect(result.ok).toBe(true);
  });
});
