"use client";

import { ElfIcon, OrnamentIcon, ReindeerIcon } from "./HolidayIcons";

export function HolidayMenuElf() {
  return (
    <span className="holiday-elf pointer-events-none hidden md:block" aria-hidden="true">
      <ElfIcon className="h-12 w-9" />
    </span>
  );
}

export function HolidayPickRibbon() {
  return (
    <span className="holiday-pick-ribbon pointer-events-none" aria-hidden="true">
      Holiday pick
    </span>
  );
}

export function HolidayShopBits() {
  return <p className="holiday-gift-line">Gift a bag of beans</p>;
}

export function HolidayOrderMark() {
  return (
    <span className="holiday-order-mark pointer-events-none" aria-hidden="true">
      <OrnamentIcon className="h-7 w-5" />
    </span>
  );
}

export function HolidayLocationBits() {
  return (
    <span className="holiday-reindeer pointer-events-none hidden md:block" aria-hidden="true">
      <ReindeerIcon className="h-16 w-14" />
    </span>
  );
}
