/** Date helpers for the Contacted pages. All days are Baghdad days (UTC+3, no DST). */

/** `2026-12-08` → Date at the start of that day in Baghdad, or null for empty/invalid input. */
export function parseDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → `2026-12-08` (Baghdad), for `<input type="date">`. */
export function toDayInput(d: Date | null | undefined): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baghdad" }).format(d);
}

export function formatDay(d: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "Asia/Baghdad",
  }).format(new Date(d));
}

/** Start of today in Baghdad. */
export function startOfToday(): Date {
  return parseDay(toDayInput(new Date())) ?? new Date();
}
