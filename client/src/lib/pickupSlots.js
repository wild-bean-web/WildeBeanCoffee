/** Catering orders must be picked up at least this many minutes after they are placed. */
export const CATERING_PICKUP_LEAD_MINUTES = 300;

export function cartHasCatering(items) {
  return (
    Array.isArray(items) && items.some((item) => item?.section === "Catering")
  );
}

function beforeClose(hour, minute, closeHour, closeMinute) {
  return hour < closeHour || (hour === closeHour && minute < closeMinute);
}

/**
 * First 10-minute time today that is at least `leadMinutes` after `now`
 * and still inside store hours. Returns null when that time is after close
 * or falls on another day.
 */
export function firstSlotAtLeastLeadFromNow(
  now,
  { leadMinutes, openHour, openMinute = 0, closeHour, closeMinute = 0 },
) {
  const earliest = new Date(now.getTime() + leadMinutes * 60 * 1000);
  if (
    earliest.getFullYear() !== now.getFullYear() ||
    earliest.getMonth() !== now.getMonth() ||
    earliest.getDate() !== now.getDate()
  ) {
    return null;
  }

  let hour = earliest.getHours();
  let minute = earliest.getMinutes();
  if (
    minute % 10 !== 0 ||
    earliest.getSeconds() !== 0 ||
    earliest.getMilliseconds() !== 0
  ) {
    const bump = minute % 10 === 0 ? 10 : 10 - (minute % 10);
    minute += bump;
    if (minute >= 60) {
      hour += Math.floor(minute / 60);
      minute %= 60;
    }
  }

  if (hour < openHour || (hour === openHour && minute < openMinute)) {
    hour = openHour;
    minute = openMinute;
    if (minute % 10 !== 0) {
      minute = Math.ceil(minute / 10) * 10;
      if (minute >= 60) {
        hour += 1;
        minute = 0;
      }
    }
  }

  if (!beforeClose(hour, minute, closeHour, closeMinute)) return null;
  return { hour, minute };
}

/** Opening used when today has no catering slot. Sunday opens at 8:00. */
export function nextOpenMorning(now) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const sunday = tomorrow.getDay() === 0;
  return {
    hour: sunday ? 8 : 7,
    minute: 0,
  };
}
