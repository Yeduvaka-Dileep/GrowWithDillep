import type { HomeSection } from '../../types'
import { CtaBlock } from './CtaBlock'
import { FaqBlock } from './FaqBlock'
import { FeaturedCoursesBlock } from './FeaturedCoursesBlock'
import { GoalPickerBlock } from './GoalPickerBlock'
import { HeroBlock } from './HeroBlock'
import { HighlightsBlock } from './HighlightsBlock'
import { ImageBannerBlock } from './ImageBannerBlock'
import { JobNotificationsBlock } from './JobNotificationsBlock'
import { LogosBlock } from './LogosBlock'
import { PromoCarouselBlock } from './PromoCarouselBlock'
import { RecommendedCoursesBlock } from './RecommendedCoursesBlock'
import { StatsBlock } from './StatsBlock'
import { TestimonialsBlock } from './TestimonialsBlock'
import { UpcomingExamsBlock } from './UpcomingExamsBlock'

/**
 * Section registry: maps each homepage block type to its component. A new block type = a new type
 * in `types.ts`, a component here, and a case below (TypeScript fails the build if a case is missing).
 */
export function HomeSectionRenderer({ section }: { section: HomeSection }) {
  switch (section.type) {
    case 'hero':
      return <HeroBlock section={section} />
    case 'promo_carousel':
      return <PromoCarouselBlock section={section} />
    case 'featured_courses':
      return <FeaturedCoursesBlock section={section} />
    case 'recommended_courses':
      return <RecommendedCoursesBlock section={section} />
    case 'goal_picker':
      return <GoalPickerBlock section={section} />
    case 'upcoming_exams':
      return <UpcomingExamsBlock section={section} />
    case 'job_notifications':
      return <JobNotificationsBlock section={section} />
    case 'highlights':
      return <HighlightsBlock section={section} />
    case 'testimonials':
      return <TestimonialsBlock section={section} />
    case 'stats':
      return <StatsBlock section={section} />
    case 'logos':
      return <LogosBlock section={section} />
    case 'image_banner':
      return <ImageBannerBlock section={section} />
    case 'faq':
      return <FaqBlock section={section} />
    case 'cta':
      return <CtaBlock section={section} />
    default:
      return assertNever(section)
  }
}

function assertNever(value: never): null {
  if (import.meta.env.DEV) console.warn('Unknown homepage section', value)
  return null
}
