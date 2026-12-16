import { NotFoundView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'
import { useDocumentTitle } from '@/hooks'

export function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <PageContainer>
      <NotFoundView />
    </PageContainer>
  )
}
