import { useParams } from 'react-router'

import { NotFoundView, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import { AppText, Stack } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { formatDate } from '@/lib/format'

import { useLegalPage } from '../hooks/useSiteConfig'

export function LegalPage() {
  const { slug } = useParams()
  const query = useLegalPage(slug)
  useDocumentTitle(query.data?.title)

  return (
    <PageContainer maxWidth="md">
      <QueryView
        query={query}
        loading={<PageSkeleton variant="list" count={3} />}
        notFound={<NotFoundView />}
      >
        {(page) => (
          <article>
            <PageHeader
              title={page.title}
              subtitle={`Last updated ${formatDate(page.updatedAt)}`}
            />
            <Stack spacing={3}>
              {page.sections.map((section) => (
                <section key={section.heading}>
                  <AppText variant="h6" component="h2" sx={{ mb: 1 }}>
                    {section.heading}
                  </AppText>
                  <AppText color="text.secondary">{section.body}</AppText>
                </section>
              ))}
            </Stack>
          </article>
        )}
      </QueryView>
    </PageContainer>
  )
}
