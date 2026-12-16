import { NotFoundView } from '@/components/feedback'

import { AdminPage } from '../components/layout/AdminPage'

/** Unknown path inside `/admin`. */
export function AdminNotFoundPage() {
  return (
    <AdminPage>
      <NotFoundView backTo="/admin" backLabel="Go to the dashboard" />
    </AdminPage>
  )
}
