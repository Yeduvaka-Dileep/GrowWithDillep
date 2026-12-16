import { useState } from 'react'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppSelect, Stack } from '@/components/ui'
import { useLegalPages } from '@/features/cms'

import { LegalPageForm } from './LegalPageForm'

/** Pick a legal page to edit. */
export function LegalPagesPanel() {
  const query = useLegalPages()
  const [slug, setSlug] = useState<string | null>(null)
  return (
    <QueryView
      query={query}
      loading={<PageSkeleton variant="detail" />}
      isEmpty={(pages) => pages.length === 0}
    >
      {(pages) => {
        const page = pages.find((p) => p.slug === slug) ?? pages[0]!
        return (
          <Stack spacing={2}>
            <AppSelect
              size="small"
              label="Page"
              value={page.slug}
              options={pages.map((p) => ({ value: p.slug, label: p.title }))}
              onChange={setSlug}
              sx={{ maxWidth: 360 }}
            />
            <LegalPageForm key={page.slug} page={page} />
          </Stack>
        )
      }}
    </QueryView>
  )
}
