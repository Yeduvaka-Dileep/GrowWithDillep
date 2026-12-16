/** Date helpers. All timestamps are ISO-8601 strings in UTC (as the API sends them). */

export const DAY_MS = 24 * 60 * 60 * 1000

/** Returns a new ISO timestamp `days` after `from` (default: now). */
export function addDays(from: string | number | Date, days: number): string {
  return new Date(new Date(from).getTime() + days * DAY_MS).toISOString()
}

/** Whole days from `now` until `iso` (rounded up). Negative when `iso` is in the past. */
export function daysUntil(iso: string, now: number = Date.now()): number {
  return Math.ceil((new Date(iso).getTime() - now) / DAY_MS)
}

export function isPast(iso: string, now: number = Date.now()): boolean {
  return new Date(iso).getTime() <= now
}

/** The later of two ISO timestamps. */
export function laterOf(a: string, b: string): string {
  return new Date(a).getTime() >= new Date(b).getTime() ? a : b
}

/** "2027-06-30" (a date picked in India) → the last second of that day in IST, as UTC ISO. */
export function istEndOfDay(date: string): string {
  return new Date(`${date}T23:59:59+05:30`).toISOString()
}

/** UTC ISO → "YYYY-MM-DD" of that moment in IST (for `<input type="date">`). */
export function toIstDateInput(iso: string): string {
  const ist = new Date(new Date(iso).getTime() + 330 * 60 * 1000)
  return ist.toISOString().slice(0, 10)
}

/** "2027-06-30" → the first second of that day in IST, as UTC ISO. */
export function istStartOfDay(date: string): string {
  return new Date(`${date}T00:00:00+05:30`).toISOString()
}
