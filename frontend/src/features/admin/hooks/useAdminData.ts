/**
 * Admin data hooks: they read the feature slices (users, catalog, entitlements, coupons, media,
 * audit), which `/bootstrap` fills for staff by permission, in the `QueryResult` shape.
 */
import { useMemo } from 'react'

import { selectAccounts, type Account } from '@/features/auth'
import {
  selectCategories,
  selectCourses,
  selectProducts,
  selectResourceIndex,
  selectSections,
  type Course,
  type Product,
} from '@/features/catalog'
import { selectCoupons, type Coupon } from '@/features/checkout'
import { selectAllEntitlements, type Entitlement, type ResourceRef } from '@/features/library'
import { useNow } from '@/hooks'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppSelector } from '@/store'

import { selectAuditEntries } from '../store/auditSlice'
import { selectMedia } from '../store/mediaSlice'
import type { AdminUserRow, AuditEntry, MediaAsset } from '../types'
import { buildUserRows, dashboardStats } from '../utils'

/** Every course, including drafts and disabled ones. */
export function useAdminCourses(): QueryResult<Course[]> {
  return useServerQuery(useAppSelector(selectCourses))
}

export function useAdminCourse(id: string | undefined): QueryResult<Course> {
  const courses = useAppSelector(selectCourses)
  return useServerQuery(courses.find((c) => c.id === id))
}

export function useAdminProducts(): QueryResult<Product[]> {
  return useServerQuery(useAppSelector(selectProducts))
}

/** Lookups for forms: categories, sections and every resource that can be sold or granted. */
export function useCatalogLookups() {
  const categories = useAppSelector(selectCategories)
  const sections = useAppSelector(selectSections)
  const index = useAppSelector(selectResourceIndex)
  const resources = useMemo<ResourceRef[]>(
    () =>
      [...index.values()].sort((a, b) =>
        a.type === b.type ? a.title.localeCompare(b.title) : a.type === 'section' ? -1 : 1,
      ),
    [index],
  )
  return { categories, sections, resources, resourceIndex: index }
}

export function useMediaAssets(): QueryResult<MediaAsset[]> {
  return useServerQuery(useAppSelector(selectMedia))
}

export function useCoupons(): QueryResult<Coupon[]> {
  return useServerQuery(useAppSelector(selectCoupons))
}

export function useAuditLog(): QueryResult<AuditEntry[]> {
  return useServerQuery(useAppSelector(selectAuditEntries))
}

export function useAllEntitlements(): QueryResult<Entitlement[]> {
  return useServerQuery(useAppSelector(selectAllEntitlements))
}

export function useAccounts(): QueryResult<Account[]> {
  return useServerQuery(useAppSelector(selectAccounts))
}

/** Every user with access counts (live: recomputed every minute). */
export function useAdminUsers(): QueryResult<AdminUserRow[]> {
  const accounts = useAppSelector(selectAccounts)
  const entitlements = useAppSelector(selectAllEntitlements)
  const now = useNow()
  return useServerQuery(
    useMemo(() => buildUserRows(accounts, entitlements, now), [accounts, entitlements, now]),
  )
}

export type AdminUserDetail = { account: Account; entitlements: Entitlement[] }

export function useAdminUser(userId: string | undefined): QueryResult<AdminUserDetail> {
  const accounts = useAppSelector(selectAccounts)
  const all = useAppSelector(selectAllEntitlements)
  const data = useMemo(() => {
    const account = accounts.find((a) => a.id === userId)
    if (!account) return undefined
    return { account, entitlements: all.filter((e) => e.userId === account.id) }
  }, [accounts, all, userId])
  return useServerQuery(data)
}

export function useDashboardStats() {
  const accounts = useAppSelector(selectAccounts)
  const entitlements = useAppSelector(selectAllEntitlements)
  const courses = useAppSelector(selectCourses)
  const now = useNow()
  return useServerQuery(
    useMemo(
      () => dashboardStats({ accounts, entitlements, courses, now }),
      [accounts, entitlements, courses, now],
    ),
  )
}
