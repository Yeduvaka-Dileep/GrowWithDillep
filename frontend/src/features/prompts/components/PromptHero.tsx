import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'

import { CountUp } from '@/components/motion'
import { AppHeading, AppSearchField, AppText, Box, Stack } from '@/components/ui'

export type PromptHeroProps = {
  search: string
  onSearchChange: (value: string) => void
  stats: { prompts: number; categories: number; uses: number }
}

const number = (n: number) => Math.round(n).toLocaleString('en-IN')

/** The Prompt studio banner: title, live numbers and the big search box. */
export function PromptHero({ search, onSearchChange, stats }: PromptHeroProps) {
  const items = [
    { key: 'prompts', label: 'free prompts', value: stats.prompts },
    { key: 'categories', label: 'categories', value: stats.categories },
    { key: 'uses', label: 'times used', value: stats.uses },
  ]
  return (
    <Box
      component="section"
      aria-labelledby="prompt-studio-title"
      sx={(theme) => {
        const palette = (theme.vars ?? theme).palette
        return {
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          px: { xs: 2.5, sm: 4, md: 6 },
          py: { xs: 4, md: 6 },
          mb: 4,
          color: palette.primary.contrastText,
          background: `linear-gradient(125deg, ${palette.primary.dark}, ${palette.primary.main} 45%, ${palette.secondary.main})`,
        }
      }}
    >
      <Stack spacing={2.5} sx={{ position: 'relative', maxWidth: 760 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <AutoAwesomeIcon aria-hidden />
          <AppText variant="overline" sx={{ letterSpacing: '0.12em' }}>
            Free for every learner
          </AppText>
        </Stack>
        <AppHeading level={1} look="h3" id="prompt-studio-title">
          Prompt studio
        </AppHeading>
        <AppText variant="h6" component="p" sx={{ fontWeight: 400, opacity: 0.92 }}>
          Ready-to-use AI prompts for study plans, notes, interviews, writing and code. Fill in the
          blanks, copy in one tap and paste into ChatGPT, Claude or Gemini.
        </AppText>
        <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, p: 0.5, maxWidth: 560 }}>
          <AppSearchField
            fullWidth
            label="Search prompts"
            placeholder="Try “interview”, “notes” or “python”"
            value={search}
            onChange={onSearchChange}
          />
        </Box>
        <Stack direction="row" sx={{ gap: { xs: 3, sm: 5 }, flexWrap: 'wrap' }}>
          {items.map((item) => (
            <div key={item.key}>
              <AppText variant="h4" component="p" sx={{ fontWeight: 800 }}>
                <CountUp value={item.value} format={number} />
              </AppText>
              <AppText variant="body2" sx={{ opacity: 0.85 }}>
                {item.label}
              </AppText>
            </div>
          ))}
        </Stack>
      </Stack>
      <AutoAwesomeIcon
        aria-hidden
        sx={{
          position: 'absolute',
          right: { xs: -24, md: 32 },
          bottom: { xs: -24, md: 24 },
          fontSize: { xs: 140, md: 220 },
          opacity: 0.12,
          '@media (prefers-reduced-motion: no-preference)': {
            animation: 'promptSpark 6s ease-in-out infinite',
          },
          '@keyframes promptSpark': {
            '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
            '50%': { transform: 'rotate(12deg) scale(1.08)' },
          },
        }}
      />
    </Box>
  )
}
