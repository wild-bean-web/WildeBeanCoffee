"use client";

import { useEffect, useState } from "react";
import HolidayGreeting from "./HolidayGreeting";
import { SleighIcon } from "./HolidayIcons";

export function HolidaySleigh() {
  const [showSleigh, setShowSleigh] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;
    const timer = window.setTimeout(() => setShowSleigh(false), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!showSleigh) return null;
  return (
    <div className="holiday-sleigh pointer-events-none" aria-hidden="true">
      <SleighIcon className="h-10 w-36 sm:h-14 sm:w-52" />
    </div>
  );
}

export default function HolidayHome() {
  return <HolidayGreeting />;
}
