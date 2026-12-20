"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { HOLIDAY_GREETING } from "./HolidayGreeting";
import { SprigIcon } from "./HolidayIcons";

const KEY = "holidayRibbonDismissed";

export default function HolidayRibbon() {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return sessionStorage.getItem(KEY) === "true";
    } catch {
      return false;
    }
  });

  if (pathname === "/" || dismissed) return null;

  return (
    <div className="holiday-ribbon" role="status">
      <SprigIcon className="holiday-ribbon-holly h-6 w-6 shrink-0" />
      <p>{HOLIDAY_GREETING}</p>
      <SprigIcon className="holiday-ribbon-holly h-6 w-6 shrink-0 -scale-x-100" />
      <button
        type="button"
        className="holiday-ribbon-dismiss"
        onClick={() => {
          try {
            sessionStorage.setItem(KEY, "true");
          } catch {
            // Hide it for this view even if storage is unavailable.
          }
          setDismissed(true);
        }}
      >
        Dismiss
      </button>
    </div>
  );
}
