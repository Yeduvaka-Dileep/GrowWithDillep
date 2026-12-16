import { AppButton, AppHeading, AppText, Box, Container, Stack } from '@/components/ui'

import type { CtaSection } from '../../types'

export function CtaBlock({ section }: { section: CtaSection }) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Box
        component="section"
        aria-labelledby={`${section.id}-title`}
        sx={(theme) => {
          const palette = (theme.vars ?? theme).palette
          return {
            borderRadius: 4,
            px: { xs: 3, md: 6 },
            py: { xs: 4, md: 6 },
            color: palette.primary.contrastText,
            background: `linear-gradient(120deg, ${palette.primary.main}, ${palette.secondary.main})`,
          }
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={3}
          sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
        >
          <Box sx={{ maxWidth: 640 }}>
            <AppHeading level={2} look="h4" id={`${section.id}-title`} sx={{ mb: 1 }}>
              {section.heading}
            </AppHeading>
            <AppText sx={{ opacity: 0.9 }}>{section.body}</AppText>
          </Box>
          <AppButton
            to={section.cta.to}
            size="large"
            variant="contained"
            sx={{
              bgcolor: 'background.paper',
              color: 'primary.main',
              '&:hover': { bgcolor: 'background.default' },
              flexShrink: 0,
            }}
          >
            {section.cta.label}
          </AppButton>
        </Stack>
      </Box>
    </Container>
  )
}
