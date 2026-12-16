/** Permissions are what the server checks; roles are just named bundles of them (ARCHITECTURE §2.2). */
export type Permission =
  | 'content.view'
  | 'content.write'
  | 'site.write'
  | 'products.write'
  | 'access.grant'
  | 'users.view'
  | 'users.manage'
  | 'orders.view'
  | 'orders.refund'
  | 'admins.manage'
  /** Download reports and stats as Excel (admin and co-admin). */
  | 'reports.export'
  /** Add, edit, publish and delete free resources (admin and co-admin). */
  | 'resources.manage'

/**
 * `owner` is "the admin". Every other role is a co-admin role with fewer permissions; only owners
 * (`admins.manage`) can add, change or remove co-admins.
 */
export type AdminRole = 'owner' | 'co_admin' | 'editor' | 'support' | 'finance'

/** What best describes the learner (asked at sign-up; drives recommendations). */
export type LearnerType = 'student' | 'job_seeker' | 'working' | 'other'

export type Qualification = '10th' | '12th' | 'diploma' | 'graduate' | 'postgraduate' | 'other'

/**
 * Details a learner gives at sign-up (step 2, "Your goals") and edits on the profile page.
 * `interests` are catalogue category ids ("Government exams", "Banking"…): the site shows and
 * recommends that content first.
 */
export type LearnerProfile = {
  learnerType: LearnerType | null
  qualification: Qualification | null
  state: string | null
  city: string | null
  /** Free text, e.g. "SSC CGL 2027". */
  targetExam: string | null
  interests: string[]
  /** Profile photo (`/api/v1/media/:id/preview`, set by `POST /me/avatar`). */
  avatarUrl: string | null
  /** Set once the learner finished (or skipped) the goals step. */
  onboardedAt: string | null
}

export const EMPTY_PROFILE: LearnerProfile = {
  learnerType: null,
  qualification: null,
  state: null,
  city: null,
  targetExam: null,
  interests: [],
  avatarUrl: null,
  onboardedAt: null,
}

/** The signed-in user, as the session (`/auth/login`, `/auth/refresh`) returns it. */
export type User = {
  id: string
  name: string
  email: string
  phone: string | null
  /** Present only for staff accounts. */
  adminRole: AdminRole | null
  permissions: Permission[]
  profile: LearnerProfile
  createdAt: string
}

/** `blocked` accounts cannot log in (the admin restricted them). */
export type AccountStatus = 'active' | 'blocked'

/** A user record as the admin users API (`/admin/users`) returns it. */
export type Account = {
  id: string
  name: string
  email: string
  phone: string | null
  adminRole: AdminRole | null
  profile: LearnerProfile
  status: AccountStatus
  blockedReason: string | null
  createdAt: string
  lastActiveAt: string | null
  /** Id of the learner whose invite link they signed up with (refer a friend). */
  referredBy?: string | null
}

/** `unknown` until the startup session check has finished. */
export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous'

export type LoginInput = { email: string; password: string }

export type RegisterInput = {
  name: string
  email: string
  phone: string
  password: string
  /** From an invite link (`/register?ref=CODE`). Unknown codes are ignored. */
  referralCode?: string
}

/** Profile edits (`PATCH /me`). Changing the email needs the current password. */
export type ProfileUpdate = {
  name?: string
  phone?: string
  email?: string
  currentPassword?: string
  profile?: Partial<LearnerProfile>
}

export type PasswordChange = { currentPassword: string; newPassword: string }

/** What `/auth/login` and `/auth/refresh` return. The refresh token stays in an httpOnly cookie. */
export type AuthSession = { user: User; accessToken: string }
