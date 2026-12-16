import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { useRef, type ReactNode } from 'react'

import { AppText, Box, Stack } from '@/components/ui'

import { useContentProtection } from '../hooks/useContentProtection'

export type ProtectedFrameProps = {
  /** Paid content: watermark, no copy / right-click / print. Free content renders as-is. */
  isProtected: boolean
  /**
   * Drawn across the content: the viewer's email, phone and the time. `null` = none (YouTube does
   * not allow anything on top of its player).
   */
  watermark: string | null
  children: ReactNode
}

const WATERMARK_ROWS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6']

/**
 * Wraps lesson content. For paid courses it adds a tiled watermark with the viewer's identity, turns
 * off selection, copy, drag and the context menu, and replaces the content with a notice when the
 * page is printed.
 */
export function ProtectedFrame({ isProtected, watermark, children }: ProtectedFrameProps) {
  const ref = useRef<HTMLDivElement>(null)
  useContentProtection(ref, isProtected)
  if (!isProtected) return <Box>{children}</Box>
  return (
    <>
      <Box
        ref={ref}
        data-protected="true"
        sx={{
          position: 'relative',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
          '@media print': { display: 'none' },
        }}
      >
        {children}
        {watermark === null ? null : (
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-around',
            }}
          >
            {WATERMARK_ROWS.map((row, index) => (
              <AppText
                key={row}
                variant="caption"
                sx={{
                  whiteSpace: 'nowrap',
                  transform: 'rotate(-18deg)',
                  opacity: 0.14,
                  fontWeight: 700,
                  color: 'text.primary',
                  ml: index % 2 === 0 ? -4 : 4,
                }}
              >
                {`${watermark}   •   ${watermark}   •   ${watermark}`}
              </AppText>
            ))}
          </Box>
        )}
      </Box>
      <Stack
        spacing={1}
        sx={{ display: 'none', '@media print': { display: 'flex' }, alignItems: 'center', p: 4 }}
      >
        <LockOutlinedIcon aria-hidden />
        <AppText variant="h6">Printing is turned off for paid courses</AppText>
        <AppText variant="body2">Open the lesson in your account to view it.</AppText>
      </Stack>
    </>
  )
}
