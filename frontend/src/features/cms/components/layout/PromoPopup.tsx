import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'

import { AppButton, AppDialog, AppText, notify, Stack } from '@/components/ui'
import { useRequireLogin } from '@/features/auth'

import { useSiteViewer } from '../../hooks/useSiteViewer'
import type { PromoPopup as Popup } from '../../types'
import { matchesAudience } from '../../utils'
import { SiteImg } from '../media/SiteImg'

const seenKey = (id: string) => `popup_seen_${id}`

function wasSeen(id: string): boolean {
  try {
    return localStorage.getItem(seenKey(id)) === '1'
  } catch {
    return false
  }
}

/**
 * The admin's pop-up offer: opens once per person per offer (changing the offer id shows it again),
 * after a delay, only on public pages and only for its audience. Never on checkout or login pages.
 */
export function PromoPopup({ popup }: { popup: Popup }) {
  const viewer = useSiteViewer()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const { isSignedIn, requireLogin } = useRequireLogin()
  const quietPage = /^\/(cart|checkout|login|register|welcome|orders)/.test(pathname)
  const eligible = popup.enabled && !quietPage && matchesAudience(popup.audience, viewer)

  useEffect(() => {
    if (!eligible || wasSeen(popup.id)) return
    const timer = setTimeout(() => setOpen(true), popup.delaySec * 1000)
    return () => clearTimeout(timer)
  }, [eligible, popup.id, popup.delaySec])

  const close = () => {
    setOpen(false)
    try {
      localStorage.setItem(seenKey(popup.id), '1')
    } catch {
      // Storage unavailable: it may show again next visit.
    }
  }

  const copy = async () => {
    // Like every action button, copying asks visitors to log in first.
    if (!isSignedIn) {
      close()
      requireLogin()
      return
    }
    try {
      await navigator.clipboard.writeText(popup.couponCode)
      notify.success(`Code ${popup.couponCode} copied.`)
    } catch {
      notify.error('Could not copy. Select the code and copy it.')
    }
  }

  if (!open) return null
  return (
    <AppDialog
      open
      onClose={close}
      title={popup.heading}
      maxWidth="xs"
      actions={
        <>
          <AppButton onClick={close}>No thanks</AppButton>
          <AppButton variant="contained" to={popup.cta.to} onClick={close}>
            {popup.cta.label}
          </AppButton>
        </>
      }
    >
      <Stack spacing={2}>
        {popup.image ? (
          <SiteImg image={popup.image} eager sx={{ width: '100%', borderRadius: 2 }} />
        ) : null}
        {popup.body ? <AppText>{popup.body}</AppText> : null}
        {popup.couponCode ? (
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              p: 1.5,
              border: 2,
              borderStyle: 'dashed',
              borderColor: 'primary.main',
              borderRadius: 2,
            }}
          >
            <AppText
              variant="h5"
              component="p"
              sx={{ fontWeight: 800, letterSpacing: '0.08em', userSelect: 'all' }}
            >
              {popup.couponCode}
            </AppText>
            <AppButton size="small" startIcon={<ContentCopyIcon />} onClick={() => void copy()}>
              Copy
            </AppButton>
          </Stack>
        ) : null}
      </Stack>
    </AppDialog>
  )
}
