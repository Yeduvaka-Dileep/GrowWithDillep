/** Kinds of node in the resource tree (ARCHITECTURE §6.2). */
export type ResourceType = 'section' | 'course' | 'module' | 'lesson'

/** Default access level of a resource. */
export type Visibility = 'public' | 'members' | 'paid' | 'hidden'

/**
 * Snapshot of the resource an entitlement unlocks, as `/me/library` returns it (joined server-side).
 * `path` is the materialised path, e.g. "/sec_courses/crs_ssc/". Everything whose path starts with it
 * is covered by the entitlement.
 */
export type ResourceRef = {
  id: string
  type: ResourceType
  title: string
  slug: string
  path: string
}

/** How the entitlement was created. */
export type EntitlementSource = 'purchase' | 'admin_grant' | 'free'

/**
 * The record that a user may view a resource between two dates. Stored status is only
 * `active` or `revoked`; "expired" is always derived live from `expiresAt`.
 */
export type Entitlement = {
  id: string
  userId: string
  resource: ResourceRef
  status: 'active' | 'revoked'
  source: EntitlementSource
  productName: string
  startsAt: string
  expiresAt: string
  orderId: string | null
  /** Staff member who granted it by hand (`source: admin_grant`). */
  grantedBy?: string | null
}

/** Display state of one entitlement in My Library. */
export type EntitlementState = 'scheduled' | 'active' | 'expiring' | 'expired' | 'revoked'

/** What the access decision needs to know about a resource. */
export type AccessTarget = {
  path: string
  visibility: Visibility
  isPreview?: boolean
}

/** What the access decision needs to know about the viewer (`null` = visitor). */
export type Viewer = { userId: string; isAdmin: boolean } | null

/** Result of `computeAccess` — drives badges, buttons and (later) playback. */
export type AccessState =
  | 'admin'
  | 'public'
  | 'preview'
  | 'members'
  | 'owned'
  | 'expiring'
  | 'expired'
  | 'login_required'
  | 'locked'
  | 'hidden'

export type AccessInfo = {
  state: AccessState
  canView: boolean
  /** Set when access comes from an entitlement (or a lapsed one, for "expired"). */
  expiresAt?: string
  daysLeft?: number
}
