import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined'

import {
  AppButton,
  AppCard,
  AppChip,
  AppText,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  notify,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { formatDate } from '@/lib/format'
import { toErrorMessage } from '@/lib/errors'

import { useDevices, useSignOutOtherDevices } from '../hooks/useDevices'

/** Where the account is signed in, and "log out of all other devices". */
export function DevicesCard() {
  const { user } = useAuth()
  const devices = useDevices(Boolean(user))
  const signOutOthers = useSignOutOtherDevices()
  if (!user) return null
  const sessions = devices.data ?? []
  const others = sessions.filter((s) => !s.isCurrent)

  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
          Where you are logged in
        </AppText>
        <AppText variant="body2" color="text.secondary">
          Your account can be used on up to 2 devices. Log out of devices you do not recognise.
        </AppText>
        <List aria-label="Logged-in devices">
          {sessions.map((session) => (
            <ListItem key={session.id} disableGutters>
              <ListItemIcon>
                <DevicesOutlinedIcon />
              </ListItemIcon>
              <ListItemText
                primary={
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <span>{session.label}</span>
                    {session.isCurrent ? (
                      <AppChip size="small" label="This device" color="success" />
                    ) : null}
                  </Stack>
                }
                secondary={`${session.location} · active ${formatDate(session.lastActiveAt)}`}
              />
            </ListItem>
          ))}
        </List>
        <AppButton
          variant="outlined"
          color="error"
          disabled={others.length === 0}
          loading={signOutOthers.isPending}
          onClick={() =>
            signOutOthers.mutate(undefined, {
              onSuccess: () => notify.success('You have been logged out of every other device.'),
              onError: (error) => notify.error(toErrorMessage(error)),
            })
          }
        >
          Log out of other devices
        </AppButton>
      </CardContent>
    </AppCard>
  )
}
