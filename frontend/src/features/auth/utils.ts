import type { AdminRole, LearnerType, Permission, Qualification, User } from './types'

/** Default permission bundles per admin role (ARCHITECTURE §2.2). The server is the source of truth. */
export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  owner: [
    'content.view',
    'content.write',
    'site.write',
    'products.write',
    'access.grant',
    'users.view',
    'users.manage',
    'orders.view',
    'orders.refund',
    'admins.manage',
    'reports.export',
    'resources.manage',
  ],
  co_admin: [
    'content.view',
    'content.write',
    'site.write',
    'access.grant',
    'users.view',
    'orders.view',
    'reports.export',
    'resources.manage',
  ],
  editor: ['content.view', 'content.write', 'site.write'],
  support: ['content.view', 'access.grant', 'users.view', 'orders.view'],
  finance: ['products.write', 'users.view', 'orders.view', 'orders.refund'],
}

export const ROLE_LABEL: Record<AdminRole, string> = {
  owner: 'Admin (owner)',
  co_admin: 'Co-admin',
  editor: 'Content editor',
  support: 'Support',
  finance: 'Finance',
}

export const ROLE_DESCRIPTION: Record<AdminRole, string> = {
  owner: 'Everything, including managing co-admins and restricting users.',
  co_admin:
    'Creates and edits courses with their files and prices, free resources, Prompt studio, the exam calendar and the whole site; gives users access.',
  editor: 'Creates, edits, disables and deletes paid courses (files and prices) and prompts.',
  support: 'Helps users: views accounts and gives or removes access.',
  finance: 'Manages offers and refunds; sees orders and revenue.',
}

export function isAdmin(user: User | null | undefined): boolean {
  return Boolean(user?.adminRole)
}

export function hasPermission(user: User | null | undefined, permission: Permission): boolean {
  return Boolean(user?.permissions.includes(permission))
}

/** Password policy shared by the register form and (later) reset-password. Mirrors the server rule. */
export const PASSWORD_RULES = [
  { test: (value: string) => value.length >= 8, message: 'At least 8 characters' },
  { test: (value: string) => /[a-z]/.test(value), message: 'One lowercase letter' },
  { test: (value: string) => /[A-Z]/.test(value), message: 'One uppercase letter' },
  { test: (value: string) => /\d/.test(value), message: 'One number' },
] as const

/** Indian mobile number: 10 digits starting 6–9, with an optional +91 / 0 prefix. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '')
  if (!/^[6-9]\d{9}$/.test(digits)) return null
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
}

/** Whether the learner still has to answer the goals step after sign-up. */
export function needsOnboarding(user: User | null | undefined): boolean {
  return Boolean(user && !user.adminRole && !user.profile.onboardedAt)
}

export const LEARNER_TYPE_LABEL: Record<LearnerType, string> = {
  student: 'Student',
  job_seeker: 'Job seeker',
  working: 'Working professional',
  other: 'Other',
}

export const QUALIFICATION_LABEL: Record<Qualification, string> = {
  '10th': '10th pass',
  '12th': '12th pass',
  diploma: 'Diploma / ITI',
  graduate: 'Graduate',
  postgraduate: 'Post-graduate',
  other: 'Other',
}

/** States and union territories, for the profile's state field. */
export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const
