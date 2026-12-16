import { Box, type SxProps, type Theme } from '@/components/ui'

import type { SiteImage } from '../../types'

export type SiteImgProps = {
  image: SiteImage
  /** The hero and the first slide load at once; everything else lazily. */
  eager?: boolean
  sx?: SxProps<Theme>
}

/** An admin-chosen image with its alt text (empty alt = decorative). */
export function SiteImg({ image, eager = false, sx }: SiteImgProps) {
  return (
    <Box
      component="img"
      src={image.url}
      alt={image.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      sx={[
        { display: 'block', maxWidth: '100%', height: 'auto', objectFit: 'cover' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
