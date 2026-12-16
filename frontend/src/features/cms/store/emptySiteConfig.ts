import type { SiteConfig } from '../types'

/**
 * The shape of the site settings before `/bootstrap` has answered: everything empty and switched
 * off. It holds no content: the app shows a loading screen until the real settings arrive.
 */
export const EMPTY_SITE_CONFIG: SiteConfig = {
  brand: { name: '', tagline: '', logo: null, favicon: null },
  theme: { preset: 'midnight_blue' },
  announcement: { id: '', enabled: false, message: '', link: null },
  menu: [],
  footer: {
    about: '',
    columns: [],
    contactEmail: '',
    phone: '',
    whatsapp: '',
    address: '',
    social: [],
  },
  seo: { title: '', description: '', shareImage: null },
  popup: {
    id: '',
    enabled: false,
    heading: '',
    body: '',
    couponCode: '',
    cta: { label: '', to: '/' },
    image: null,
    delaySec: 0,
    audience: { who: 'everyone', interests: [] },
  },
  homepage: [],
  chat: { enabled: false, number: '', title: '', greeting: '', message: '', replies: [] },
}
