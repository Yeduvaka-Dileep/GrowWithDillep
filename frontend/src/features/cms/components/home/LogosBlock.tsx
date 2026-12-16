import { Marquee } from '@/components/motion'
import { AppText } from '@/components/ui'

import type { LogosSection } from '../../types'
import { SiteImg } from '../media/SiteImg'
import { SectionShell } from './SectionShell'

export function LogosBlock({ section }: { section: LogosSection }) {
  if (section.items.length === 0) return null
  return (
    <SectionShell id={section.id} title={section.heading}>
      <Marquee
        aria-label={section.heading}
        items={section.items.map((item) => ({
          key: item.id,
          node: item.image ? (
            <SiteImg
              image={{ url: item.image.url, alt: item.image.alt || item.name }}
              sx={{ height: 40, width: 'auto' }}
            />
          ) : (
            <AppText
              variant="h6"
              component="span"
              color="text.secondary"
              sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}
            >
              {item.name}
            </AppText>
          ),
        }))}
      />
    </SectionShell>
  )
}
