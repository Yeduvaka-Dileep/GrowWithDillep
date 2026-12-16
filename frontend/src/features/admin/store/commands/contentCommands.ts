import type { Course, CourseStatus, Product } from '@/features/catalog'
import { hasPermission } from '@/features/auth'
import { isEntitlementActive, type Entitlement } from '@/features/library'

import type { PlanDraft } from '../../components/content/planSchema'
import { adminCommand, CommandError, type CommandContext } from './adminCommand'

/** What the course editor sends. Stats and the tree path are set by the server. */
export type CourseDraft = Omit<
  Course,
  | 'id'
  | 'path'
  | 'sectionId'
  | 'rating'
  | 'ratingCount'
  | 'learnersCount'
  | 'publishedAt'
  | 'updatedAt'
> & {
  id: string | null
  /** Plans (prices) of a paid course; ignored for free courses. */
  plans: PlanDraft[]
}

/** The product that sells a course (one per paid course), if any. */
export function productForCourse(products: readonly Product[], courseId: string) {
  return products.find((p) => p.kind === 'course' && p.resourceIds.includes(courseId)) ?? null
}

/**
 * Free resources (free courses) are managed only by the admin and co-admins (`resources.manage`);
 * paid courses by anyone with `content.write`. The server checks this too.
 */
function assertCanManage(visibility: Course['visibility'], actor: CommandContext['actor']) {
  if (visibility === 'public' && !hasPermission(actor, 'resources.manage')) {
    throw new CommandError('Only the admin and co-admins can manage free resources.')
  }
}

/** `POST /admin/courses` or `PUT /admin/courses/:id`: the course and its plans together. */
export const saveCourse = adminCommand(
  'saveCourse',
  'content.write',
  async (draft: CourseDraft, { actor, api }): Promise<Course> => {
    assertCanManage(draft.visibility, actor)
    const { id, ...body } = draft
    const saved = id
      ? await api.put<{ course: Course }>(`/admin/courses/${encodeURIComponent(id)}`, body)
      : await api.post<{ course: Course }>('/admin/courses', body)
    return saved.course
  },
)

/** Publish, unpublish (draft) or disable (archived). */
export const setCourseStatus = adminCommand(
  'setCourseStatus',
  'content.write',
  ({ id, status }: { id: string; status: CourseStatus }, { api }) =>
    api.patch<Course>(`/admin/courses/${encodeURIComponent(id)}/status`, { status }),
)

/** Learners who can currently open the course (directly, not through a pass). */
export function activeLearnerCount(
  courseId: string,
  entitlements: readonly Entitlement[],
  now: number,
): number {
  return entitlements.filter((e) => e.resource.id === courseId && isEntitlementActive(e, now))
    .length
}

/** Deletes the course; its product goes off sale. */
export const deleteCourse = adminCommand(
  'deleteCourse',
  'content.write',
  async ({ id }: { id: string }, { api }) => {
    await api.delete(`/admin/courses/${encodeURIComponent(id)}`)
  },
)
