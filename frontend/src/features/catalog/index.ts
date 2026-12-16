/** Public API of the catalog feature (paid and free courses, their plans and prices). */
export { CourseGrid } from './components/CourseGrid'
export { LessonKindIcon } from './components/LessonKindIcon'
export { PriceTag } from './components/PriceTag'
export {
  useCategories,
  useCourse,
  useCoursesByIds,
  useFeaturedCourses,
  useFromPrices,
  usePriceDetails,
  usePricesDetails,
  useRecommendedCourses,
} from './hooks/useCatalog'
export { catalogRoutes } from './routes'
export {
  selectPriceDetails,
  selectResourceIndex,
  type PriceDetails,
} from './store/catalogSelectors'
export {
  selectCategories,
  selectCourses,
  selectProducts,
  selectSections,
} from './store/catalogSlice'
export type {
  Category,
  Course,
  CourseModule,
  CourseStatus,
  CourseType,
  CourseVisibility,
  Lesson,
  LessonFile,
  LessonKind,
  Level,
  Price,
  Product,
  ProductKind,
  Section,
} from './types'
export {
  COURSE_STATUS_LABEL,
  courseRef,
  courseLessons,
  courseStats,
  courseTarget,
  courseType,
  isFreeCourse,
  LESSON_KIND_LABEL,
  LEVEL_LABEL,
  productsUnlocking,
  recommendCourses,
  resourceCounts,
  sectionRef,
  validityLabel,
} from './utils'
