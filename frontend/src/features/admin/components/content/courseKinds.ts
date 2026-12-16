import type { Permission } from '@/features/auth'
import type { Course } from '@/features/catalog'

/** The two admin modules built on courses: paid **Courses** and **Free resources**. */
export type CourseKind = 'paid' | 'free'

export type CourseKindConfig = {
  /** Admin list path; the editor is `${base}/new` and `${base}/:courseId`. */
  base: string
  visibility: Course['visibility']
  /** Who may open the module and change its items. */
  permission: Permission
  noun: string
  Noun: string
  plural: string
  /** "a course" / "a free resource". */
  article: string
}

export const COURSE_KIND: Record<CourseKind, CourseKindConfig> = {
  paid: {
    base: '/admin/courses',
    visibility: 'paid',
    permission: 'content.write',
    noun: 'course',
    Noun: 'Course',
    plural: 'Courses',
    article: 'a course',
  },
  free: {
    base: '/admin/free-resources',
    visibility: 'public',
    permission: 'resources.manage',
    noun: 'free resource',
    Noun: 'Free resource',
    plural: 'Free resources',
    article: 'a free resource',
  },
}

export function kindOf(course: Pick<Course, 'visibility'>): CourseKind {
  return course.visibility === 'public' ? 'free' : 'paid'
}
