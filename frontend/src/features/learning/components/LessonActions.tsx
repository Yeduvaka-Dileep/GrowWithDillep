import BookmarkAddedOutlinedIcon from '@mui/icons-material/BookmarkAddedOutlined'
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined'
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'

import { AppAlert, AppButton, Stack } from '@/components/ui'

import type { LessonPolicy } from '../types'

export type LessonActionsProps = {
  policy: LessonPolicy
  isSaved: boolean
  onDownload: () => void
  onPrint: () => void
  onToggleSave: () => void
}

/**
 * What can be done with the open lesson: free courses → download to the device and print;
 * paid courses → save to the account (opens only here, only while access lasts).
 */
export function LessonActions({
  policy,
  isSaved,
  onDownload,
  onPrint,
  onToggleSave,
}: LessonActionsProps) {
  return (
    <Stack spacing={1.5} sx={{ displayPrint: 'none' }}>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {policy.canDownload ? (
          <AppButton variant="contained" startIcon={<DownloadOutlinedIcon />} onClick={onDownload}>
            Download
          </AppButton>
        ) : null}
        {policy.canPrint ? (
          <AppButton variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={onPrint}>
            Print
          </AppButton>
        ) : null}
        {policy.canSaveToAccount ? (
          <AppButton
            variant={isSaved ? 'contained' : 'outlined'}
            startIcon={isSaved ? <BookmarkAddedOutlinedIcon /> : <CloudDownloadOutlinedIcon />}
            aria-pressed={isSaved}
            onClick={onToggleSave}
          >
            {isSaved ? 'Saved in my account' : 'Save to my account'}
          </AppButton>
        ) : null}
      </Stack>
      {policy.isProtected ? (
        <AppAlert severity="info">
          Paid course content opens only in your account: it cannot be downloaded to your device or
          printed, and it locks when your access ends.
        </AppAlert>
      ) : null}
    </Stack>
  )
}
