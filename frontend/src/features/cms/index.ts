/** Public API of the cms feature (site config, site layout, homepage, legal pages). */
export { HomePreview, type HomePreviewProps } from './components/home/HomePreview'
export { SiteImg } from './components/media/SiteImg'
export { SiteLayout } from './components/layout/SiteLayout'
export { useLegalPages, useSiteConfig } from './hooks/useSiteConfig'
export { cmsRoutes } from './routes'
export { selectSiteConfig } from './store/cmsSlice'
export type {
  Announcement,
  Audience,
  AudienceWho,
  ChatSettings,
  FooterColumn,
  FooterSettings,
  HeroIcon,
  HeroSection,
  HeroStat,
  HighlightIcon,
  HomeSection,
  HomeSectionType,
  LegalPage,
  NavLink,
  PromoCarouselSection,
  PromoPopup,
  PromoSlide,
  SeoSettings,
  SiteConfig,
  SiteImage,
  SiteViewer,
  SlideTone,
  SocialLink,
  SocialPlatform,
  Testimonial,
} from './types'
export {
  duplicateSection,
  EVERYONE,
  HERO_ICON_OPTIONS,
  isScheduledNow,
  newSection,
  newSectionId,
  newSlide,
  SECTION_HINT,
  SECTION_LABEL,
} from './utils'
