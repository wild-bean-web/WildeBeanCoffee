"use client";

import { useEffect } from "react";
import Snowfall from "./Snowfall";
import HolidayRibbon from "./HolidayRibbon";

const DEFAULT_FAVICON = "/images/logo/favicon/favicon1.png";
const HOLIDAY_FAVICON = "/images/logo/favicon/favicon-holiday.png";

function setFavicon(href) {
  document.querySelectorAll("link[rel='icon'], link[rel='apple-touch-icon']").forEach((link) => {
    link.setAttribute("href", href);
  });
}

export default function HolidayChrome() {
  useEffect(() => {
    setFavicon(HOLIDAY_FAVICON);
    return () => setFavicon(DEFAULT_FAVICON);
  }, []);

  return (
    <>
      <Snowfall />
      <HolidayRibbon />
    </>
  );
}
