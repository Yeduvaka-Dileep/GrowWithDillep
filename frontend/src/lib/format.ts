/** Display formatters. Money is stored in paise (integer); dates are shown in Indian Standard Time. */

export const APP_TIME_ZONE = 'Asia/Kolkata'
export const APP_LOCALE = 'en-IN'

const wholeRupees = new Intl.NumberFormat(APP_LOCALE, {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const rupeesWithPaise = new Intl.NumberFormat(APP_LOCALE, {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 49900 → "₹499"; 49950 → "₹499.50" */
export function formatPrice(amountPaise: number): string {
  const formatter = amountPaise % 100 === 0 ? wholeRupees : rupeesWithPaise
  return formatter.format(amountPaise / 100)
}

/** Percentage saved compared with the original price, e.g. 75 for ₹499 vs ₹1,999. */
export function discountPercent(amountPaise: number, compareAtPaise?: number | null): number {
  if (!compareAtPaise || compareAtPaise <= amountPaise) return 0
  return Math.round((1 - amountPaise / compareAtPaise) * 100)
}

const dateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: APP_TIME_ZONE,
})

/** "2026-12-02T10:00:00Z" → "2 Dec 2026" (IST) */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

/** 135 → "2h 15m"; 45 → "45m" */
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}m`
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
}

/** 1 → "1 day"; 5 → "5 days" */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

const countFormatter = new Intl.NumberFormat(APP_LOCALE)

/** 18450 → "18,450" (Indian digit grouping: 1,84,500) */
export function formatCount(value: number): string {
  return countFormatter.format(value)
}

/** "Priya Sharma" → "PS" (avatars without a photo) */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}
