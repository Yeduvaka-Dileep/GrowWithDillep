import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import { AppIconButton, Box, Stack } from '@/components/ui'
import { useReducedMotion } from '@/hooks'

export type CarouselProps = {
  /** Names the carousel for screen readers ("Offers"). */
  label: string
  slides: readonly { key: string; node: ReactNode }[]
  /** Slides visible at once per breakpoint (default: 1). */
  perView?: { xs?: number; sm?: number; md?: number; lg?: number }
  /** Milliseconds per slide; 0 = no autoplay. Never autoplays for reduced-motion users. */
  autoplayMs?: number
}

/**
 * Swipeable carousel built on CSS scroll-snap (no library). Arrows, dots and keyboard work;
 * autoplay pauses while the pointer or focus is inside and when the tab is hidden. It only scrolls
 * sideways inside its own track: never vertically, and never wider than its container.
 */
export function Carousel({ label, slides, perView = {}, autoplayMs = 0 }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [hovering, setHovering] = useState(false)
  const reduced = useReducedMotion()
  const count = slides.length
  const canAutoplay = autoplayMs > 0 && !reduced && count > 1

  const goTo = useCallback(
    (next: number) => {
      const track = trackRef.current
      const target = ((next % count) + count) % count
      const slide = track?.children[target] as HTMLElement | undefined
      if (track && slide && typeof track.scrollTo === 'function') {
        track.scrollTo({
          left: slide.offsetLeft - track.offsetLeft,
          behavior: reduced ? 'auto' : 'smooth',
        })
      }
      setIndex(target)
    },
    [count, reduced],
  )

  useEffect(() => {
    if (!canAutoplay || hovering) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') goTo(index + 1)
    }, autoplayMs)
    return () => clearInterval(timer)
  }, [canAutoplay, hovering, autoplayMs, goTo, index])

  const onScroll = () => {
    const track = trackRef.current
    const first = track?.children[0] as HTMLElement | undefined
    if (!track || !first || first.offsetWidth === 0) return
    setIndex(Math.min(count - 1, Math.round(track.scrollLeft / first.offsetWidth)))
  }

  const basis = (n = 1) => `calc((100% - ${(n - 1) * 16}px) / ${n})`

  return (
    <Box
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') goTo(index + 1)
        if (event.key === 'ArrowLeft') goTo(index - 1)
      }}
      sx={{ position: 'relative', minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}
    >
      <Box
        ref={trackRef}
        onScroll={onScroll}
        sx={{
          display: 'flex',
          gap: 2,
          overflowX: 'auto',
          overflowY: 'hidden',
          // Room for card shadows, which the track would otherwise clip.
          py: 0.5,
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
          overscrollBehaviorX: 'contain',
        }}
      >
        {slides.map((slide, i) => (
          <Box
            key={slide.key}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            sx={{
              flex: {
                xs: `0 0 ${basis(perView.xs)}`,
                sm: `0 0 ${basis(perView.sm ?? perView.xs)}`,
                md: `0 0 ${basis(perView.md ?? perView.sm ?? perView.xs)}`,
                lg: `0 0 ${basis(perView.lg ?? perView.md ?? perView.sm ?? perView.xs)}`,
              },
              scrollSnapAlign: 'start',
              minWidth: 0,
            }}
          >
            {slide.node}
          </Box>
        ))}
      </Box>
      {count > 1 ? (
        <Stack
          direction="row"
          sx={{ mt: 2, alignItems: 'center', justifyContent: 'center', gap: 1 }}
        >
          <AppIconButton aria-label="Previous slide" size="small" onClick={() => goTo(index - 1)}>
            <ChevronLeftIcon />
          </AppIconButton>
          <Stack direction="row" sx={{ gap: 0.5 }}>
            {slides.map((slide, i) => (
              <Box
                key={slide.key}
                component="button"
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => goTo(i)}
                sx={(theme) => ({
                  border: 0,
                  p: 0,
                  cursor: 'pointer',
                  height: theme.spacing(1),
                  width: theme.spacing(i === index ? 3 : 1),
                  borderRadius: 1,
                  bgcolor: i === index ? 'primary.main' : 'action.disabled',
                  transition: theme.transitions.create(['width', 'background-color']),
                  // Bigger touch target without a bigger dot.
                  outlineOffset: 4,
                  position: 'relative',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: theme.spacing(-1.5, -0.5),
                  },
                })}
              />
            ))}
          </Stack>
          <AppIconButton aria-label="Next slide" size="small" onClick={() => goTo(index + 1)}>
            <ChevronRightIcon />
          </AppIconButton>
        </Stack>
      ) : null}
    </Box>
  )
}
