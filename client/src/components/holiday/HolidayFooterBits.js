"use client";

import { useState } from "react";
import HolidayGreeting from "./HolidayGreeting";
import { FootprintsIcon, GarlandIcon } from "./HolidayIcons";
import { readSnowPaused, writeSnowPaused } from "./Snowfall";

export default function HolidayFooterBits() {
  const [paused, setPaused] = useState(() =>
    typeof window === "undefined" ? false : readSnowPaused(),
  );

  return (
    <div className="holiday-footer-bits">
      <GarlandIcon className="holiday-footer-garland" />
      <FootprintsIcon className="mx-auto h-4 w-40" />
      <HolidayGreeting compact />
      <button
        type="button"
        className="holiday-snow-toggle"
        onClick={() => {
          const next = !paused;
          setPaused(next);
          writeSnowPaused(next);
        }}
      >
        {paused ? "Let it snow" : "Pause snow"}
      </button>
    </div>
  );
}
