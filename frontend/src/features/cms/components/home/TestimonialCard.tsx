import FormatQuoteIcon from '@mui/icons-material/FormatQuote'
import StarIcon from '@mui/icons-material/Star'
import StarBorderIcon from '@mui/icons-material/StarBorder'

import { AppAvatar, AppCard, AppText, Box, CardContent, Stack } from '@/components/ui'

import type { Testimonial } from '../../types'

export function TestimonialCard({ item }: { item: Testimonial }) {
  const stars = Math.max(0, Math.min(5, Math.round(item.rating)))
  return (
    <AppCard component="figure" sx={{ m: 0, height: '100%' }}>
      <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <FormatQuoteIcon color="primary" aria-hidden sx={{ fontSize: 36 }} />
          {stars > 0 ? (
            <Box
              role="img"
              aria-label={`${stars} out of 5 stars`}
              sx={{ color: 'warning.main', display: 'flex' }}
            >
              {Array.from({ length: 5 }, (_, i) =>
                i < stars ? (
                  <StarIcon key={i} fontSize="small" />
                ) : (
                  <StarBorderIcon key={i} fontSize="small" />
                ),
              )}
            </Box>
          ) : null}
        </Stack>
        <AppText component="blockquote" sx={{ m: 0, flexGrow: 1 }}>
          {item.quote}
        </AppText>
        <Stack component="figcaption" direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <AppAvatar
            name={item.name}
            src={item.photo?.url}
            alt={item.photo ? item.name : undefined}
            sx={{ bgcolor: 'secondary.main' }}
          />
          <div>
            <AppText variant="subtitle2">{item.name}</AppText>
            <AppText variant="body2" color="text.secondary">
              {item.role}
            </AppText>
          </div>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
