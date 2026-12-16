import { Carousel, Reveal } from '@/components/motion'
import { Grid } from '@/components/ui'

import type { TestimonialsSection } from '../../types'
import { SectionShell } from './SectionShell'
import { TestimonialCard } from './TestimonialCard'

export function TestimonialsBlock({ section }: { section: TestimonialsSection }) {
  const items = section.items.filter((item) => item.visible)
  if (items.length === 0) return null
  return (
    <SectionShell id={section.id} title={section.heading}>
      {section.display === 'carousel' ? (
        <Carousel
          label={section.heading}
          perView={{ xs: 1, sm: 2, md: 3 }}
          autoplayMs={7000}
          slides={items.map((item) => ({ key: item.id, node: <TestimonialCard item={item} /> }))}
        />
      ) : (
        <Grid container spacing={3}>
          {items.map((item, i) => (
            <Grid key={item.id} size={{ xs: 12, md: 4 }}>
              <Reveal delay={i * 100} sx={{ height: '100%' }}>
                <TestimonialCard item={item} />
              </Reveal>
            </Grid>
          ))}
        </Grid>
      )}
    </SectionShell>
  )
}
