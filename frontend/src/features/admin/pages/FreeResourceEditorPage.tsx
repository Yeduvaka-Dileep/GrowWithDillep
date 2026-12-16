import { CourseEditorPage } from './CourseEditorPage'

/** `/admin/free-resources/new` and `/admin/free-resources/:courseId` (admin and co-admins). */
export function FreeResourceEditorPage() {
  return <CourseEditorPage kind="free" />
}
