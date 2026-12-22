// Calendar-date helpers on ISO strings (YYYY-MM-DD). Pure functions, no time zones involved.

const DAY = 86400000;

const toUTC = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Is this a real calendar date written as YYYY-MM-DD? */
export function isISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  return new Date(toUTC(value)).toISOString().slice(0, 10) === value;
}

/** Today's date in the visitor's own time zone. */
export function todayISO(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const addDays = (iso, n) => new Date(toUTC(iso) + n * DAY).toISOString().slice(0, 10);

/** Signed number of days from a to b (0 when equal). */
export const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY);

/** Number of days in the range, both ends included. */
export const daysInRange = (start, end) => diffDays(start, end) + 1;

/** Billing weeks in a range: every started week counts, minimum one. */
export const weeksInRange = (start, end) => Math.max(1, Math.ceil(daysInRange(start, end) / 7));

export const rangesOverlap = (aStart, aEnd, bStart, bEnd) => aStart <= bEnd && bStart <= aEnd;
