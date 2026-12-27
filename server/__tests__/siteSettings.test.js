import request from "supertest";
import { createTestApp } from "./app.js";
import { setupTestDB, teardownTestDB, clearDatabase } from "./setup.js";
import { holidayThemeConfig } from "../config/holidayThemeConfig.js";

const app = createTestApp();

describe("Site settings", () => {
  const original = { ...holidayThemeConfig };

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    holidayThemeConfig.enabled = false;
    holidayThemeConfig.autoOffAt = null;
  });

  afterAll(() => {
    holidayThemeConfig.enabled = original.enabled;
    holidayThemeConfig.autoOffAt = original.autoOffAt;
  });

  it("defaults the public holiday theme to off", async () => {
    const response = await request(app).get("/api/site-settings/public");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ holidayTheme: { enabled: false } });
    expect(response.headers["cache-control"]).toBe("public, max-age=60");
  });

  it("does not expose a web endpoint for changing the holiday theme", async () => {
    const patch = await request(app)
      .patch("/api/site-settings/holiday-theme")
      .send({ enabled: true });
    expect(patch.status).toBe(404);

    const get = await request(app).get("/api/site-settings/holiday-theme");
    expect(get.status).toBe(404);
  });

  it("turns the public holiday theme on from the code setting", async () => {
    holidayThemeConfig.enabled = true;
    const response = await request(app).get("/api/site-settings/public");
    expect(response.body.holidayTheme.enabled).toBe(true);
  });

  it("reports the theme off after autoOffAt has passed", async () => {
    holidayThemeConfig.enabled = true;
    holidayThemeConfig.autoOffAt = new Date(Date.now() - 60_000).toISOString();
    const response = await request(app).get("/api/site-settings/public");
    expect(response.body.holidayTheme.enabled).toBe(false);
  });
});
