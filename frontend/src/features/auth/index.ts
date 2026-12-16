/** Public API of the auth feature. Other code imports only from here. */
export { AccountMenu } from './components/AccountMenu'
export { AuthBootstrap } from './components/AuthBootstrap'
export { VisitorGate } from './components/VisitorGate'
export { RequireAdmin, RequireAuth } from './components/guards'
export { useAuth } from './hooks/useAuth'
export { useInterests } from './hooks/useInterests'
export { useRequireLogin } from './hooks/useRequireLogin'
export { authRoutes } from './routes'
export { selectAccounts } from './store/accountsSlice'
export {
  changePassword,
  selectCurrentUser,
  sessionExpired,
  updateProfile,
  uploadAvatar,
  userSignedIn,
} from './store/authSlice'
export { phoneField, strongPassword } from './schemas'
export { EMPTY_PROFILE } from './types'
export type {
  Account,
  AccountStatus,
  AdminRole,
  LearnerProfile,
  LearnerType,
  Permission,
  Qualification,
  User,
} from './types'
export {
  hasPermission,
  INDIAN_STATES,
  isAdmin,
  LEARNER_TYPE_LABEL,
  needsOnboarding,
  normalizePhone,
  PASSWORD_RULES,
  QUALIFICATION_LABEL,
  ROLE_DESCRIPTION,
  ROLE_LABEL,
  ROLE_PERMISSIONS,
} from './utils'
