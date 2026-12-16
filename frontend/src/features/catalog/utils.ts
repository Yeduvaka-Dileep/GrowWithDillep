import type { AccessTarget, ResourceRef } from '@/features/library'

import type {
  Course,
  CourseFilters,
  CourseType,
  FreeCourseFilters,
  FreeCourseSort,
  Lesson,
  LessonKind,
  Price,
  Product,
  Section,
} from './types'

export const DEFAULT_FILTERS: CourseFilters = {
  q: '',
  category: '',
  level: '',
  sort: 'recommended',
}

export const LEVEL_LABEL: Record<Course['level'], string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

export const DEFAULT_FREE_FILTERS: FreeCourseFilters = {
  q: '',
  category: '',
  level: '',
  format: '',
  sort: 'popular',
}

export const FREE_SORT_LABEL: Record<FreeCourseSort, string> = {
  popular: 'Most popular',
  newest: 'Newest',
  rating: 'Highest rated',
  title: 'Title (A–Z)',
}

export const LESSON_KIND_LABEL: Record<LessonKind, string> = {
  video: 'Video',
  audio: 'Audio',
  pdf: 'PDF',
  document: 'Document',
  image: 'Image',
  file: 'File',
  article: 'Article',
}

/** Free course = everything in it can be downloaded and printed by signed-in users. */
export function courseType(course: Pick<Course, 'visibility'>): CourseType {
  return course.visibility === 'paid' ? 'paid' : 'free'
}

export const isFreeCourse = (course: Pick<Course, 'visibility'>) => courseType(course) === 'free'

/** Lessons in curriculum order, with their module. */
export function courseLessons(course: Course): (Lesson & { moduleTitle: string })[] {
  return course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })))
}

/** How many resources of each kind a course has, e.g. { pdf: 3, video: 1 }. */
export function resourceCounts(course: Course): Partial<Record<LessonKind, number>> {
  const counts: Partial<Record<LessonKind, number>> = {}
  for (const lesson of course.modules.flatMap((m) => m.lessons)) {
    counts[lesson.kind] = (counts[lesson.kind] ?? 0) + 1
  }
  return counts
}

/** Admin-facing names of the course statuses (`archived` is shown as "Disabled"). */
export const COURSE_STATUS_LABEL: Record<Course['status'], string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Disabled',
}

/** Learners see published courses; admins also see drafts (disabled courses are never listed). */
export function isListed(course: Course, isAdmin: boolean): boolean {
  if (isAdmin) return course.status !== 'archived'
  return course.status === 'published'
}

export function courseTarget(course: Course): AccessTarget {
  return { path: course.path, visibility: course.visibility }
}

export function courseStats(course: Course) {
  const lessons = course.modules.flatMap((m) => m.lessons)
  return {
    lessonCount: lessons.length,
    durationMin: lessons.reduce((sum, l) => sum + (l.durationMin ?? 0), 0),
    previewCount: lessons.filter((l) => l.isPreview).length,
  }
}

/** Active products that unlock a resource (directly, or through an ancestor in the tree). */
export function productsUnlocking(
  products: readonly Product[],
  resourcePath: string,
  index: ReadonlyMap<string, ResourceRef>,
): Product[] {
  const covers = (id: string) => {
    const ref = index.get(id)
    return ref !== undefined && resourcePath.startsWith(ref.path)
  }
  return products.filter((p) => p.isActive && p.resourceIds.some(covers))
}

/** The lowest price of the products that unlock a course ("From ₹399"). */
export function lowestPrice(products: readonly Product[]): Price | undefined {
  return products
    .flatMap((p) => p.prices)
    .reduce<Price | undefined>(
      (min, p) => (!min || p.amountPaise < min.amountPaise ? p : min),
      undefined,
    )
}

export function validityLabel(price: Price): string {
  if (price.fixedEndsAt) return 'Fixed end date'
  if (price.validityDays === null) return ''
  if (price.validityDays % 365 === 0) {
    const years = price.validityDays / 365
    return `${years} ${years === 1 ? 'year' : 'years'} of access`
  }
  return `${price.validityDays} days of access`
}

export function courseRef(course: Course): ResourceRef {
  return {
    id: course.id,
    type: 'course',
    title: course.title,
    slug: course.slug,
    path: course.path,
  }
}

export function sectionRef(section: Section): ResourceRef {
  return {
    id: section.id,
    type: 'section',
    title: section.title,
    slug: section.slug,
    path: section.path,
  }
}

/** Orders courses for "Recommended": the viewer's goal categories first, then by popularity. */
export function byRecommendation(interests: readonly string[]) {
  return (a: Course, b: Course) => {
    const matchA = interests.includes(a.categoryId) ? 0 : 1
    const matchB = interests.includes(b.categoryId) ? 0 : 1
    return matchA - matchB || b.learnersCount - a.learnersCount
  }
}

/**
 * Courses to suggest to a viewer: in their goal categories first (most popular first), leaving out
 * the ones they already hold (`isOwned`). With no goals, the most popular courses.
 * `onlyGoals` keeps only courses in the goal categories (e.g. "Picked for your goal").
 */
export function recommendCourses(
  courses: readonly Course[],
  params: {
    interests: readonly string[]
    isOwned: (course: Course) => boolean
    limit: number
    onlyGoals?: boolean
  },
): Course[] {
  const { interests, isOwned, limit, onlyGoals = false } = params
  return courses
    .filter((c) => c.status === 'published' && !isOwned(c))
    .filter((c) => !onlyGoals || interests.length === 0 || interests.includes(c.categoryId))
    .sort(byRecommendation(interests))
    .slice(0, limit)
}

/** The paid courses page (`/courses`): only paid courses; free ones have their own page. */
export function filterCourses(
  courses: readonly Course[],
  filters: CourseFilters,
  fromPrice: (course: Course) => number,
  interests: readonly string[] = [],
): Course[] {
  const q = filters.q.trim().toLowerCase()
  const result = courses.filter(
    (c) =>
      courseType(c) === 'paid' &&
      (!q || `${c.title} ${c.subtitle} ${c.instructor.name}`.toLowerCase().includes(q)) &&
      (!filters.category || c.categoryId === filters.category) &&
      (!filters.level || c.level === filters.level),
  )
  const sorters: Record<CourseFilters['sort'], (a: Course, b: Course) => number> = {
    recommended: byRecommendation(interests),
    popular: (a, b) => b.learnersCount - a.learnersCount,
    newest: (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
    rating: (a, b) => b.rating - a.rating,
    price_low: (a, b) => fromPrice(a) - fromPrice(b),
    price_high: (a, b) => fromPrice(b) - fromPrice(a),
  }
  return result.sort(sorters[filters.sort])
}

/** The free courses page: search, category, level, "contains this kind of resource" and sort. */
export function filterFreeCourses(
  courses: readonly Course[],
  filters: FreeCourseFilters,
): Course[] {
  const q = filters.q.trim().toLowerCase()
  const result = courses.filter(
    (c) =>
      isFreeCourse(c) &&
      (!q ||
        `${c.title} ${c.subtitle} ${c.instructor.name} ${courseLessons(c)
          .map((l) => l.title)
          .join(' ')}`
          .toLowerCase()
          .includes(q)) &&
      (!filters.category || c.categoryId === filters.category) &&
      (!filters.level || c.level === filters.level) &&
      (!filters.format || (resourceCounts(c)[filters.format] ?? 0) > 0),
  )
  const sorters: Record<FreeCourseSort, (a: Course, b: Course) => number> = {
    popular: (a, b) => b.learnersCount - a.learnersCount,
    newest: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    rating: (a, b) => b.rating - a.rating,
    title: (a, b) => a.title.localeCompare(b.title),
  }
  return result.toSorted(sorters[filters.sort])
}
