import { useAppSelector } from '@/store'

import { selectAuthStatus, selectCurrentUser } from '../store/authSlice'
import type { Permission } from '../types'
import { hasPermission, isAdmin } from '../utils'

/** The signed-in user and derived flags. Guards and menus use this. */
export function useAuth() {
  const user = useAppSelector(selectCurrentUser)
  const status = useAppSelector(selectAuthStatus)
  return {
    user,
    status,
    isAuthenticated: status === 'authenticated',
    isAdmin: isAdmin(user),
    can: (permission: Permission) => hasPermission(user, permission),
  }
}
