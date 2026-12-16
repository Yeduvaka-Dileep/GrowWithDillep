import type { Category } from '@/features/catalog'
import { isScheduledNow, type HomeSection } from '@/features/cms'
import { formatDate } from '@/lib/format'

type Names = readonly Pick<Category, 'id' | 'name'>[]

/** "Government Exams, Banking" */
const goalNames = (ids: readonly string[], categories: Names) =>
  ids.map((id) => categories.find((c) => c.id === id)?.name ?? id).join(', ')

/** The show window in words, e.g. "Starts 20 Dec 2026"; `null` without one. */
export function scheduleChip(s: HomeSection, now: number): string | null {
  if (s.endsAt && now >= Date.parse(s.endsAt)) return `Ended ${formatDate(s.endsAt)}`
  if (s.startsAt && now < Date.parse(s.startsAt)) return `Starts ${formatDate(s.startsAt)}`
  if (s.endsAt) return `Until ${formatDate(s.endsAt)}`
  return null
}

/**
 * Why some people do not see a block although it is on. Only the first hero that fits is shown, so
 * a hero higher up hides this one from its audience: the usual reason for "I changed the hero but
 * nothing happened".
 */
export function hiddenFromNote(
  sections: readonly HomeSection[],
  index: number,
  categories: Names,
  now: number,
): string | null {
  const section = sections[index]
  if (!section?.visible) return null
  if (section.type === 'hero') {
    const above = sections
      .slice(0, index)
      .find((s) => s.type === 'hero' && s.visible && isScheduledNow(s, now))
    if (above) {
      const { who, interests } = above.audience
      if (who === 'everyone' && interests.length === 0) {
        return `Nobody sees this: the hero above (“${above.heading}”) is for everyone.`
      }
      const viewers =
        interests.length > 0
          ? `Learners preparing for ${goalNames(interests, categories)}`
          : 'The people the hero above is for'
      return `${viewers} see “${above.heading}” above instead of this one.`
    }
  }
  if (section.audience.interests.length > 0) {
    return `Only people preparing for ${goalNames(section.audience.interests, categories)} see this.`
  }
  if (section.type === 'recommended_courses') return 'Only people who chose a goal see this.'
  if (section.type === 'goal_picker') return 'Only people who have not chosen a goal see this.'
  return null
}
