"use client";

import { useEffect, useState } from "react";
import { HangingOrnamentIcon } from "./HolidayIcons";

// Left and right edges only, so the baubles never hang over centered page titles.
// On phones only the outermost two show (see globals.css), clear of the ribbon text.
const ORNAMENTS = [
  { side: "left", offset: "1.5%", length: 34, color: "var(--holiday-red)", delay: "0s" },
  { side: "left", offset: "6%", length: 58, color: "var(--holiday-pine)", delay: "-1.2s", wide: true },
  { side: "left", offset: "10.5%", length: 24, color: "var(--holiday-gold)", delay: "-2.1s", wide: true },
  { side: "right", offset: "10.5%", length: 28, color: "var(--holiday-gold)", delay: "-0.6s", wide: true },
  { side: "right", offset: "6%", length: 54, color: "var(--holiday-red)", delay: "-1.8s", wide: true },
  { side: "right", offset: "1.5%", length: 36, color: "var(--holiday-pine)", delay: "-2.6s" },
];

/** Baubles hanging from the bottom edge of the sticky nav bar. */
export default function HolidayNavOrnaments() {
  const [top, setTop] = useState(null);

  useEffect(() => {
    const nav = document.querySelector("nav.sticky");
    if (!nav) return undefined;
    const update = () => setTop(nav.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  if (top === null) return null;

  return (
    <div className="holiday-nav-ornaments" style={{ top }} aria-hidden="true">
      {ORNAMENTS.map((ornament) => (
        <span
          key={`${ornament.side}${ornament.offset}`}
          className={`holiday-hanging-ornament${ornament.wide ? " holiday-hanging-ornament-wide" : ""}`}
          style={{ [ornament.side]: ornament.offset, animationDelay: ornament.delay }}
        >
          <HangingOrnamentIcon
            length={ornament.length}
            color={ornament.color}
            className="h-auto w-6"
          />
        </span>
      ))}
    </div>
  );
}
