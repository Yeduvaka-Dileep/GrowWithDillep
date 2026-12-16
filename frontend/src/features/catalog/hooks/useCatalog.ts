/**
 * Catalogue data hooks: the catalog slice (filled by `/bootstrap`) in the `QueryResult` shape.
 * Filtering and sorting happen in the browser (the catalogue is small).
 */
import { useMemo } from 'react'

import { useInterests } from '@/features/auth'
import { computeAccess, useMyEntitlements, useViewer, type AccessState } from '@/features/library'
import { useNow } from '@/hooks'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppSelector } from '@/store'

import {
  findPriceDetails,
  selectPriceDetails,
  selectResourceIndex,
  type PriceDetails,
} from '../store/catalogSelectors'
import { selectCategories, selectCourses, selectProducts } from '../store/catalogSlice'
import type { Category, Course, CourseFilters, FreeCourseFilters, Price, Product } from '../types'
import {
  courseTarget,
  filterCourses,
  filterFreeCourses,
  isListed,
  lowestPrice,
  productsUnlocking,
  recommendCourses,
} from '../utils'

export function useCategories(): QueryResult<Category[]> {
  return useServerQuery(useAppSelector(selectCategories))
}

/** Courses this viewer may see in lists (drafts/hidden only for admins). */
function useListedCourses(): Course[] {
  const courses = useAppSelector(selectCourses)
  const isAdmin = useViewer()?.isAdmin ?? false
  return useMemo(() => courses.filter((c) => isListed(c, isAdmin)), [courses, isAdmin])
}

/** Products (plans) that unlock a resource path. */
export function useProductsFor(resourcePath: string | undefined): Product[] {
  const products = useAppSelector(selectProducts)
  const index = useAppSelector(selectResourceIndex)
  return useMemo(
    () => (resourcePath ? productsUnlocking(products, resourcePath, index) : []),
    [products, index, resourcePath],
  )
}

/** Lowest price that unlocks each course, for "From ₹…" labels and price sorting. */
export function useFromPrices(): (course: Course) => Price | undefined {
  const courses = useAppSelector(selectCourses)
  const products = useAppSelector(selectProducts)
  const index = useAppSelector(selectResourceIndex)
  return useMemo(() => {
    const byCourse = new Map(
      courses.map((c) => [c.id, lowestPrice(productsUnlocking(products, c.path, index))] as const),
    )
    return (course: Course) => byCourse.get(course.id)
  }, [courses, products, index])
}

export function useCourses(filters: CourseFilters): QueryResult<Course[]> {
  const courses = useListedCourses()
  const fromPrice = useFromPrices()
  const { interests } = useInterests()
  const data = useMemo(
    () => filterCourses(courses, filters, (c) => fromPrice(c)?.amountPaise ?? 0, interests),
    [courses, filters, fromPrice, interests],
  )
  return useServerQuery(data)
}

/** Free resources (free courses) after search and filters. Later `/catalog/courses?type=free&…`. */
export function useFreeCourses(filters: FreeCourseFilters): QueryResult<Course[]> {
  const courses = useListedCourses()
  return useServerQuery(useMemo(() => filterFreeCourses(courses, filters), [courses, filters]))
}

/**
 * Courses picked for this viewer's goals (signed-in profile or the visitor's homepage choice),
 * without the ones they can already open.
 */
const OWNED: AccessState[] = ['owned', 'expiring', 'admin']

export function useRecommendedCourses(
  limit = 3,
  options: { onlyGoals?: boolean } = {},
): QueryResult<Course[]> & { interests: string[] } {
  const courses = useAppSelector(selectCourses)
  const viewer = useViewer()
  const entitlements = useMyEntitlements().data
  const now = useNow()
  const { interests } = useInterests()
  const { onlyGoals = false } = options
  const data = useMemo(
    () =>
      recommendCourses(courses, {
        interests,
        limit,
        onlyGoals,
        // Leave out what the viewer already holds; free courses stay (a good first step).
        isOwned: (course) =>
          OWNED.includes(
            computeAccess({
              target: courseTarget(course),
              viewer,
              entitlements: entitlements ?? [],
              now,
            }).state,
          ),
      }),
    [courses, interests, limit, onlyGoals, viewer, entitlements, now],
  )
  return { ...useServerQuery(data), interests }
}

export function useFeaturedCourses(limit = 4): QueryResult<Course[]> {
  const courses = useListedCourses()
  return useServerQuery(
    useMemo(() => courses.filter((c) => c.isFeatured).slice(0, limit), [courses, limit]),
  )
}

/** One course by slug; `data` is undefined when it does not exist or is hidden from this viewer. */
export function useCourse(slug: string | undefined): QueryResult<Course> {
  const courses = useListedCourses()
  return useServerQuery(courses.find((c) => c.slug === slug))
}

export function usePriceDetails(priceId: string | undefined): QueryResult<PriceDetails> {
  const details = useAppSelector((state) =>
    priceId ? selectPriceDetails(state, priceId) : undefined,
  )
  return useServerQuery(details)
}

/**
 * Details of several plans at once (the cart), in the same order; `undefined` for a plan that is
 * no longer on sale. The server reads the prices again when paying.
 */
export function usePricesDetails(priceIds: readonly string[]): (PriceDetails | undefined)[] {
  const products = useAppSelector(selectProducts)
  const index = useAppSelector(selectResourceIndex)
  const key = priceIds.join(',')
  return useMemo(
    () => (key ? key.split(',') : []).map((id) => findPriceDetails(products, index, id)),
    [products, index, key],
  )
}

/** Listed courses with these ids, in the given order (e.g. the wishlist). */
export function useCoursesByIds(ids: readonly string[]): QueryResult<Course[]> {
  const courses = useListedCourses()
  const key = ids.join(',')
  const data = useMemo(
    () => (key ? key.split(',') : []).flatMap((id) => courses.filter((course) => course.id === id)),
    [courses, key],
  )
  return useServerQuery(data)
}
