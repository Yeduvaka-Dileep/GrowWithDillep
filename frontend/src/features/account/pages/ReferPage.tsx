import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'

import { PageHeader } from '@/components/layout'
import {
  AppButton,
  AppCard,
  AppChip,
  AppIconButton,
  AppText,
  AppTextField,
  CardContent,
  notify,
  Stack,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDocumentTitle } from '@/hooks'
import { copyToClipboard } from '@/lib/clipboard'
import { toErrorMessage } from '@/lib/errors'
import { formatDate, formatPrice } from '@/lib/format'

import { useClaimReferral, useReferrals } from '../hooks/useReferrals'

/**
 * Refer a friend: share your link; when a friend who joined with it buys a course, claim the
 * reward (a personal coupon shown at checkout). Everything comes from `/me/referrals`.
 */
export function ReferPage() {
  useDocumentTitle('Refer a friend')
  const { user } = useAuth()
  const referrals = useReferrals(Boolean(user))
  const claim = useClaimReferral()

  if (!user || !referrals.data) return null
  const { code, rewardPaise, friends: rows } = referrals.data
  const link = `${window.location.origin}/register?ref=${code}`
  const message = `I prepare for my exams here. Join with my link and get a welcome offer on your first course: ${link}`
  const reward = formatPrice(rewardPaise)

  const copy = () => copyToClipboard(link, 'Invite link copied to clipboard')
  const onClaim = async (friendId: string) => {
    try {
      const coupon = await claim.mutateAsync(friendId)
      notify.success(`Reward ready: use ${coupon.code} at checkout.`)
    } catch (error) {
      notify.error(toErrorMessage(error, 'Could not claim the reward.'))
    }
  }

  return (
    <>
      <PageHeader
        title="Refer a friend"
        subtitle={`Your friend gets a welcome offer. When they buy, you get ${reward} off your next course.`}
      />
      <Stack spacing={3}>
        <AppCard>
          <CardContent>
            <Stack spacing={2}>
              <AppText variant="subtitle2">Your invite link (code {code})</AppText>
              <AppTextField
                fullWidth
                size="small"
                value={link}
                label="Invite link"
                slotProps={{ htmlInput: { readOnly: true } }}
              />
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                <AppButton
                  variant="contained"
                  startIcon={<ContentCopyIcon />}
                  onClick={() => void copy()}
                >
                  Copy link
                </AppButton>
                <AppButton
                  variant="outlined"
                  startIcon={<WhatsAppIcon />}
                  to={`https://wa.me/?text=${encodeURIComponent(message)}`}
                >
                  Share on WhatsApp
                </AppButton>
              </Stack>
            </Stack>
          </CardContent>
        </AppCard>
        <div>
          <AppText variant="h6" component="h2" sx={{ mb: 1 }}>
            Friends who joined ({rows.length})
          </AppText>
          {rows.length === 0 ? (
            <AppText color="text.secondary">
              No one has joined with your link yet. Share it with your study group!
            </AppText>
          ) : (
            <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
              {rows.map((row) => (
                <Stack
                  component="li"
                  key={row.friendId}
                  direction={{ xs: 'column', sm: 'row' }}
                  sx={{
                    gap: 1,
                    p: 1.5,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    alignItems: { sm: 'center' },
                  }}
                >
                  <Stack sx={{ flexGrow: 1 }}>
                    <AppText variant="subtitle2">{row.name}</AppText>
                    <AppText variant="caption" color="text.secondary">
                      Joined {formatDate(row.joinedAt)}
                    </AppText>
                  </Stack>
                  {row.status === 'joined' ? (
                    <AppChip size="small" label="Joined · not bought yet" />
                  ) : row.status === 'bought' ? (
                    <AppButton
                      size="small"
                      variant="contained"
                      loading={claim.isPending}
                      onClick={() => void onClaim(row.friendId)}
                    >
                      Claim {reward} off
                    </AppButton>
                  ) : (
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                      <AppChip
                        size="small"
                        color="success"
                        label={`Reward claimed · code ${row.couponCode}`}
                        onClick={() => void copyToClipboard(row.couponCode ?? '')}
                      />
                      <AppIconButton
                        size="small"
                        aria-label={`Copy code ${row.couponCode}`}
                        onClick={() => void copyToClipboard(row.couponCode ?? '')}
                      >
                        <ContentCopyIcon fontSize="small" />
                      </AppIconButton>
                    </Stack>
                  )}
                </Stack>
              ))}
            </Stack>
          )}
        </div>
      </Stack>
    </>
  )
}
