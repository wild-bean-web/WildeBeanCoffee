"use client";

import { Playfair_Display } from "next/font/google";
import { TreeIcon } from "./HolidayIcons";

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["500"],
});

export const HOLIDAY_GREETING =
  "Merry Christmas and a Happy New Year... from the Wild Bean Family";

export default function HolidayGreeting({ compact = false }) {
  if (compact) {
    return (
      <p className={`${playfair.className} holiday-greeting-compact`}>
        {HOLIDAY_GREETING}
      </p>
    );
  }

  return (
    <div className="holiday-greeting-band">
      <TreeIcon className="h-10 w-8 shrink-0" />
      <p className={playfair.className}>{HOLIDAY_GREETING}</p>
      <TreeIcon className="h-10 w-8 shrink-0" />
    </div>
  );
}
