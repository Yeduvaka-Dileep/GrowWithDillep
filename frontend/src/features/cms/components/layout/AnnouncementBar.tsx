import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined'
import CloseIcon from '@mui/icons-material/Close'
import { useState } from 'react'

import { AppIconButton, AppLink, AppText, Box, Stack } from '@/components/ui'

import type { Announcement } from '../../types'

const storageKey = (id: string) => `announcement_dismissed_${id}`

/** Admin-controlled strip above the header. Dismissal is remembered for the browser session. */
export function AnnouncementBar({ announcement }: { announcement: Announcement }) {
  const [isDismissed, setDismissed] = useState(
    () => sessionStorage.getItem(storageKey(announcement.id)) === '1',
  )
  if (!announcement.enabled || isDismissed) return null

  const dismiss = () => {
    sessionStorage.setItem(storageKey(announcement.id), '1')
    setDismissed(true)
  }

  return (
    <Box
      component="section"
      aria-label="Announcement"
      sx={{
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        px: { xs: 1, sm: 2 },
        py: 0.5,
        displayPrint: 'none',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'center' }}>
        <CampaignOutlinedIcon
          fontSize="small"
          aria-hidden
          sx={{ display: { xs: 'none', sm: 'block' } }}
        />
        <AppText variant="body2" sx={{ textAlign: 'center' }}>
          {announcement.message}{' '}
          {announcement.link ? (
            <AppLink
              to={announcement.link.to}
              color="inherit"
              underline="always"
              sx={{ fontWeight: 600 }}
            >
              {announcement.link.label}
            </AppLink>
          ) : null}
        </AppText>
        <AppIconButton
          aria-label="Dismiss announcement"
          size="small"
          color="inherit"
          onClick={dismiss}
          hideTooltip
        >
          <CloseIcon fontSize="small" />
        </AppIconButton>
      </Stack>
    </Box>
  )
}
