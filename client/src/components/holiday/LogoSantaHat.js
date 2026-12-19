"use client";

import { SantaHatIcon } from "./HolidayIcons";

export default function LogoSantaHat() {
  return (
    <span className="holiday-santa-hat pointer-events-none absolute left-0 top-0.5 z-10" aria-hidden="true">
      <SantaHatIcon className="h-8 w-10" />
    </span>
  );
}
