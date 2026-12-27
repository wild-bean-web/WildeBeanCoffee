"use client";

import { useEffect, useState } from "react";
import { useHolidayTheme } from "@/context/HolidayThemeContext";

/** Load a holiday component only after the theme is on. Pass a module-level loader. */
export function useHolidayModule(loader) {
  const { enabled } = useHolidayTheme();
  const [Component, setComponent] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    loader().then((loaded) => {
      const next = typeof loaded === "function" ? loaded : loaded?.default;
      if (!cancelled && typeof next === "function") setComponent(() => next);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, loader]);

  if (!enabled || !Component) return null;
  return Component;
}
