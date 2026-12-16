import type { HomeSection, SiteViewer } from '../../types'
import { sectionsFor } from '../../utils'
import { HomeSectionRenderer } from './HomeSectionRenderer'

export type HomePreviewProps = {
  sections: readonly HomeSection[]
  /** Who to preview as (visitor, member with goals, customer). */
  viewer: SiteViewer
  /** Preview a date in the future to check scheduled blocks. */
  now: number
}

/** The homepage as one kind of viewer would see it, from unsaved admin changes. */
export function HomePreview({ sections, viewer, now }: HomePreviewProps) {
  return (
    <>
      {sectionsFor(sections, viewer, now).map((section) => (
        <HomeSectionRenderer key={section.id} section={section} />
      ))}
    </>
  )
}
