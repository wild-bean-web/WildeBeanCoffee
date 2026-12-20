"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Snowfall from "./Snowfall";
import HolidayRibbon from "./HolidayRibbon";
import HolidayNavOrnaments from "./HolidayNavOrnaments";
import HolidayTitleDecor from "./HolidayTitleDecor";

const DEFAULT_FAVICON = "/images/logo/favicon/favicon1.png";
const HOLIDAY_FAVICON = "/images/logo/favicon/favicon-holiday.png";

function setFavicon(href) {
  document.querySelectorAll("link[rel='icon'], link[rel='apple-touch-icon']").forEach((link) => {
    link.setAttribute("href", href);
  });
}

export default function HolidayChrome() {
  const pathname = usePathname();
  // Keep checkout calm: no falling snow over the order form.
  const showSnow = pathname !== "/order";

  useEffect(() => {
    setFavicon(HOLIDAY_FAVICON);
    return () => setFavicon(DEFAULT_FAVICON);
  }, []);

  return (
    <>
      {showSnow ? <Snowfall /> : null}
      <HolidayRibbon />
      <HolidayNavOrnaments />
      <HolidayTitleDecor />
    </>
  );
}
