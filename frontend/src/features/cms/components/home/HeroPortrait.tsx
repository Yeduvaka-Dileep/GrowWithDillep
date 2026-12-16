import { Box, type SxProps, type Theme } from '@/components/ui'

import type { SiteImage } from '../../types'
import { SiteImg } from '../media/SiteImg'

/** The hero picture standing on a soft brand-colour shape, with three small accent strokes. */
export function HeroPortrait({ image, sx }: { image: SiteImage; sx?: SxProps<Theme> }) {
  return (
    <Box
      sx={[
        {
          position: 'relative',
          alignSelf: 'end',
          display: 'flex',
          justifyContent: 'center',
          minHeight: { xs: 260, md: 420 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        aria-hidden
        sx={(theme) => {
          const palette = (theme.vars ?? theme).palette
          return {
            position: 'absolute',
            insetInline: '6%',
            top: '18%',
            bottom: 0,
            borderRadius: '58% 42% 46% 54% / 48% 40% 60% 52%',
            background: `linear-gradient(160deg, ${palette.secondary.light}, ${palette.primary.main})`,
            opacity: 0.85,
          }
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: '4%',
          right: '8%',
          width: 44,
          height: 44,
          '& span': {
            position: 'absolute',
            height: 5,
            borderRadius: 1,
            bgcolor: 'primary.main',
          },
        }}
      >
        <Box component="span" sx={{ width: 26, top: 6, left: 0, transform: 'rotate(-60deg)' }} />
        <Box component="span" sx={{ width: 30, top: 18, left: 10, transform: 'rotate(-30deg)' }} />
        <Box component="span" sx={{ width: 26, top: 34, left: 16, transform: 'rotate(-8deg)' }} />
      </Box>
      <SiteImg
        image={image}
        eager
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 520,
          maxHeight: { xs: 360, md: 560 },
          objectFit: 'contain',
          objectPosition: 'bottom',
        }}
      />
    </Box>
  )
}
