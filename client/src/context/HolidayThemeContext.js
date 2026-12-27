"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

const HolidayThemeContext = createContext({
  enabled: false,
  loading: false,
  refresh: () => {},
});

const THEMED_ROUTES = new Set([
  "/",
  "/menu",
  "/order",
  "/order/success",
  "/shop",
  "/shop/ship",
  "/location",
  "/rewards",
  "/kitchen",
  "/kitchen/availability",
  "/kitchen/previous",
]);

export function isHolidayRoute(pathname) {
  if (!pathname) return false;
  if (
    pathname.startsWith("/digitalmenu") ||
    pathname.startsWith("/specials") ||
    pathname.startsWith("/auth")
  ) {
    return false;
  }
  return THEMED_ROUTES.has(pathname);
}

export function HolidayThemeProvider({ children }) {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || "";
      const response = await fetch(`${base}/api/site-settings/public`);
      const data = await response.json();
      setEnabled(Boolean(data?.holidayTheme?.enabled));
    } catch {
      setEnabled(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const active = enabled && isHolidayRoute(pathname);

  useEffect(() => {
    const root = document.documentElement;
    if (active) root.dataset.theme = "holiday";
    else delete root.dataset.theme;
    return () => {
      delete root.dataset.theme;
    };
  }, [active]);

  const value = useMemo(
    () => ({ enabled: active, loading, refresh }),
    [active, loading, refresh],
  );

  return <HolidayThemeContext.Provider value={value}>{children}</HolidayThemeContext.Provider>;
}

export function useHolidayTheme() {
  return useContext(HolidayThemeContext);
}
