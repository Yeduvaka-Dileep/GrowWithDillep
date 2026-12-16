import type { AppNotification, Broadcast, NotificationInput } from './types'

const DAY = 86_400_000
const t = (iso: string) => Date.parse(iso)
const daysTo = (iso: string, now: number) => Math.max(0, Math.ceil((t(iso) - now) / DAY))
const inDays = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`)
const iso = (ms: number) => new Date(ms).toISOString()

/** How far ahead each kind of date shows up in the bell. */
export const WINDOWS = {
  expiry: 7,
  applyClose: 7,
  applyOpen: 3,
  exam: 14,
  cartHours: 24,
}

export function broadcastReaches(
  b: Broadcast,
  viewer: Pick<NotificationInput, 'userId' | 'isCustomer' | 'interests'>,
) {
  const { segment } = b
  if (segment.userIds.length > 0) return segment.userIds.includes(viewer.userId)
  if (segment.who === 'customers' && !viewer.isCustomer) return false
  if (segment.who === 'non_customers' && viewer.isCustomer) return false
  return (
    segment.interests.length === 0 || segment.interests.some((i) => viewer.interests.includes(i))
  )
}

/**
 * Everything the learner should know right now, newest first: access about to end, reminded exam
 * dates, wishlist courses on offer, personal offers, a cart left behind and the
 * admin's messages. Pure: the hook gathers the input.
 */
export function buildNotifications(input: NotificationInput, now: number): AppNotification[] {
  const out: AppNotification[] = []

  for (const e of input.expiring) {
    const days = daysTo(e.expiresAt, now)
    if (t(e.expiresAt) <= now || days > WINDOWS.expiry) continue
    out.push({
      id: `expiring_${e.id}_${e.expiresAt}`,
      kind: 'access_expiring',
      title: `Your access to ${e.title} ends ${inDays(days)}`,
      body: 'Renew now — the new period starts when the current one ends, so you lose no days.',
      link: `${e.href}#plans`,
      at: iso(t(e.expiresAt) - WINDOWS.expiry * DAY),
    })
  }

  for (const exam of input.exams) {
    const opens = t(exam.applyStartsAt)
    const closes = t(exam.applyEndsAt)
    if (now < opens && daysTo(exam.applyStartsAt, now) <= WINDOWS.applyOpen) {
      out.push({
        id: `exam_open_${exam.id}_${exam.applyStartsAt}`,
        kind: 'exam',
        title: `${exam.name}: applications open ${inDays(daysTo(exam.applyStartsAt, now))}`,
        body: 'Keep your documents and photo ready.',
        link: '/exams?mine=1',
        at: iso(opens - WINDOWS.applyOpen * DAY),
      })
    } else if (
      opens <= now &&
      now < closes &&
      daysTo(exam.applyEndsAt, now) <= WINDOWS.applyClose
    ) {
      out.push({
        id: `exam_close_${exam.id}_${exam.applyEndsAt}`,
        kind: 'exam',
        title: `${exam.name}: last date to apply is ${inDays(daysTo(exam.applyEndsAt, now))}`,
        body: 'Apply on the official site before the window closes.',
        link: '/exams?mine=1',
        at: iso(Math.max(opens, closes - WINDOWS.applyClose * DAY)),
      })
    } else if (
      exam.examDate &&
      closes <= now &&
      now < t(exam.examDate) + DAY &&
      daysTo(exam.examDate, now) <= WINDOWS.exam
    ) {
      out.push({
        id: `exam_day_${exam.id}_${exam.examDate}`,
        kind: 'exam',
        title: `${exam.name} is ${inDays(daysTo(exam.examDate, now))}`,
        body: 'Revise with mock tests and download your admit card.',
        link: '/exams?mine=1',
        at: iso(t(exam.examDate) - WINDOWS.exam * DAY),
      })
    }
  }

  for (const offer of input.wishlistOffers) {
    out.push({
      id: `wish_${offer.courseId}_${offer.priceId}_${offer.percentOff}`,
      kind: 'wishlist_offer',
      title: `${offer.title} is ${offer.percentOff}% off`,
      body: 'A course on your wishlist has a lower price right now.',
      link: `${offer.href}#plans`,
      at: iso(now - DAY),
    })
  }

  for (const coupon of input.personalOffers) {
    out.push({
      id: `offer_${coupon.id}`,
      kind: 'personal_offer',
      title: `A personal offer for you: ${coupon.code}`,
      body: coupon.description || 'Use this code at checkout.',
      link: '/cart',
      at: iso(now - 2 * 3_600_000),
    })
  }

  if (
    input.cart.count > 0 &&
    input.cart.oldestAddedAt &&
    now - t(input.cart.oldestAddedAt) >= WINDOWS.cartHours * 3_600_000
  ) {
    out.push({
      id: `cart_${input.cart.count}_${input.cart.oldestAddedAt}`,
      kind: 'cart',
      title:
        input.cart.count === 1
          ? 'A course is waiting in your cart'
          : `${input.cart.count} courses are waiting in your cart`,
      body: 'Pay for them together in one step.',
      link: '/cart',
      at: iso(t(input.cart.oldestAddedAt) + WINDOWS.cartHours * 3_600_000),
    })
  }

  for (const b of input.broadcasts) {
    if (!broadcastReaches(b, input)) continue
    out.push({
      id: `bc_${b.id}`,
      kind: 'broadcast',
      title: b.title,
      body: b.body,
      link: b.link,
      at: b.sentAt,
    })
  }

  return out.toSorted((a, b) => t(b.at) - t(a.at))
}
