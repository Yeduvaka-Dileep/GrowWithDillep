/**
 * Data hooks for orders, revenue, renewals and saved user groups: computed from the feature slices
 * (filled by `/bootstrap` for staff with `orders.view` / `access.grant`), in the `QueryResult` shape.
 */
import { useMemo } from 'react'

import { selectOrders, type Order } from '@/features/checkout'
import { selectAllEntitlements, type Entitlement } from '@/features/library'
import { useNow } from '@/hooks'
import { DAY_MS } from '@/lib/date'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppSelector } from '@/store'

import { lastReminders, renewalCandidates, type RenewalWindow } from '../renewals'
import {
  dailyRevenue,
  renewalRate,
  revenueSummary,
  topProducts,
  type DailyRevenue,
  type ProductSales,
  type RenewalRate,
  type RevenueSummary,
} from '../sales'
import { selectAuditEntries } from '../store/auditSlice'
import { selectBatches } from '../store/batchesSlice'
import type { UserBatch } from '../types'

export function useOrders(): QueryResult<Order[]> {
  return useServerQuery(useAppSelector(selectOrders))
}

export function useOrder(orderId: string | undefined): QueryResult<Order> {
  const orders = useAppSelector(selectOrders)
  return useServerQuery(orders.find((o) => o.id === orderId))
}

export type RevenueReport = {
  summary: RevenueSummary
  daily: DailyRevenue[]
  top: ProductSales[]
  renewals: RenewalRate
}

/** Everything the revenue page shows, for the last `days` days. */
export function useRevenueReport(days: 30 | 90 = 30): QueryResult<RevenueReport> {
  const orders = useAppSelector(selectOrders)
  const now = useNow()
  return useServerQuery(
    useMemo(
      () => ({
        summary: revenueSummary(orders, now),
        daily: dailyRevenue(orders, now, days),
        top: topProducts(orders, now - days * DAY_MS),
        renewals: renewalRate(orders, now),
      }),
      [orders, now, days],
    ),
  )
}

export type RenewalRow = Entitlement & { lastRemindedAt: string | null }

export function useRenewals(window: RenewalWindow): QueryResult<RenewalRow[]> {
  const entitlements = useAppSelector(selectAllEntitlements)
  const audit = useAppSelector(selectAuditEntries)
  const now = useNow()
  return useServerQuery(
    useMemo(() => {
      const reminded = lastReminders(audit)
      return renewalCandidates(entitlements, window, now).map((e) => ({
        ...e,
        lastRemindedAt: reminded.get(e.id) ?? null,
      }))
    }, [entitlements, audit, window, now]),
  )
}

/** How many access records fall in each renewal window (for the tab labels). */
export function useRenewalCounts(): Record<RenewalWindow, number> {
  const entitlements = useAppSelector(selectAllEntitlements)
  const now = useNow()
  return useMemo(
    () => ({
      '7': renewalCandidates(entitlements, '7', now).length,
      '30': renewalCandidates(entitlements, '30', now).length,
      ended: renewalCandidates(entitlements, 'ended', now).length,
    }),
    [entitlements, now],
  )
}

export function useBatches(): QueryResult<UserBatch[]> {
  return useServerQuery(useAppSelector(selectBatches))
}
