import type {
  Announcement,
  ChatSettings,
  FooterSettings,
  HomeSection,
  LegalPage,
  NavLink,
  PromoPopup,
  SeoSettings,
  SiteConfig,
} from '@/features/cms'
import type { BrandSettings } from '@/theme'

import {
  chatProblem,
  footerProblem,
  homepageProblem,
  imageProblem,
  legalPageProblem,
  linkProblem,
  popupProblem,
  seoProblem,
} from '../../siteRules'
import { adminCommand, CommandError } from './adminCommand'

/**
 * Site settings (`PUT /admin/site/*`, permission `site.write`). Each command runs the same checks
 * as the server first, so mistakes show at once; the server checks again, sets new ids for a
 * changed announcement or pop-up offer, and writes the activity log.
 */
function check(problem: string | null) {
  if (problem) throw new CommandError(problem)
}

/** Brand name, tagline, logo, favicon and colour theme. */
export const saveBranding = adminCommand(
  'saveBranding',
  'site.write',
  async ({ brand, theme }: { brand: SiteConfig['brand']; theme: BrandSettings }, { api }) => {
    if (brand.name.trim().length < 2) throw new CommandError('The site name is too short.')
    check(imageProblem(brand.logo, 'Logo'))
    check(imageProblem(brand.favicon, 'Browser icon'))
    await api.put('/admin/site/brand', {
      brand: { ...brand, name: brand.name.trim(), tagline: brand.tagline.trim() },
      theme,
    })
  },
)

/** The bar above the site header. Changing the text shows it again to people who closed it. */
export const saveAnnouncement = adminCommand(
  'saveAnnouncement',
  'site.write',
  async ({ announcement }: { announcement: Announcement; previous: Announcement }, { api }) => {
    if (announcement.enabled && announcement.message.trim().length < 5) {
      throw new CommandError('Write the announcement (at least 5 characters).')
    }
    if (announcement.link) check(linkProblem(announcement.link, 'Announcement'))
    await api.put('/admin/site/announcement', {
      announcement: { ...announcement, message: announcement.message.trim() },
    })
  },
)

export const saveMenu = adminCommand(
  'saveMenu',
  'site.write',
  async ({ menu }: { menu: NavLink[] }, { api }) => {
    if (menu.length === 0) throw new CommandError('Keep at least one menu link.')
    if (menu.length > 8) throw new CommandError('At most 8 menu links fit in the header.')
    menu.forEach((link, i) => check(linkProblem(link, `Menu link ${i + 1}`)))
    await api.put('/admin/site/menu', {
      menu: menu.map((l) => ({ ...l, label: l.label.trim(), to: l.to.trim() })),
    })
  },
)

/** Homepage blocks: order, visibility, content, images, audience and schedule. */
export const saveHomepage = adminCommand(
  'saveHomepage',
  'site.write',
  async ({ sections }: { sections: HomeSection[] }, { api }) => {
    check(homepageProblem(sections))
    await api.put('/admin/site/homepage', { sections })
  },
)

/** Footer text, contact details, link columns and social profiles. */
export const saveFooter = adminCommand(
  'saveFooter',
  'site.write',
  async ({ footer }: { footer: FooterSettings }, { api }) => {
    check(footerProblem(footer))
    await api.put('/admin/site/footer', { footer })
  },
)

/** The WhatsApp chat button: number, texts and quick questions. */
export const saveChat = adminCommand(
  'saveChat',
  'site.write',
  async ({ chat, footerNumber }: { chat: ChatSettings; footerNumber: string }, { api }) => {
    check(chatProblem(chat, footerNumber))
    await api.put('/admin/site/chat', { chat })
  },
)

/** Search engine title, description and the picture shown when the site is shared. */
export const saveSeo = adminCommand(
  'saveSeo',
  'site.write',
  async ({ seo }: { seo: SeoSettings }, { api }) => {
    check(seoProblem(seo))
    await api.put('/admin/site/seo', {
      seo: { ...seo, title: seo.title.trim(), description: seo.description.trim() },
    })
  },
)

/** The pop-up offer. A new heading or code shows it again to people who closed the old one. */
export const savePopup = adminCommand(
  'savePopup',
  'site.write',
  async ({ popup }: { popup: PromoPopup; previous: PromoPopup }, { api }) => {
    check(popupProblem(popup))
    await api.put('/admin/site/popup', { popup })
  },
)

/** Terms, privacy and refund pages. The "last updated" date is set by the server. */
export const saveLegalPage = adminCommand(
  'saveLegalPage',
  'site.write',
  async ({ page }: { page: LegalPage }, { api }) => {
    check(legalPageProblem(page))
    await api.put(`/admin/site/pages/${encodeURIComponent(page.slug)}`, {
      page: {
        title: page.title.trim(),
        sections: page.sections.map((s) => ({ heading: s.heading.trim(), body: s.body.trim() })),
      },
    })
  },
)
