import express from "express";
import { authenticate } from "../middleware/auth.js";
import { requireKitchenAdmin } from "../middleware/kitchenAdmin.js";
import { errorResponse } from "../utils/validation.js";
import SiteSetting from "../models/siteSetting.js";
import {
  defaultHolidayAutoOffAt,
  holidayThemeIsActive,
  newYorkWallTime,
} from "../lib/holidayTheme.js";

const router = express.Router();

async function loadSetting() {
  let doc = await SiteSetting.findOne({ key: "site" });
  if (!doc) {
    doc = await SiteSetting.create({ key: "site", holidayTheme: { enabled: false } });
  }
  return doc;
}

function adminPayload(doc) {
  const theme = doc.holidayTheme || {};
  return {
    holidayTheme: {
      enabled: holidayThemeIsActive(theme),
      autoOffAt: theme.autoOffAt || null,
      updatedBy: theme.updatedBy || "",
      updatedAt: theme.updatedAt || null,
    },
  };
}

router.get("/public", async (_req, res, next) => {
  try {
    const doc = await loadSetting();
    res.set("Cache-Control", "public, max-age=60");
    res.json({ holidayTheme: { enabled: holidayThemeIsActive(doc.holidayTheme) } });
  } catch (err) {
    next(err);
  }
});

router.get("/holiday-theme", authenticate, requireKitchenAdmin, async (_req, res, next) => {
  try {
    const doc = await loadSetting();
    res.json(adminPayload(doc));
  } catch (err) {
    next(err);
  }
});

router.patch("/holiday-theme", authenticate, requireKitchenAdmin, async (req, res, next) => {
  try {
    const { enabled, autoOffAt } = req.body || {};
    if (typeof enabled !== "boolean") {
      return errorResponse(res, 400, "enabled must be true or false");
    }
    if (autoOffAt !== undefined && autoOffAt !== null && typeof autoOffAt !== "string") {
      return errorResponse(res, 400, "autoOffAt must be a date string or null");
    }
    let nextAutoOff = null;
    if (typeof autoOffAt === "string" && autoOffAt.trim()) {
      const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(autoOffAt.trim());
      // A plain calendar date means the end of that day at the store (11:59 PM New York).
      const parsed = dateOnly
        ? newYorkWallTime(Number(dateOnly[1]), Number(dateOnly[2]), Number(dateOnly[3]), 23, 59)
        : new Date(autoOffAt);
      if (Number.isNaN(parsed.getTime())) {
        return errorResponse(res, 400, "autoOffAt must be a valid date");
      }
      if (enabled && parsed <= new Date()) {
        return errorResponse(res, 400, "Pick a turn-off date in the future.");
      }
      nextAutoOff = parsed;
    } else if (enabled && (autoOffAt === undefined || autoOffAt === null || autoOffAt === "")) {
      nextAutoOff = defaultHolidayAutoOffAt();
    }

    const doc = await loadSetting();
    doc.holidayTheme = {
      enabled,
      autoOffAt: enabled ? nextAutoOff : doc.holidayTheme?.autoOffAt || null,
      updatedBy: req.user.email,
      updatedAt: new Date(),
    };
    await doc.save();
    res.json(adminPayload(doc));
  } catch (err) {
    next(err);
  }
});

export default router;
