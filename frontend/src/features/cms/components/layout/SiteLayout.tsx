import { useEffect } from 'react'
import { Outlet, ScrollRestoration, useNavigation } from 'react-router'

import { RouteFallback } from '@/components/feedback'
import { MAIN_CONTENT_ID, SkipLink } from '@/components/layout'
import { AppLinearProgress, Box } from '@/components/ui'
import { VisitorGate } from '@/features/auth'
import { CartSync } from '@/features/cart'
import { setDocumentTitleSiteName } from '@/hooks'

import { useSiteConfig } from '../../hooks/useSiteConfig'
import { useSiteHead } from '../../hooks/useSiteHead'
import { AnnouncementBar } from './AnnouncementBar'
import { PromoPopup } from './PromoPopup'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'
import { WhatsAppChat } from './WhatsAppChat'

/** The public site frame: announcement, header, page, footer. All content comes from site config. */
export function SiteLayout() {
  const { data: config } = useSiteConfig()
  const navigation = useNavigation()
  useSiteHead(config)

  useEffect(() => {
    if (config) setDocumentTitleSiteName(config.brand.name)
  }, [config])

  if (!config) return <RouteFallback />

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', overflowX: 'clip' }}>
      <SkipLink />
      <CartSync />
      <VisitorGate />
      {navigation.state === 'loading' ? (
        <AppLinearProgress
          aria-label="Loading page"
          sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 'tooltip', borderRadius: 0 }}
        />
      ) : null}
      <AnnouncementBar key={config.announcement.id} announcement={config.announcement} />
      <SiteHeader config={config} />
      <Box
        component="main"
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        sx={{ flexGrow: 1, outline: 'none' }}
      >
        <Outlet />
      </Box>
      <SiteFooter config={config} />
      <PromoPopup key={config.popup.id} popup={config.popup} />
      <WhatsAppChat chat={config.chat} footerNumber={config.footer.whatsapp} />
      <ScrollRestoration />
    </Box>
  )
}
