import type { Audience, SiteConfig } from './types'

/**
 * An item for **every** goal is an item for everyone. Without this, picking all goals would hide it
 * from people who have not chosen a goal yet, the opposite of what the admin meant.
 */
export function normalizeSite(site: SiteConfig, categoryIds: readonly string[]): SiteConfig {
  const coversAll = ({ interests }: Audience) =>
    interests.length > 0 && categoryIds.every((id) => interests.includes(id))
  const fix = <T extends { audience: Audience }>(item: T): T =>
    coversAll(item.audience) ? { ...item, audience: { ...item.audience, interests: [] } } : item
  return {
    ...site,
    popup: fix(site.popup),
    homepage: site.homepage.map((section) =>
      section.type === 'promo_carousel'
        ? fix({ ...section, slides: section.slides.map(fix) })
        : fix(section),
    ),
  }
}
