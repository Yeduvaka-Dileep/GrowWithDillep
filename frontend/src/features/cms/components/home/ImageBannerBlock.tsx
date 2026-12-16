import { Reveal } from '@/components/motion'
import { AppButton, AppHeading, AppText, Box, Container, Stack } from '@/components/ui'

import type { ImageBannerSection } from '../../types'
import { SiteImg } from '../media/SiteImg'

/** A wide picture with text over a dark fade, or a coloured band when there is no picture. */
export function ImageBannerBlock({ section }: { section: ImageBannerSection }) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Reveal>
        <Box
          component="section"
          aria-labelledby={`${section.id}-title`}
          sx={(theme) => {
            const palette = (theme.vars ?? theme).palette
            return {
              position: 'relative',
              borderRadius: 4,
              overflow: 'hidden',
              color: palette.common.white,
              minHeight: { xs: 240, md: 320 },
              display: 'flex',
              alignItems: 'flex-end',
              background: `linear-gradient(120deg, ${palette.secondary.dark}, ${palette.primary.main})`,
            }
          }}
        >
          {section.image ? (
            <SiteImg
              image={section.image}
              sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            />
          ) : null}
          <Stack
            spacing={2}
            sx={(theme) => ({
              position: 'relative',
              width: '100%',
              p: { xs: 3, md: 5 },
              background: section.image
                ? `linear-gradient(to top, ${(theme.vars ?? theme).palette.common.black}cc, transparent)`
                : undefined,
            })}
          >
            <AppHeading level={2} look="h4" id={`${section.id}-title`}>
              {section.heading}
            </AppHeading>
            {section.body ? <AppText sx={{ maxWidth: 640 }}>{section.body}</AppText> : null}
            {section.cta ? (
              <AppButton
                to={section.cta.to}
                variant="contained"
                sx={{
                  alignSelf: 'flex-start',
                  bgcolor: 'background.paper',
                  color: 'text.primary',
                  '&:hover': { bgcolor: 'background.default' },
                }}
              >
                {section.cta.label}
              </AppButton>
            ) : null}
          </Stack>
        </Box>
      </Reveal>
    </Container>
  )
}
