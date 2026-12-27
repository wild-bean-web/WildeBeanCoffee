"use client";

import { OrnamentIcon } from "./HolidayIcons";

export default function HolidaySuccessBurst() {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <span className="holiday-success-burst pointer-events-none" aria-hidden="true">
      {reduced ? (
        <OrnamentIcon className="h-8 w-6" />
      ) : (
        <span className="holiday-snow-burst">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </span>
      )}
    </span>
  );
}
