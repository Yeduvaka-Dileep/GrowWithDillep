import type {
  Audience,
  HeroIcon,
  HomeSection,
  HomeSectionType,
  PromoSlide,
  Schedule,
  SiteViewer,
} from './types'

export const EVERYONE: Audience = { who: 'everyone', interests: [] }

/** Inside the optional show window (start inclusive, end exclusive). */
export function isScheduledNow(item: Partial<Schedule>, now: number): boolean {
  if (item.startsAt && now < Date.parse(item.startsAt)) return false
  if (item.endsAt && now >= Date.parse(item.endsAt)) return false
  return true
}

/**
 * Whether an audience includes this viewer. Goal targeting needs a matching goal; a viewer without
 * goals does not see goal-targeted items (they see the general ones instead).
 */
export function matchesAudience(audience: Audience, viewer: SiteViewer): boolean {
  const whoOk = {
    everyone: true,
    guests: viewer.isGuest,
    members: !viewer.isGuest,
    customers: viewer.isCustomer,
    non_customers: !viewer.isCustomer,
  }[audience.who]
  if (!whoOk) return false
  if (audience.interests.length === 0) return true
  return audience.interests.some((id) => viewer.interests.includes(id))
}

/**
 * The homepage this viewer sees: visible, scheduled now, for their audience. Only the **first**
 * matching hero is kept (one main heading per page), so the admin can put goal-specific heroes
 * before the general one. The goal picker only shows to viewers without goals, and the
 * "recommended" block only to viewers with goals. Carousels keep only matching slides.
 */
export function sectionsFor(
  sections: readonly HomeSection[],
  viewer: SiteViewer,
  now: number,
): HomeSection[] {
  let heroShown = false
  return sections.flatMap((section): HomeSection[] => {
    if (!section.visible || !isScheduledNow(section, now)) return []
    if (!matchesAudience(section.audience, viewer)) return []
    if (section.type === 'goal_picker' && viewer.interests.length > 0) return []
    if (section.type === 'recommended_courses' && viewer.interests.length === 0) return []
    if (section.type === 'hero') {
      if (heroShown) return []
      heroShown = true
    }
    if (section.type === 'promo_carousel') {
      const slides = slidesFor(section.slides, viewer, now)
      return slides.length > 0 ? [{ ...section, slides }] : []
    }
    return [section]
  })
}

export function slidesFor(slides: readonly PromoSlide[], viewer: SiteViewer, now: number) {
  return slides.filter((s) => isScheduledNow(s, now) && matchesAudience(s.audience, viewer))
}

/** Time left until `endsAt`, for countdowns; `null` once it has passed. */
export function timeLeft(endsAt: string, now: number) {
  const ms = Date.parse(endsAt) - now
  if (ms <= 0) return null
  const minutes = Math.floor(ms / 60_000)
  return {
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
  }
}

/** "1,20,000" from 120000 — stat counters keep Indian digit grouping. */
export function formatStat(value: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(value))
}

export const SECTION_LABEL: Record<HomeSectionType, string> = {
  hero: 'Hero banner',
  promo_carousel: 'Promotions carousel',
  featured_courses: 'Featured courses',
  recommended_courses: 'Picked for your goal',
  goal_picker: 'Goal picker',
  upcoming_exams: 'Upcoming exams',
  job_notifications: 'Job notifications',
  highlights: 'Highlights',
  testimonials: 'Testimonials',
  stats: 'Numbers (count up)',
  logos: 'Logos strip',
  image_banner: 'Image banner',
  faq: 'Questions (FAQ)',
  cta: 'Call to action',
}

export const SECTION_HINT: Record<HomeSectionType, string> = {
  hero: 'The big heading at the top. Add one per goal and put them first; each viewer sees the first that fits.',
  promo_carousel: 'Sliding offers and new batches, with images, prices and countdowns.',
  featured_courses: 'Courses marked "featured" in the catalogue.',
  recommended_courses: 'Courses for each viewer’s goals. Hidden for viewers without goals.',
  goal_picker: '"What are you preparing for?" chips. Hidden once the viewer has chosen.',
  upcoming_exams: 'Next application and exam dates for the viewer’s goals, with “Remind me”.',
  job_notifications: 'Latest Government and Private job alerts with deadline and batch filters.',
  highlights: 'Reasons to learn with you, with icons.',
  testimonials: 'Learner stories with photo and stars.',
  stats: 'Big numbers that count up (learners, selections…).',
  logos: 'A scrolling strip of logos or names (e.g. where learners got selected).',
  image_banner: 'A wide picture with text and a button.',
  faq: 'Common questions with expandable answers.',
  cta: 'A coloured band with one button.',
}

let counter = 0
/** Ids for new blocks and items (unique within this browser session). */
export function newSectionId(prefix: string): string {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${counter}`
}

const base = (prefix: string) => ({
  id: newSectionId(prefix),
  visible: true,
  audience: EVERYONE,
  startsAt: null,
  endsAt: null,
})

/** A new block of the given type with sensible starter content. */
export function newSection(type: HomeSectionType): HomeSection {
  switch (type) {
    case 'hero':
      return {
        ...base('hero'),
        type,
        eyebrow: 'New',
        heading: 'Your heading here',
        highlight: '',
        subheading: 'One or two sentences about what learners get.',
        primaryCta: { label: 'Browse courses', to: '/courses' },
        primaryIcon: 'courses',
        secondaryCta: null,
        secondaryIcon: 'none',
        stats: [],
        image: null,
      }
    case 'promo_carousel':
      return {
        ...base('promo'),
        type,
        heading: 'Offers for you',
        autoplaySec: 6,
        slides: [newSlide()],
      }
    case 'featured_courses':
      return { ...base('featured'), type, heading: 'Popular courses', subheading: '', limit: 3 }
    case 'recommended_courses':
      return {
        ...base('recommended'),
        type,
        heading: 'Picked for your goal',
        subheading: 'Based on what you are preparing for.',
        limit: 3,
      }
    case 'goal_picker':
      return {
        ...base('goals'),
        type,
        heading: 'What are you preparing for?',
        subheading: 'Pick your goal and we will show the right courses first.',
      }
    case 'upcoming_exams':
      return {
        ...base('exams'),
        type,
        heading: 'Upcoming exams',
        subheading: 'Do not miss an application date.',
        limit: 3,
      }
    case 'job_notifications':
      return {
        ...base('jobs'),
        type,
        heading: 'Latest Job Notifications',
        subheading: 'Verified Government & Private openings — filter by deadline, latest, and batch.',
        limit: 6,
      }
    case 'highlights':
      return {
        ...base('highlights'),
        type,
        heading: 'Why learn with us',
        items: [{ id: newSectionId('hl'), icon: 'shield', title: 'Title', body: 'Short text.' }],
      }
    case 'testimonials':
      return {
        ...base('testimonials'),
        type,
        heading: 'Learners who made it',
        display: 'carousel',
        items: [],
      }
    case 'stats':
      return {
        ...base('stats'),
        type,
        heading: 'Our numbers',
        items: [{ id: newSectionId('st'), value: 1000, suffix: '+', label: 'Learners' }],
      }
    case 'logos':
      return { ...base('logos'), type, heading: 'Our learners got selected in', items: [] }
    case 'image_banner':
      return {
        ...base('banner'),
        type,
        heading: 'Banner heading',
        body: '',
        image: null,
        cta: null,
      }
    case 'faq':
      return { ...base('faq'), type, heading: 'Questions', items: [] }
    case 'cta':
      return {
        ...base('cta'),
        type,
        heading: 'Start learning today',
        body: '',
        cta: { label: 'Get started', to: '/register' },
      }
  }
}

export function newSlide(): PromoSlide {
  return {
    id: newSectionId('slide'),
    title: 'Offer title',
    body: '',
    badge: '',
    cta: { label: 'View offer', to: '/courses' },
    image: null,
    courseId: null,
    showCountdown: false,
    tone: 'primary',
    audience: EVERYONE,
    startsAt: null,
    endsAt: null,
  }
}

/** A copy of a block with new ids (the admin's "Duplicate"). */
export function duplicateSection(section: HomeSection): HomeSection {
  const copy = JSON.parse(JSON.stringify(section)) as HomeSection
  copy.id = newSectionId(section.type)
  if (copy.type === 'promo_carousel') {
    copy.slides = copy.slides.map((s) => ({ ...s, id: newSectionId('slide') }))
  }
  return copy
}

/** The hero icons, as the admin picks them. */
export const HERO_ICON_OPTIONS: readonly { value: HeroIcon; label: string }[] = [
  { value: 'none', label: 'No icon' },
  { value: 'courses', label: 'Courses (cap)' },
  { value: 'free', label: 'Free (gift)' },
  { value: 'exams', label: 'Exams (calendar)' },
  { value: 'prompts', label: 'Prompts (sparkle)' },
  { value: 'learners', label: 'Learners (people)' },
  { value: 'star', label: 'Star' },
  { value: 'trophy', label: 'Trophy' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'facebook', label: 'Facebook' },
]
