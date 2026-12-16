export type NotificationKind =
  'access_expiring' | 'exam' | 'wishlist_offer' | 'personal_offer' | 'cart' | 'broadcast'

/** One item in the bell. Computed alerts get ids that change when the situation changes. */
export type AppNotification = {
  id: string
  kind: NotificationKind
  title: string
  body: string
  /** Where tapping it goes (site path). */
  link: string | null
  /** When it became relevant, for sorting (ISO). */
  at: string
}

/** Who an admin message goes to. `userIds` (non-empty) = only those people. */
export type Segment = {
  who: 'everyone' | 'customers' | 'non_customers'
  /** Only learners with one of these goals (category ids); empty = any. */
  interests: string[]
  userIds: string[]
}

/** A message sent by the admin from Admin → Notifications. */
export type Broadcast = {
  id: string
  title: string
  body: string
  link: string | null
  segment: Segment
  sentAt: string
  sentBy: string
}

/** What the bell needs to know about the learner, already resolved to titles and links. */
export type NotificationInput = {
  userId: string
  isCustomer: boolean
  interests: readonly string[]
  expiring: readonly { id: string; title: string; href: string; expiresAt: string }[]
  exams: readonly {
    id: string
    name: string
    applyStartsAt: string
    applyEndsAt: string
    examDate: string | null
  }[]
  wishlistOffers: readonly {
    courseId: string
    title: string
    href: string
    priceId: string
    percentOff: number
  }[]
  personalOffers: readonly {
    id: string
    code: string
    description: string
    endsAt: string | null
  }[]
  cart: { count: number; oldestAddedAt: string | null }
  broadcasts: readonly Broadcast[]
}
