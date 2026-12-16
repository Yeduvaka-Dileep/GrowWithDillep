import { ContentListPage } from './ContentListPage'

/** `/admin/free-resources`: free notes, PDFs, videos and files (admin and co-admins). */
export function FreeResourcesPage() {
  return <ContentListPage kind="free" />
}
