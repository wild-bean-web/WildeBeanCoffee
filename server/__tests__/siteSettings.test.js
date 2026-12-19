import request from "supertest";
import bcrypt from "bcryptjs";
import { createTestApp } from "./app.js";
import { setupTestDB, teardownTestDB, clearDatabase } from "./setup.js";
import { createTestKitchenAdmin } from "./helpers.js";
import { User } from "../models/index.js";
import { generateToken } from "../middleware/auth.js";
import SiteSetting from "../models/siteSetting.js";

const app = createTestApp();

describe("Site settings", () => {
  const originalForce = process.env.HOLIDAY_THEME_FORCE;

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    delete process.env.HOLIDAY_THEME_FORCE;
  });

  afterAll(() => {
    if (originalForce === undefined) delete process.env.HOLIDAY_THEME_FORCE;
    else process.env.HOLIDAY_THEME_FORCE = originalForce;
  });

  it("defaults the public holiday theme to off", async () => {
    const response = await request(app).get("/api/site-settings/public");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ holidayTheme: { enabled: false } });
    expect(response.headers["cache-control"]).toBe("public, max-age=60");
  });

  it("rejects a holiday theme change without auth and for a non-admin", async () => {
    const unauthenticated = await request(app)
      .patch("/api/site-settings/holiday-theme")
      .send({ enabled: true });
    expect(unauthenticated.status).toBe(401);

    await User.deleteOne({ email: "holiday-nonadmin@example.com" });
    const user = await User.create({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "holiday-nonadmin@example.com",
      phone: "555-0100",
      password: await bcrypt.hash("testpassword", 10),
    });
    const denied = await request(app)
      .patch("/api/site-settings/holiday-theme")
      .set("Authorization", `Bearer ${generateToken(user._id.toString())}`)
      .send({ enabled: true });
    expect(denied.status).toBe(403);
  });

  it("lets a kitchen admin turn the holiday theme on", async () => {
    const { authHeader } = await createTestKitchenAdmin();
    const response = await request(app)
      .patch("/api/site-settings/holiday-theme")
      .set("Authorization", authHeader)
      .send({ enabled: true });
    expect(response.status).toBe(200);
    expect(response.body.holidayTheme.enabled).toBe(true);
    expect(response.body.holidayTheme.updatedBy).toBe("danielwoldehana@yahoo.com");
    expect(response.body.holidayTheme.autoOffAt).toBeTruthy();

    const publicResponse = await request(app).get("/api/site-settings/public");
    expect(publicResponse.body.holidayTheme.enabled).toBe(true);
  });

  it("reads a plain auto-off date as 11:59 PM New York time", async () => {
    const { authHeader } = await createTestKitchenAdmin();
    const year = new Date().getUTCFullYear() + 1;
    const response = await request(app)
      .patch("/api/site-settings/holiday-theme")
      .set("Authorization", authHeader)
      .send({ enabled: true, autoOffAt: `${year}-01-06` });
    expect(response.status).toBe(200);
    // January is EST (UTC-5), so 23:59 on Jan 6 is 04:59 UTC on Jan 7.
    expect(new Date(response.body.holidayTheme.autoOffAt).toISOString()).toBe(
      `${year}-01-07T04:59:00.000Z`,
    );
  });

  it("rejects an auto-off date in the past when turning the theme on", async () => {
    const { authHeader } = await createTestKitchenAdmin();
    const response = await request(app)
      .patch("/api/site-settings/holiday-theme")
      .set("Authorization", authHeader)
      .send({ enabled: true, autoOffAt: "2020-01-06" });
    expect(response.status).toBe(400);
  });

  it("reports the theme off after autoOffAt has passed", async () => {
    await SiteSetting.create({
      key: "site",
      holidayTheme: {
        enabled: true,
        autoOffAt: new Date(Date.now() - 60_000),
        updatedBy: "danielwoldehana@yahoo.com",
        updatedAt: new Date(),
      },
    });
    const response = await request(app).get("/api/site-settings/public");
    expect(response.body.holidayTheme.enabled).toBe(false);
  });

  it("lets HOLIDAY_THEME_FORCE win over the database", async () => {
    process.env.HOLIDAY_THEME_FORCE = "on";
    const forcedOn = await request(app).get("/api/site-settings/public");
    expect(forcedOn.body.holidayTheme.enabled).toBe(true);

    const { authHeader } = await createTestKitchenAdmin();
    await request(app)
      .patch("/api/site-settings/holiday-theme")
      .set("Authorization", authHeader)
      .send({ enabled: true });
    process.env.HOLIDAY_THEME_FORCE = "off";
    const forcedOff = await request(app).get("/api/site-settings/public");
    expect(forcedOff.body.holidayTheme.enabled).toBe(false);
  });
});
