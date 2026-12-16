import type { Visibility } from '@/features/library'

export type Category = { id: string; name: string; slug: string }

/** A top-level node of the resource tree (e.g. "All courses"); every course sits in one. */
export type Section = {
  id: string
  title: string
  slug: string
  path: string
  visibility: Visibility
}

export type Level = 'beginner' | 'intermediate' | 'advanced'

/**
 * What a lesson holds. Every kind except `article` (text written in the editor) is an uploaded file
 * of any format: `file` covers everything that is not video, audio, PDF, an office document or an
 * image (zip, csv, epub…).
 */
export type LessonKind = 'video' | 'audio' | 'pdf' | 'document' | 'image' | 'file' | 'article'

/**
 * The uploaded file behind a lesson, as the course API returns it. The bytes stay in storage:
 * paid courses are only ever streamed or shown as protected pages; free courses can be downloaded.
 */
export type LessonFile = {
  /** Storage id of the upload. */
  mediaId: string
  name: string
  mimeType: string
  sizeBytes: number
}

export type Lesson = {
  id: string
  title: string
  kind: LessonKind
  /** Minutes for video/audio/article. */
  durationMin?: number
  /** Page count for PDFs and documents. */
  pages?: number
  /** Free preview: anyone may view it, even inside paid content. */
  isPreview: boolean
  /** The uploaded file (every kind except `article`). */
  file?: LessonFile | null
  /** A video lesson that plays from YouTube. Sent only to staff who edit content. */
  youtubeUrl?: string
  /** The text of an `article` lesson (paragraphs separated by blank lines). */
  text?: string
}

export type CourseModule = { id: string; title: string; lessons: Lesson[] }

export type Instructor = { name: string; title: string; bio: string }

/** `archived` = disabled by the admin: hidden from everyone except admins, nobody can open it. */
export type CourseStatus = 'draft' | 'published' | 'archived'

export type Course = {
  id: string
  slug: string
  title: string
  subtitle: string
  description: string[]
  /** Empty when a free resource has no category. */
  categoryId: string
  sectionId: string
  /** Materialised path in the resource tree, e.g. "/sec_courses/crs_ssc_cgl/". */
  path: string
  /** `public` = a **free course** (downloadable resources), `paid` = sold with plans. */
  visibility: CourseVisibility
  status: CourseStatus
  level: Level
  language: string
  imageUrl: string | null
  instructor: Instructor
  outcomes: string[]
  modules: CourseModule[]
  rating: number
  ratingCount: number
  learnersCount: number
  isFeatured: boolean
  publishedAt: string
  updatedAt: string
}

/** One way to buy a product: price + how long access lasts. Money is in paise. */
export type Price = {
  id: string
  productId: string
  label: string
  amountPaise: number
  compareAtPaise: number | null
  /** Days of access; `null` when the price has a fixed end date instead. */
  validityDays: number | null
  /** Fixed end date ("valid until exam day"), overrides `validityDays`. */
  fixedEndsAt: string | null
  isRecommended: boolean
}

/** Products are created by the course editor, one per paid course (no separate products screen). */
export type ProductKind = 'course'

/** What the user buys: the course it unlocks, sold at one or more prices (plans). */
export type Product = {
  id: string
  kind: ProductKind
  name: string
  description: string
  /** Resource ids (courses or sections) this product unlocks. */
  resourceIds: string[]
  prices: Price[]
  isActive: boolean
}

/** `recommended` = the viewer's goals first (see `recommendCourses`), then the most popular. */
export type CourseSort =
  'recommended' | 'popular' | 'newest' | 'rating' | 'price_low' | 'price_high'

/** Paid catalogue filters; kept in the URL so they are shareable. */
export type CourseFilters = {
  q: string
  category: string
  level: Level | ''
  sort: CourseSort
}

/** Free vs paid, as the admin chooses it in the course editor. */
export type CourseType = 'free' | 'paid'

/** Course visibility values the course editor uses (drafts are hidden by `status`). */
export type CourseVisibility = Extract<Visibility, 'public' | 'paid'>

export type FreeCourseSort = 'popular' | 'newest' | 'rating' | 'title'

/** Free resources page filters (`/free-resources?q&category&level&format&sort`). */
export type FreeCourseFilters = {
  q: string
  category: string
  level: Level | ''
  /** Only courses that contain this kind of resource. */
  format: LessonKind | ''
  sort: FreeCourseSort
}
