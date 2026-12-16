import { useSearchParams } from 'react-router'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, AppTabs, Box } from '@/components/ui'
import { useSiteConfig } from '@/features/cms'
import { useDocumentTitle } from '@/hooks'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { AnnouncementForm } from '../components/site/AnnouncementForm'
import { BrandingForm } from '../components/site/BrandingForm'
import { ChatForm } from '../components/site/ChatForm'
import { FooterForm } from '../components/site/FooterForm'
import { HomepageForm } from '../components/site/homepage/HomepageForm'
import { LegalPagesPanel } from '../components/site/LegalPagesPanel'
import { MenuForm } from '../components/site/MenuForm'
import { PopupForm } from '../components/site/PopupForm'
import { SeoForm } from '../components/site/SeoForm'

type Tab =
  'homepage' | 'brand' | 'announcement' | 'popup' | 'menu' | 'footer' | 'chat' | 'seo' | 'legal'

const TABS: readonly { value: Tab; label: string }[] = [
  { value: 'homepage', label: 'Homepage' },
  { value: 'brand', label: 'Brand & logo' },
  { value: 'announcement', label: 'Announcement' },
  { value: 'popup', label: 'Pop-up offer' },
  { value: 'menu', label: 'Top menu' },
  { value: 'footer', label: 'Footer & contact' },
  { value: 'chat', label: 'WhatsApp chat' },
  { value: 'seo', label: 'Search & sharing' },
  { value: 'legal', label: 'Legal pages' },
]

/** Everything visitors see on the public site, editable by owners and co-admins (`site.write`). */
export function SiteSettingsPage() {
  useDocumentTitle('Site settings')
  const query = useSiteConfig()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'homepage'

  return (
    <AdminPage width="narrow">
      <AdminPageHeader
        title="Site settings"
        subtitle="What visitors see on the public site. Changes go live when you save."
        actions={
          <AppButton variant="outlined" size="small" to="/">
            View site
          </AppButton>
        }
      />
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <AppTabs<Tab>
          aria-label="Settings section"
          value={tab}
          onChange={(value) =>
            setParams(value === 'homepage' ? {} : { tab: value }, { replace: true })
          }
          tabs={TABS}
        />
      </Box>
      <QueryView query={query} loading={<PageSkeleton variant="detail" />}>
        {(config) => {
          switch (tab) {
            case 'homepage':
              return <HomepageForm sections={config.homepage} />
            case 'brand':
              return <BrandingForm config={config} />
            case 'announcement':
              return <AnnouncementForm announcement={config.announcement} />
            case 'popup':
              return <PopupForm popup={config.popup} />
            case 'menu':
              return <MenuForm menu={config.menu} />
            case 'footer':
              return <FooterForm footer={config.footer} />
            case 'chat':
              return <ChatForm chat={config.chat} footerNumber={config.footer.whatsapp} />
            case 'seo':
              return <SeoForm seo={config.seo} />
            case 'legal':
              return <LegalPagesPanel />
          }
        }}
      </QueryView>
    </AdminPage>
  )
}
