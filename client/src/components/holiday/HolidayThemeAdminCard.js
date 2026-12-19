"use client";

import { useEffect, useState } from "react";
import { siteSettingsApi } from "@/lib/api";
import { useConfirmAlert } from "@/context/ConfirmAlertContext";

/** The auto-off calendar day as the store sees it (New York), as YYYY-MM-DD. */
function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default function HolidayThemeAdminCard() {
  const confirmAlert = useConfirmAlert();
  const [theme, setTheme] = useState(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    siteSettingsApi
      .getHolidayTheme()
      .then((next) => {
        if (cancelled) return;
        setTheme(next);
        setDate(toDateInput(next?.autoOffAt));
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || "Could not load the holiday theme.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (enabled) => {
    setBusy(true);
    setError("");
    try {
      // Send the plain date; the server reads it as 11:59 PM New York time.
      const next = await siteSettingsApi.updateHolidayTheme({
        enabled,
        ...(enabled ? { autoOffAt: date || null } : {}),
      });
      setTheme(next);
      setDate(toDateInput(next?.autoOffAt));
    } catch (saveError) {
      setError(saveError.message || "Could not update the holiday theme.");
    } finally {
      setBusy(false);
    }
  };

  const onToggle = async () => {
    if (!theme) return;
    if (!theme.enabled) {
      const ok = await confirmAlert({
        title: "Turn on the holiday theme?",
        message: "Customer pages will show the Christmas and New Year treatment until you turn it off.",
        confirmLabel: "Turn on holiday theme",
      });
      if (!ok) return;
    }
    await save(!theme.enabled);
  };

  return (
    <section className="border-b border-[var(--coffee-brown-light)] bg-[var(--coffee-brown-very-light)] px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--coffee-brown)]">Holiday theme</h2>
          <p className="text-sm text-gray-600">
            {theme?.updatedBy
              ? `Last changed by ${theme.updatedBy}${theme.updatedAt ? ` on ${new Date(theme.updatedAt).toLocaleString()}` : ""}.`
              : "Off until someone turns it on."}
          </p>
          {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-[var(--coffee-brown)]">
            Turn off automatically on
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="ml-2 rounded border border-gray-300 px-2 py-1"
            />
          </label>
          {theme?.enabled && date !== toDateInput(theme.autoOffAt) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => save(true)}
              className="rounded-full bg-[var(--lime-green-ink)] px-3 py-1 text-sm font-semibold text-white hover:bg-[var(--lime-green-ink-dark)]"
            >
              Save date
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(theme?.enabled)}
            aria-label="Holiday theme"
            disabled={!theme || busy}
            onClick={onToggle}
            className={`relative h-7 w-12 rounded-full transition-colors ${theme?.enabled ? "bg-[var(--lime-green-ink)]" : "bg-gray-300"}`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-transform ${theme?.enabled ? "left-5" : "left-0.5"}`}
            />
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-[var(--lime-green-ink)] underline"
          >
            Preview
          </a>
        </div>
      </div>
    </section>
  );
}
