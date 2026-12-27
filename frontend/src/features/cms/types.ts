import type { BrandSettings } from '@/theme'

export type NavLink = {
  label: string
  to: string
  /** Who sees the link: everyone (default), only visitors, or only signed-in members. */
  audience?: 'everyone' | 'guests' | 'members'
}

export type FooterColumn = { title: string; links: NavLink[] }

export type SocialPlatform =
  | 'youtube'
  | 'instagram'
  | 'telegram'
  | 'facebook'
  | 'x'
  | 'linkedin'
  | 'whatsapp'
  | 'pinterest'
  | 'reddit'
  | 'github'
  | 'website'

export type SocialLink = { platform: SocialPlatform; url: string }

export type Announcement = {
  enabled: boolean
  message: string
  link: NavLink | null
  /** Changing the id shows a dismissed announcement again. */
  id: string
}

/**
 * An image the admin chose: from the media library (its public URL) or a full https address.
 * `alt` describes it for screen readers; an empty `alt` marks it as decorative.
 */
export type SiteImage = { url: string; alt: string }

/** Who a homepage block, slide or popup is for. */
export type AudienceWho = 'everyone' | 'guests' | 'members' | 'customers' | 'non_customers'

export type Audience = {
  who: AudienceWho
  /** Only viewers preparing for one of these goals (catalogue category ids); empty = any goal. */
  interests: string[]
}

/** Optional show window (ISO dates); outside it the item is hidden automatically. */
export type Schedule = { startsAt: string | null; endsAt: string | null }

/** Icons the admin can pick for highlight items (mapped to MUI icons in the UI). */
export type HighlightIcon = 'shield' | 'timer' | 'devices' | 'support' | 'certificate' | 'update'

type SectionBase = Schedule & {
  id: string
  visible: boolean
  audience: Audience
}

/** Icons the admin can put on hero buttons and numbers. Social ones are drawn in that network's colour. */
export type HeroIcon =
  | 'none'
  | 'instagram'
  | 'youtube'
  | 'telegram'
  | 'whatsapp'
  | 'facebook'
  | 'learners'
  | 'courses'
  | 'free'
  | 'exams'
  | 'prompts'
  | 'star'
  | 'trophy'

/** A number in the hero's strip, e.g. "36K+ Followers" with the Instagram icon. */
export type HeroStat = { value: string; label: string; icon: HeroIcon }

export type HeroSection = SectionBase & {
  type: 'hero'
  eyebrow: string
  heading: string
  /** Continues the heading on its own line(s) in the brand colour; empty = none. */
  highlight: string
  subheading: string
  primaryCta: NavLink
  primaryIcon: HeroIcon
  secondaryCta: NavLink | null
  secondaryIcon: HeroIcon
  /** Up to 6, shown in a card across the bottom of the hero. */
  stats: HeroStat[]
  /**
   * Beside the text on wide screens, above it on phones, standing on a brand-colour shape.
   * A portrait cut-out with a transparent background looks best.
   */
  image: SiteImage | null
}

export type SlideTone = 'primary' | 'secondary' | 'dark'

/** One promotion in the carousel. */
export type PromoSlide = Schedule & {
  id: string
  title: string
  body: string
  /** Short label on the slide, e.g. "40% OFF" or "New batch". */
  badge: string
  cta: NavLink
  image: SiteImage | null
  /** Shows that course's live "From ₹…" price on the slide. */
  courseId: string | null
  /** Shows an "Offer ends in …" countdown to `endsAt`. */
  showCountdown: boolean
  tone: SlideTone
  audience: Audience
}

export type PromoCarouselSection = SectionBase & {
  type: 'promo_carousel'
  heading: string
  /** Seconds per slide; 0 = no autoplay. Autoplay never runs for reduced-motion users. */
  autoplaySec: number
  slides: PromoSlide[]
}

export type FeaturedCoursesSection = SectionBase & {
  type: 'featured_courses'
  heading: string
  subheading: string
  limit: number
}

/** Courses for the viewer's goals ("Picked for your goal"). */
export type RecommendedCoursesSection = SectionBase & {
  type: 'recommended_courses'
  heading: string
  subheading: string
  limit: number
}

/** Next exam dates for the viewer's goals (all exams for viewers without goals). */
export type UpcomingExamsSection = SectionBase & {
  type: 'upcoming_exams'
  heading: string
  subheading: string
  limit: number
}

export type JobNotificationsSection = SectionBase & {
  type: 'job_notifications'
  heading: string
  subheading: string
  limit: number
}

/** "What are you preparing for?" — shown to viewers who have not chosen a goal yet. */
export type GoalPickerSection = SectionBase & {
  type: 'goal_picker'
  heading: string
  subheading: string
}

export type HighlightsSection = SectionBase & {
  type: 'highlights'
  heading: string
  items: { id: string; icon: HighlightIcon; title: string; body: string }[]
}

export type Testimonial = {
  id: string
  name: string
  role: string
  quote: string
  /** 1–5 stars. */
  rating: number
  photo: SiteImage | null
  visible: boolean
}

export type TestimonialsSection = SectionBase & {
  type: 'testimonials'
  heading: string
  /** `carousel` scrolls through them; `grid` shows them side by side. */
  display: 'grid' | 'carousel'
  items: Testimonial[]
}

export type StatsSection = SectionBase & {
  type: 'stats'
  heading: string
  /** Numbers count up when they scroll into view. */
  items: { id: string; value: number; suffix: string; label: string }[]
}

export type LogosSection = SectionBase & {
  type: 'logos'
  heading: string
  /** A logo image, or just the name when there is no image. */
  items: { id: string; name: string; image: SiteImage | null }[]
}

export type ImageBannerSection = SectionBase & {
  type: 'image_banner'
  heading: string
  body: string
  image: SiteImage | null
  cta: NavLink | null
}

export type FaqSection = SectionBase & {
  type: 'faq'
  heading: string
  items: { id: string; question: string; answer: string }[]
}

export type CtaSection = SectionBase & {
  type: 'cta'
  heading: string
  body: string
  cta: NavLink
}

/** Homepage blocks, in the order the admin arranged them. */
export type HomeSection =
  | HeroSection
  | PromoCarouselSection
  | FeaturedCoursesSection
  | RecommendedCoursesSection
  | GoalPickerSection
  | UpcomingExamsSection
  | JobNotificationsSection
  | HighlightsSection
  | TestimonialsSection
  | StatsSection
  | LogosSection
  | ImageBannerSection
  | FaqSection
  | CtaSection

export type HomeSectionType = HomeSection['type']

/** A pop-up offer (e.g. a welcome discount for visitors), shown once per person per offer id. */
export type PromoPopup = {
  id: string
  enabled: boolean
  heading: string
  body: string
  /** Shown big with a "Copy" button. */
  couponCode: string
  cta: NavLink
  image: SiteImage | null
  /** Seconds after the page opens. */
  delaySec: number
  audience: Audience
}

export type SeoSettings = {
  /** Browser tab and search result title of the homepage. */
  title: string
  description: string
  shareImage: SiteImage | null
}

export type FooterSettings = {
  about: string
  columns: FooterColumn[]
  contactEmail: string
  phone: string
  whatsapp: string
  address: string
  social: SocialLink[]
}

/** The WhatsApp chat button. Quick questions are answered in the chat window itself. */
export type ChatSettings = {
  enabled: boolean
  /** Empty = the WhatsApp number in the footer. */
  number: string
  title: string
  greeting: string
  /** The message that is ready to send when WhatsApp opens. */
  message: string
  replies: { id: string; question: string; answer: string }[]
}

export type SiteConfig = {
  brand: { name: string; tagline: string; logo: SiteImage | null; favicon: SiteImage | null }
  theme: BrandSettings
  announcement: Announcement
  menu: NavLink[]
  footer: FooterSettings
  seo: SeoSettings
  popup: PromoPopup
  homepage: HomeSection[]
  chat: ChatSettings
}

export type LegalPage = {
  slug: string
  title: string
  updatedAt: string
  sections: { heading: string; body: string }[]
}

/** Who is looking at the site, as personalisation sees it. */
export type SiteViewer = {
  isGuest: boolean
  /** Has at least one active purchase or grant. */
  isCustomer: boolean
  interests: readonly string[]
}
