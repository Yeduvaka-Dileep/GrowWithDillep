import { createSelector } from '@reduxjs/toolkit'

import type { ResourceRef } from '@/features/library'
import type { RootState } from '@/store'

import type { Price, Product } from '../types'
import { courseRef, sectionRef } from '../utils'
import { selectCourses, selectProducts, selectSections } from './catalogSlice'

/** id → resource reference for every sellable resource (courses and sections). */
export const selectResourceIndex = createSelector(
  [selectCourses, selectSections],
  (courses, sections) =>
    new Map<string, ResourceRef>([
      ...courses.map((c) => [c.id, courseRef(c)] as const),
      ...sections.map((s) => [s.id, sectionRef(s)] as const),
    ]),
)

export type PriceDetails = { product: Product; price: Price; resources: ResourceRef[] }

/** A price with its product and resources; `undefined` when unknown or off sale. */
export function findPriceDetails(
  products: readonly Product[],
  index: ReadonlyMap<string, ResourceRef>,
  priceId: string,
): PriceDetails | undefined {
  for (const product of products) {
    const price = product.prices.find((p) => p.id === priceId)
    if (price && product.isActive) {
      const resources = product.resourceIds
        .map((id) => index.get(id))
        .filter((ref): ref is ResourceRef => ref !== undefined)
      return { product, price, resources }
    }
  }
  return undefined
}

/** Everything checkout needs about a price: its product and the resources it unlocks. */
export const selectPriceDetails = createSelector(
  [selectProducts, selectResourceIndex, (_: RootState, priceId: string) => priceId],
  findPriceDetails,
)
