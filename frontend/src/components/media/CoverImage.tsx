import type { ReactNode } from 'react'

import { Box, type SxProps, type Theme } from '@/components/ui'

export type CoverImageProps = {
  /** Image URL; when missing, a branded gradient placeholder is drawn. */
  src?: string | null
  /** Any stable string (an id): picks the gradient angle so placeholders differ. */
  seed: string
  /** Shown in the middle of the placeholder (usually an icon). */
  placeholder?: ReactNode
  aspectRatio?: string
  sx?: SxProps<Theme>
}

const angleFor = (seed: string) =>
  [...seed].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 7)

/**
 * Cover art for courses and library items. Images are decorative (the title is always shown as
 * text next to them), so `alt` is empty. Colours come from the theme, so it follows the brand
 * and dark mode.
 */
export function CoverImage({
  src,
  seed,
  placeholder,
  aspectRatio = '16 / 9',
  sx,
}: CoverImageProps) {
  const base: SxProps<Theme> = { aspectRatio, width: '100%', display: 'block', objectFit: 'cover' }
  if (src) {
    return (
      <Box
        component="img"
        src={src}
        alt=""
        loading="lazy"
        sx={[base, ...(Array.isArray(sx) ? sx : [sx])]}
      />
    )
  }
  const angle = angleFor(seed)
  return (
    <Box
      aria-hidden
      sx={[
        base,
        (theme) => {
          const palette = (theme.vars ?? theme).palette
          return {
            display: 'grid',
            placeItems: 'center',
            color: palette.primary.contrastText,
            fontSize: 56,
            background: `linear-gradient(${angle}deg, ${palette.primary.main}, ${palette.secondary.main})`,
          }
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {placeholder}
    </Box>
  )
}
