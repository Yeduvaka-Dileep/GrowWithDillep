/**
 * Validation for Site settings (homepage blocks, footer, SEO, popup, legal pages). Each function
 * returns the first problem as a sentence the admin can act on, or `null` when all is well. The
 * commands in `store/commands/siteCommands.ts` turn a problem into a rejected save.
 */
import type {
  Audience,
  ChatSettings,
  FooterSettings,
  HomeSection,
  LegalPage,
  NavLink,
  PromoPopup,
  SeoSettings,
  SiteImage,
} from '@/features/cms'

export const MAX_SECTIONS = 30
export const MAX_SLIDES = 8
export const MAX_ITEMS = 12
export const MAX_SOCIAL_LINKS = 10
export const MAX_CHAT_REPLIES = 8

/** A site path (`/courses?category=x#plans`) or a full https address. */
export function isLinkTarget(to: string): boolean {
  return /^\/[\w\-/?=&.%#]*$/.test(to) || /^https:\/\/\S+$/.test(to)
}

/** Images come from the media library (site path or blob preview) or a full https address. */
export function isImageUrl(url: string): boolean {
  return /^https:\/\/\S+$/.test(url) || /^blob:\S+$/.test(url) || /^\/\S+$/.test(url)
}

export function linkProblem(link: NavLink | null, where: string): string | null {
  if (!link) return null
  if (!link.label.trim()) return `${where}: needs a label.`
  if (!isLinkTarget(link.to.trim())) {
    return `${where}: use a site path like /courses or a full https:// address.`
  }
  return null
}

export function imageProblem(image: SiteImage | null, where: string): string | null {
  if (!image) return null
  if (!isImageUrl(image.url.trim()))
    return `${where}: choose an image or paste a full https:// address.`
  if (image.alt.length > 150) return `${where}: keep the image description under 150 characters.`
  return null
}

export function scheduleProblem(
  item: { startsAt: string | null; endsAt: string | null },
  where: string,
): string | null {
  if (item.startsAt && Number.isNaN(Date.parse(item.startsAt)))
    return `${where}: the start date is not valid.`
  if (item.endsAt && Number.isNaN(Date.parse(item.endsAt)))
    return `${where}: the end date is not valid.`
  if (item.startsAt && item.endsAt && Date.parse(item.endsAt) <= Date.parse(item.startsAt)) {
    return `${where}: the end date must be after the start date.`
  }
  return null
}

const audienceProblem = (audience: Audience, where: string) =>
  audience.interests.length > 6 ? `${where}: pick at most 6 goals.` : null

const first = (...problems: (string | null)[]) => problems.find((p) => p !== null) ?? null
const each = <T>(items: readonly T[], check: (item: T, i: number) => string | null) =>
  first(...items.map(check))

function sectionProblem(s: HomeSection, where: string): string | null {
  const common = first(
    s.heading.trim() ? null : `${where}: write a heading.`,
    scheduleProblem(s, where),
    audienceProblem(s.audience, where),
  )
  if (common) return common
  switch (s.type) {
    case 'hero':
      return first(
        linkProblem(s.primaryCta, `${where}, main button`),
        linkProblem(s.secondaryCta, `${where}, second button`),
        imageProblem(s.image, where),
        s.stats.length > 6 ? `${where}: show at most 6 numbers.` : null,
      )
    case 'promo_carousel':
      if (s.slides.length === 0) return `${where}: add at least one slide.`
      if (s.slides.length > MAX_SLIDES) return `${where}: use at most ${MAX_SLIDES} slides.`
      if (s.autoplaySec < 0 || s.autoplaySec > 30)
        return `${where}: slide time is 0 (off) to 30 seconds.`
      return each(s.slides, (slide, i) => {
        const at = `${where}, slide ${i + 1}`
        return first(
          slide.title.trim() ? null : `${at}: write a title.`,
          linkProblem(slide.cta, at),
          imageProblem(slide.image, at),
          scheduleProblem(slide, at),
          slide.showCountdown && !slide.endsAt ? `${at}: a countdown needs an end date.` : null,
        )
      })
    case 'featured_courses':
    case 'recommended_courses':
    case 'upcoming_exams':
      return s.limit >= 1 && s.limit <= MAX_ITEMS
        ? null
        : `${where}: show 1 to ${MAX_ITEMS} courses.`
    case 'goal_picker':
    case 'job_notifications':
      return null
    case 'highlights':
      if (s.items.length > MAX_ITEMS) return `${where}: use at most ${MAX_ITEMS} items.`
      return each(s.items, (item, i) =>
        item.title.trim() ? null : `${where}, item ${i + 1}: write a title.`,
      )
    case 'testimonials':
      if (s.items.length > MAX_ITEMS * 2) return `${where}: use at most ${MAX_ITEMS * 2} stories.`
      return each(s.items, (t, i) => {
        const at = `${where}, story ${i + 1}`
        return first(
          t.name.trim() ? null : `${at}: add the learner's name.`,
          t.quote.trim().length >= 10 ? null : `${at}: the quote is too short.`,
          t.rating >= 1 && t.rating <= 5 ? null : `${at}: rating is 1 to 5 stars.`,
          imageProblem(t.photo, at),
        )
      })
    case 'stats':
      if (s.items.length === 0 || s.items.length > 6) return `${where}: show 1 to 6 numbers.`
      return each(s.items, (item, i) =>
        Number.isFinite(item.value) && item.value >= 0 && item.label.trim()
          ? null
          : `${where}, number ${i + 1}: enter a number and a label.`,
      )
    case 'logos':
      if (s.items.length > MAX_ITEMS * 2) return `${where}: use at most ${MAX_ITEMS * 2} logos.`
      return each(s.items, (item, i) =>
        first(
          item.name.trim() ? null : `${where}, logo ${i + 1}: add a name.`,
          imageProblem(item.image, `${where}, logo ${i + 1}`),
        ),
      )
    case 'image_banner':
      return first(imageProblem(s.image, where), linkProblem(s.cta, where))
    case 'faq':
      return each(s.items, (item, i) =>
        item.question.trim() && item.answer.trim()
          ? null
          : `${where}, question ${i + 1}: write the question and the answer.`,
      )
    case 'cta':
      return linkProblem(s.cta, where)
  }
}

/** The whole homepage: at least one visible block, and every block valid. */
export function homepageProblem(sections: readonly HomeSection[]): string | null {
  if (!sections.some((s) => s.visible)) return 'Show at least one section on the homepage.'
  if (sections.length > MAX_SECTIONS) return `Use at most ${MAX_SECTIONS} sections.`
  return each(sections, (s, i) => sectionProblem(s, `Block ${i + 1}`))
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const WHATSAPP_NUMBER = 'Enter the WhatsApp number with country code, e.g. +91 98765 43210.'
const isWhatsappNumber = (number: string) => /^\+?\d{10,13}$/.test(number.replace(/\s/g, ''))

/** The chat button. Without its own number it uses the one in the footer. */
export function chatProblem(chat: ChatSettings, footerNumber: string): string | null {
  if (!chat.enabled) return null
  const number = chat.number.trim()
  return first(
    number || footerNumber.trim() ? null : 'Enter a WhatsApp number here or in Footer & contact.',
    number && !isWhatsappNumber(number) ? WHATSAPP_NUMBER : null,
    chat.title.trim() ? null : 'Write a title for the chat window.',
    chat.replies.length > MAX_CHAT_REPLIES
      ? `Use at most ${MAX_CHAT_REPLIES} quick questions.`
      : null,
    each(chat.replies, (reply, i) =>
      reply.question.trim() && reply.answer.trim()
        ? null
        : `Quick question ${i + 1}: write the question and the answer.`,
    ),
  )
}

export function footerProblem(footer: FooterSettings): string | null {
  return first(
    footer.contactEmail && !EMAIL.test(footer.contactEmail) ? 'Enter a valid contact email.' : null,
    footer.phone && !/^[+\d][\d\s-]{7,16}$/.test(footer.phone)
      ? 'Enter a valid phone number.'
      : null,
    footer.whatsapp && !isWhatsappNumber(footer.whatsapp) ? WHATSAPP_NUMBER : null,
    footer.columns.length > 4 ? 'Use at most 4 link columns.' : null,
    each(footer.columns, (column, c) =>
      first(
        column.title.trim() ? null : `Column ${c + 1}: write a title.`,
        each(column.links, (link, l) => linkProblem(link, `Column ${c + 1}, link ${l + 1}`)),
      ),
    ),
    footer.social.length > MAX_SOCIAL_LINKS
      ? `Use at most ${MAX_SOCIAL_LINKS} social profiles.`
      : null,
    each(footer.social, (link, i) =>
      /^https:\/\/\S+$/.test(link.url)
        ? null
        : `Social link ${i + 1}: use a full https:// address.`,
    ),
  )
}

export function seoProblem(seo: SeoSettings): string | null {
  return first(
    seo.title.trim().length >= 10 && seo.title.length <= 70
      ? null
      : 'The page title should be 10 to 70 characters.',
    seo.description.length <= 160
      ? null
      : 'Keep the description under 160 characters (search results cut it).',
    imageProblem(seo.shareImage, 'Share image'),
  )
}

export function popupProblem(popup: PromoPopup): string | null {
  if (!popup.enabled) return null
  return first(
    popup.heading.trim() ? null : 'Write a heading for the pop-up.',
    !popup.couponCode || /^[A-Z0-9]{3,20}$/.test(popup.couponCode)
      ? null
      : 'Coupon codes use 3–20 capital letters or digits.',
    popup.delaySec >= 0 && popup.delaySec <= 120 ? null : 'Show the pop-up after 0 to 120 seconds.',
    linkProblem(popup.cta, 'Pop-up'),
    imageProblem(popup.image, 'Pop-up'),
  )
}

export function legalPageProblem(page: LegalPage): string | null {
  return first(
    page.title.trim().length >= 3 ? null : 'Write the page title.',
    page.sections.length > 0 ? null : 'Add at least one section.',
    each(page.sections, (s, i) =>
      s.heading.trim() && s.body.trim() ? null : `Section ${i + 1}: write a heading and text.`,
    ),
  )
}
