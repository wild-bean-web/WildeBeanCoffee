const ZONE = "America/New_York";

function zoneParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
  };
}

/** Convert a New York wall time to a Date. */
export function newYorkWallTime(year, month, day, hour, minute) {
  let utc = Date.UTC(year, month - 1, day, hour, minute);
  for (let i = 0; i < 4; i += 1) {
    const seen = zoneParts(new Date(utc));
    const seenAsUtc = Date.UTC(seen.year, seen.month - 1, seen.day, seen.hour, seen.minute);
    const wanted = Date.UTC(year, month - 1, day, hour, minute);
    utc += wanted - seenAsUtc;
  }
  return new Date(utc);
}

/** Next January 6 at 23:59 America/New_York that is still ahead of `now`. */
export function defaultHolidayAutoOffAt(now = new Date()) {
  const year = zoneParts(now).year;
  const thisYear = newYorkWallTime(year, 1, 6, 23, 59);
  if (thisYear > now) return thisYear;
  return newYorkWallTime(year + 1, 1, 6, 23, 59);
}

export function holidayForceOverride() {
  const value = String(process.env.HOLIDAY_THEME_FORCE || "").trim().toLowerCase();
  if (value === "on") return true;
  if (value === "off") return false;
  return null;
}

// The public flag reader lives in config/featureFlags.js.
export { holidayThemeForce } from "../config/featureFlags.js";

export function holidayThemeIsActive(theme, now = new Date()) {
  const forced = holidayForceOverride();
  if (forced !== null) return forced;
  if (!theme?.enabled) return false;
  if (theme.autoOffAt && new Date(theme.autoOffAt) <= now) return false;
  return true;
}
