import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined'

import { AppText, Stack } from '@/components/ui'
import { useNow } from '@/hooks'

import { timeLeft } from '../../utils'

/** "Offer ends in 4d 23h 10m" — updates every minute; nothing once the offer has ended. */
export function Countdown({ endsAt }: { endsAt: string }) {
  const now = useNow()
  const left = timeLeft(endsAt, now)
  if (!left) return null
  const parts = [left.days ? `${left.days}d` : null, `${left.hours}h`, `${left.minutes}m`]
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      <TimerOutlinedIcon fontSize="small" aria-hidden />
      <AppText variant="subtitle2" component="p">
        Offer ends in {parts.filter(Boolean).join(' ')}
      </AppText>
    </Stack>
  )
}
