import express from "express";
import { holidayThemeIsActive } from "../lib/holidayTheme.js";

const router = express.Router();

router.get("/public", (_req, res) => {
  res.set("Cache-Control", "public, max-age=60");
  res.json({ holidayTheme: { enabled: holidayThemeIsActive() } });
});

export default router;
