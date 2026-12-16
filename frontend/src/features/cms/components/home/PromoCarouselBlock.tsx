import { Carousel } from '@/components/motion'
import { AppHeading, Box, Container } from '@/components/ui'

import type { PromoCarouselSection } from '../../types'
import { PromoSlideCard } from './PromoSlideCard'

export function PromoCarouselBlock({ section }: { section: PromoCarouselSection }) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <AppHeading level={2} look="h5" id={`${section.id}-title`} sx={{ mb: 2 }}>
        {section.heading}
      </AppHeading>
      <Box>
        <Carousel
          label={section.heading}
          autoplayMs={section.autoplaySec * 1000}
          slides={section.slides.map((slide, i) => ({
            key: slide.id,
            node: <PromoSlideCard slide={slide} eager={i === 0} />,
          }))}
        />
      </Box>
    </Container>
  )
}
