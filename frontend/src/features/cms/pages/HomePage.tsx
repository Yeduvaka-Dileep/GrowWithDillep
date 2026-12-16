import { QueryView } from '@/components/feedback'
import { AppHeading } from '@/components/ui'
import { useDocumentTitle, useNow } from '@/hooks'

import { HomeSectionRenderer } from '../components/home/HomeSectionRenderer'
import { useSiteConfig } from '../hooks/useSiteConfig'
import { useSiteViewer } from '../hooks/useSiteViewer'
import { sectionsFor } from '../utils'

/**
 * The homepage is entirely admin-defined, and personalised: each viewer sees the blocks scheduled
 * now for their audience and goals (e.g. the government-exam hero for SSC aspirants).
 */
export function HomePage() {
  const query = useSiteConfig()
  const viewer = useSiteViewer()
  const now = useNow()
  useDocumentTitle(query.data?.seo.title || query.data?.brand.tagline)
  return (
    <QueryView query={query}>
      {(config) => {
        const sections = sectionsFor(config.homepage, viewer, now)
        return (
          <>
            {sections.some((s) => s.type === 'hero') ? null : (
              <AppHeading level={1} look="h4" sx={visuallyHidden}>
                {config.brand.name}
              </AppHeading>
            )}
            {sections.map((section) => (
              <HomeSectionRenderer key={section.id} section={section} />
            ))}
          </>
        )
      }}
    </QueryView>
  )
}

const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const
