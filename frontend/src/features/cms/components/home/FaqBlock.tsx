import { AppAccordion, AppText, Box } from '@/components/ui'

import type { FaqSection } from '../../types'
import { SectionShell } from './SectionShell'

export function FaqBlock({ section }: { section: FaqSection }) {
  if (section.items.length === 0) return null
  return (
    <SectionShell id={section.id} title={section.heading}>
      <Box sx={{ maxWidth: 840 }}>
        {section.items.map((item) => (
          <AppAccordion
            key={item.id}
            title={
              <AppText component="h3" variant="subtitle1">
                {item.question}
              </AppText>
            }
            disableGutters
          >
            <AppText color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
              {item.answer}
            </AppText>
          </AppAccordion>
        ))}
      </Box>
    </SectionShell>
  )
}
