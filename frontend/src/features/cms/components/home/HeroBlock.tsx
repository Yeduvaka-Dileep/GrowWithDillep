import { keyframes } from '@emotion/react'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { AppButton, AppHeading, AppText, Box, Container, Stack } from '@/components/ui'
import { useReducedMotion } from '@/hooks'

import type { HeroSection } from '../../types'
import { HeroIconView } from './heroIcons'
import { HeroPortrait } from './HeroPortrait'
import { HeroStats } from './HeroStats'

const rise = keyframes({
  from: { opacity: 0, transform: 'translateY(16px)' },
  to: { opacity: 1, transform: 'none' },
})

const CTA_SX = { justifyContent: 'space-between', minWidth: { sm: 300 }, py: 1.5, px: 3 }

/**
 * The page's main heading: text and buttons on the left, the picture on a brand-colour shape on the
 * right, the numbers in a card across the foot, and a soft wave under it all. Text rises in on load.
 */
export function HeroBlock({ section }: { section: HeroSection }) {
  const reduced = useReducedMotion()
  const enter = (step: number) =>
    reduced ? undefined : { animation: `${rise} 600ms ${step * 90}ms ease-out both` }
  return (
    <Box
      component="section"
      aria-labelledby={`${section.id}-title`}
      sx={(theme) => {
        const palette = (theme.vars ?? theme).palette
        return {
          position: 'relative',
          isolation: 'isolate',
          overflow: 'hidden',
          pt: { xs: 5, md: 8 },
          pb: { xs: 7, md: 9 },
          background: `radial-gradient(60% 60% at 85% 30%, ${palette.action.selected}, transparent), linear-gradient(180deg, ${palette.action.hover}, transparent 70%)`,
        }
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          display: 'grid',
          columnGap: 6,
          alignItems: 'center',
          gridTemplateColumns: { xs: '1fr', md: section.image ? '1fr 1fr' : '1fr' },
        }}
      >
        <Stack spacing={3} sx={{ maxWidth: 640, py: { md: 4 } }}>
          {section.eyebrow ? (
            <AppText variant="overline" color="primary" sx={{ fontWeight: 700, ...enter(0) }}>
              {section.eyebrow}
            </AppText>
          ) : null}
          <AppHeading
            level={1}
            look="h1"
            id={`${section.id}-title`}
            sx={{
              fontWeight: 900,
              lineHeight: 1.05,
              ...enter(1),
            }}
          >
            {section.heading}
            {section.highlight ? (
              <>
                {' '}
                <Box component="span" sx={{ display: 'block', color: 'primary.main' }}>
                  {section.highlight}
                </Box>
              </>
            ) : null}
          </AppHeading>
          <AppText
            variant="h6"
            component="p"
            color="text.secondary"
            sx={{ fontWeight: 400, maxWidth: 520, ...enter(2) }}
          >
            {section.subheading}
          </AppText>
          <Stack spacing={1.5} sx={{ alignItems: { sm: 'flex-start' }, ...enter(3) }}>
            <AppButton
              variant="contained"
              size="large"
              to={section.primaryCta.to}
              startIcon={<HeroIconView icon={section.primaryIcon} />}
              endIcon={<ArrowForwardIcon />}
              sx={CTA_SX}
            >
              {section.primaryCta.label}
            </AppButton>
            {section.secondaryCta ? (
              <AppButton
                variant="outlined"
                size="large"
                to={section.secondaryCta.to}
                startIcon={<HeroIconView icon={section.secondaryIcon} />}
                endIcon={<ArrowForwardIcon />}
                sx={{ ...CTA_SX, bgcolor: 'background.paper', borderWidth: 2 }}
              >
                {section.secondaryCta.label}
              </AppButton>
            ) : null}
          </Stack>
        </Stack>
        {section.image ? (
          <HeroPortrait image={section.image} sx={{ order: { xs: -1, md: 0 }, ...enter(2) }} />
        ) : null}
        {section.stats.length > 0 ? (
          <Box
            sx={{ gridColumn: '1 / -1', mt: { xs: 4, md: section.image ? -6 : 5 }, ...enter(4) }}
          >
            <HeroStats stats={section.stats} />
          </Box>
        ) : null}
      </Container>
      <Box
        component="svg"
        aria-hidden
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        sx={{
          position: 'absolute',
          insetInline: 0,
          bottom: 0,
          width: '100%',
          height: { xs: 32, md: 56 },
          color: 'primary.main',
          zIndex: -1,
        }}
      >
        <path
          fill="currentColor"
          fillOpacity={0.85}
          d="M0 48C240 16 480 8 720 28s480 44 720 12v40H0Z"
        />
      </Box>
    </Box>
  )
}
