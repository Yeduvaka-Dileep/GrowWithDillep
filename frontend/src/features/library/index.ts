/** Public API of the library feature (entitlements and access rules). */
export { AccessBadge } from './components/AccessBadge'
export { useAccess, useMyEntitlements, useRenewableEntitlement, useViewer } from './hooks/useAccess'
export { libraryRoutes } from './routes'
export { selectAllEntitlements, selectRenewableEntitlement } from './store/entitlementsSlice'
export type {
  AccessInfo,
  AccessState,
  AccessTarget,
  Entitlement,
  EntitlementSource,
  EntitlementState,
  ResourceRef,
  ResourceType,
  Visibility,
} from './types'
export {
  calculateNewExpiry,
  computeAccess,
  entitlementState,
  EXPIRING_SOON_DAYS,
  isEntitlementActive,
} from './utils'
