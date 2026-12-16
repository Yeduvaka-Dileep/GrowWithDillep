import { AppButton, AppChip, AppHeading, AppText, Box, Stack } from '@/components/ui'
import { PriceTag, useCoursesByIds, useFromPrices } from '@/features/catalog'

import type { PromoSlide } from '../../types'
import { SiteImg } from '../media/SiteImg'
import { Countdown } from './Countdown'

/** One promotion: gradient band in the slide's tone, optional picture, live price and countdown. */
export function PromoSlideCard({ slide, eager }: { slide: PromoSlide; eager: boolean }) {
  const course = useCoursesByIds(slide.courseId ? [slide.courseId] : []).data?.[0]
  const fromPrice = useFromPrices()
  const price = course ? fromPrice(course) : undefined
  return (
    <Box
      sx={(theme) => {
        const palette = (theme.vars ?? theme).palette
        const background = {
          primary: `linear-gradient(120deg, ${palette.primary.dark}, ${palette.primary.main})`,
          secondary: `linear-gradient(120deg, ${palette.secondary.dark}, ${palette.secondary.main})`,
          dark: `linear-gradient(120deg, ${palette.grey[900]}, ${palette.grey[800]})`,
        }[slide.tone]
        return {
          height: '100%',
          borderRadius: 4,
          overflow: 'hidden',
          color: palette.common.white,
          background,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: slide.image ? '3fr 2fr' : '1fr' },
        }
      }}
    >
      <Stack spacing={2} sx={{ p: { xs: 3, md: 5 }, justifyContent: 'center' }}>
        {slide.badge ? (
          <AppChip
            label={slide.badge}
            size="small"
            sx={{
              alignSelf: 'flex-start',
              bgcolor: 'warning.main',
              color: 'warning.contrastText',
              fontWeight: 700,
            }}
          />
        ) : null}
        <AppHeading level={3} look="h4">
          {slide.title}
        </AppHeading>
        {slide.body ? <AppText sx={{ opacity: 0.9 }}>{slide.body}</AppText> : null}
        {price ? (
          <Box sx={{ '& *': { color: 'inherit !important' } }}>
            <PriceTag
              amountPaise={price.amountPaise}
              compareAtPaise={price.compareAtPaise}
              prefix="From"
              size="large"
            />
          </Box>
        ) : null}
        {slide.showCountdown && slide.endsAt ? <Countdown endsAt={slide.endsAt} /> : null}
        <AppButton
          to={slide.cta.to}
          variant="contained"
          size="large"
          sx={{
            alignSelf: 'flex-start',
            bgcolor: 'background.paper',
            color: 'text.primary',
            '&:hover': { bgcolor: 'background.default' },
          }}
        >
          {slide.cta.label}
        </AppButton>
      </Stack>
      {slide.image ? (
        <SiteImg
          image={slide.image}
          eager={eager}
          sx={{
            width: '100%',
            height: '100%',
            minHeight: 200,
            maxHeight: { xs: 220, md: 'none' },
            order: { xs: -1, md: 0 },
          }}
        />
      ) : null}
    </Box>
  )
}
