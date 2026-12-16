import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined'
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined'
import UpdateOutlinedIcon from '@mui/icons-material/UpdateOutlined'
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined'

import { Reveal } from '@/components/motion'
import { AppPaper, AppText, Box, Grid } from '@/components/ui'

import type { HighlightIcon, HighlightsSection } from '../../types'
import { SectionShell } from './SectionShell'

const ICONS: Record<HighlightIcon, typeof ShieldOutlinedIcon> = {
  shield: ShieldOutlinedIcon,
  timer: TimerOutlinedIcon,
  devices: DevicesOutlinedIcon,
  support: SupportAgentOutlinedIcon,
  certificate: WorkspacePremiumOutlinedIcon,
  update: UpdateOutlinedIcon,
}

export function HighlightsBlock({ section }: { section: HighlightsSection }) {
  return (
    <SectionShell id={section.id} title={section.heading} tinted>
      <Grid container spacing={3}>
        {section.items.map((item, i) => {
          const Icon = ICONS[item.icon]
          return (
            <Grid key={item.id} size={{ xs: 12, sm: 6, md: 3 }}>
              <Reveal delay={i * 100} sx={{ height: '100%' }}>
                <AppPaper variant="outlined" sx={{ p: 3, height: '100%' }}>
                  <Box
                    aria-hidden
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 2,
                      display: 'grid',
                      placeItems: 'center',
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      mb: 2,
                    }}
                  >
                    <Icon />
                  </Box>
                  <AppText variant="h6" component="h3" sx={{ mb: 1 }}>
                    {item.title}
                  </AppText>
                  <AppText variant="body2" color="text.secondary">
                    {item.body}
                  </AppText>
                </AppPaper>
              </Reveal>
            </Grid>
          )
        })}
      </Grid>
    </SectionShell>
  )
}
