import mongoose from "mongoose";

const HolidayThemeSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    autoOffAt: { type: Date, default: null },
    updatedBy: { type: String, default: "" },
    updatedAt: { type: Date, default: null },
  },
  { _id: false },
);

const SiteSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "site" },
    holidayTheme: { type: HolidayThemeSchema, default: () => ({}) },
  },
  { timestamps: true },
);

const SiteSetting =
  mongoose.models.SiteSetting || mongoose.model("SiteSetting", SiteSettingSchema);

export default SiteSetting;
