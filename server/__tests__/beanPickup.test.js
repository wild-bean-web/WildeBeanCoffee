import { jest } from "@jest/globals";
import request from "supertest";

const createHostedCheckoutSession = jest.fn(async () => ({
  checkoutId: `bean-pickup-${Date.now()}-${Math.random()}`,
  checkoutUrl: "https://payments.example.test/checkout",
}));
const clover = await import("../services/clover.js");
jest.unstable_mockModule("../services/clover.js", () => ({
  ...clover,
  createHostedCheckoutSession,
}));

const { setupTestDB, teardownTestDB, clearDatabase } = await import("./setup.js");
const {
  createTestLocation,
  createTestMenuItem,
  createTestProduct,
  futurePickupWithinStoreHours,
} = await import("./helpers.js");
const { default: express } = await import("express");
const { default: paymentsRouter } = await import("../routes/payments.js");
const { default: shippingRouter } = await import("../routes/shipping.js");
const { placeOnlineOrder } = await import("../services/onlineOrderPlacement.js");

const app = express();
app.use(express.json());
app.use("/api/payments", paymentsRouter);
app.use("/api/shipping", shippingRouter);

const BAG_NAME = "Ethiopian Yirgacheffe Whole Beans (12 oz)";

describe("Yirgacheffe bags for store pickup", () => {
  let bag;
  let latte;

  const bagLine = (overrides = {}) => ({
    itemType: "product",
    itemId: String(bag._id),
    name: BAG_NAME,
    price: 17.53,
    quantity: 1,
    ...overrides,
  });
  const latteLine = () => ({
    itemType: "menu",
    itemId: String(latte._id),
    name: "Test Latte",
    price: 6,
    quantity: 1,
  });
  const draft = (items) => ({
    customer: { name: "Alex Smith", phone: "2405550148", email: "alex@example.com" },
    items,
    taxRate: 0.06,
    pickupTime: futurePickupWithinStoreHours(),
  });
  const checkout = (items, amount) =>
    request(app)
      .post("/api/payments/create-checkout")
      .send({
        items: items.map(({ name, price, quantity }) => ({ name, price, quantity })),
        customer: { firstName: "Alex", lastName: "Smith", email: "alex@example.com" },
        amount,
        taxRate: 0.06,
        successUrl: "https://example.test/s",
        failureUrl: "https://example.test/f",
        cancelUrl: "https://example.test/c",
        orderDraft: draft(items),
      });

  beforeAll(setupTestDB);
  afterAll(teardownTestDB);

  beforeEach(async () => {
    await clearDatabase();
    createHostedCheckoutSession.mockClear();
    delete process.env.BEAN_PICKUP_ENABLED;
    await createTestLocation();
    latte = await createTestMenuItem({ price: 6 });
    bag = await createTestProduct({
      name: "Ethiopian Yirgacheffe",
      price: 17.53,
      inventory: 40,
      inStoreOnly: true,
    });
  });
  afterEach(() => {
    delete process.env.BEAN_PICKUP_ENABLED;
  });

  it("offers the bag at the store price, and stops when switched off or sold out", async () => {
    const on = await request(app).get("/api/shipping");
    expect(on.body.data.pickup).toEqual({
      enabled: true,
      productId: String(bag._id),
      name: BAG_NAME,
      price: 17.53,
      maxBags: 6,
    });

    process.env.BEAN_PICKUP_ENABLED = "false";
    const off = await request(app).get("/api/shipping");
    expect(off.body.data.pickup).toEqual({ enabled: false });
    delete process.env.BEAN_PICKUP_ENABLED;

    bag.inStock = false;
    await bag.save();
    const soldOut = await request(app).get("/api/shipping");
    expect(soldOut.body.data.pickup).toEqual({ enabled: false });
  });

  it("sends Clover exactly $17.53 and no tax rate for one bag", async () => {
    const res = await checkout([bagLine()], 1753);
    expect(res.status).toBe(200);
    expect(createHostedCheckoutSession.mock.calls[0][0]).toMatchObject({
      amount: 1753,
      taxRate: 0,
    });
  });

  it("taxes only the drink when a drink and a bag are bought together", async () => {
    expect((await checkout([latteLine(), bagLine()], 2389)).status).toBe(200);
    // Taxing the bag too would be $24.94.
    expect((await checkout([latteLine(), bagLine()], 2494)).status).toBe(400);
  });

  it("refuses a changed price, too many bags, other products, and sold-out bags", async () => {
    expect((await checkout([bagLine({ price: 1 })], 100)).status).toBe(400);
    expect((await checkout([bagLine({ quantity: 7 })], 12271)).status).toBe(400);
    const other = await createTestProduct({ name: "Ethiopian Sidamo", price: 17.53 });
    expect(
      (await checkout([bagLine({ itemId: String(other._id), name: "Ethiopian Sidamo" })], 1858)).status,
    ).toBe(400);
    bag.inventory = 0;
    await bag.save();
    expect((await checkout([bagLine()], 1753)).status).toBe(400);
    expect(createHostedCheckoutSession).not.toHaveBeenCalled();
  });

  it("creates one pickup order with the bag untaxed", async () => {
    const result = await placeOnlineOrder(
      {
        ...draft([latteLine(), bagLine()]),
        paymentStatus: "paid",
        paymentRef: `bag-pickup-${Date.now()}`,
      },
      null,
      { skipPrint: true },
    );
    expect(result.ok).toBe(true);
    expect(result.order.fulfillment).toBe("pickup");
    expect(result.order.pickupTime).toBeTruthy();
    expect(result.order.items.map((item) => item.name)).toContain(BAG_NAME);
    expect(result.order.totals).toMatchObject({
      subtotal: 23.53,
      tax: 0.36,
      total: 23.89,
    });
  });
});
