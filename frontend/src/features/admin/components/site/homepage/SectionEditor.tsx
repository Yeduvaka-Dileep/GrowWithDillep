import { AppAccordion, AppSwitch, AppText, Stack } from '@/components/ui'
import { SECTION_HINT, type HomeSection } from '@/features/cms'

import { AudienceFields } from '../fields/AudienceFields'
import { ImageField } from '../fields/ImageField'
import { LinkFields } from '../fields/LinkFields'
import { HeroEditor } from './HeroEditor'
import {
  FaqEditor,
  HighlightsEditor,
  LogosEditor,
  StatsEditor,
  TestimonialsEditor,
} from './ListBlockEditors'
import { PromoEditor } from './PromoEditor'
import { Text } from './Text'

/** Everything about one homepage block: heading, its own content, and who sees it when. */
export function SectionEditor({
  section,
  onChange,
}: {
  section: HomeSection
  onChange: (patch: Partial<HomeSection>) => void
}) {
  return (
    <Stack spacing={2}>
      <AppText variant="body2" color="text.secondary">
        {SECTION_HINT[section.type]}
      </AppText>
      <Text
        label="Heading"
        value={section.heading}
        error={!section.heading.trim()}
        onText={(heading) => onChange({ heading })}
        max={120}
      />
      <TypeFields section={section} onChange={onChange} />
      <AppAccordion
        title={<AppText variant="subtitle2">Who sees this, and when</AppText>}
        disableGutters
        variant="outlined"
      >
        <AudienceFields value={section} onChange={onChange} />
      </AppAccordion>
    </Stack>
  )
}

function TypeFields({
  section,
  onChange,
}: {
  section: HomeSection
  onChange: (patch: Partial<HomeSection>) => void
}) {
  // Each editor patches its own block type; the cast is safe because `section.type` never changes.
  const patch = onChange as (p: object) => void
  switch (section.type) {
    case 'hero':
      return <HeroEditor section={section} onChange={patch} />
    case 'promo_carousel':
      return <PromoEditor section={section} onChange={patch} />
    case 'testimonials':
      return <TestimonialsEditor section={section} onChange={patch} />
    case 'highlights':
      return <HighlightsEditor section={section} onChange={patch} />
    case 'stats':
      return <StatsEditor section={section} onChange={patch} />
    case 'logos':
      return <LogosEditor section={section} onChange={patch} />
    case 'faq':
      return <FaqEditor section={section} onChange={patch} />
    case 'featured_courses':
    case 'recommended_courses':
    case 'upcoming_exams':
      return (
        <Stack spacing={2}>
          <Text
            label="Sub-heading"
            value={section.subheading}
            onText={(subheading) => patch({ subheading })}
          />
          <Text
            label="How many courses"
            type="number"
            value={String(section.limit)}
            onText={(value) => patch({ limit: Number(value) || 1 })}
          />
        </Stack>
      )
    case 'goal_picker':
      return (
        <Text
          label="Sub-heading"
          value={section.subheading}
          onText={(subheading) => patch({ subheading })}
        />
      )
    case 'image_banner':
      return (
        <Stack spacing={2}>
          <Text
            label="Text"
            multiline
            value={section.body}
            onText={(body) => patch({ body })}
            max={300}
          />
          <ImageField
            label="Banner picture"
            hint="Wide picture, at least 1600 × 600. Text sits on its lower part."
            value={section.image}
            onChange={(image) => patch({ image })}
          />
          {section.cta ? (
            <LinkFields label="Button" value={section.cta} onChange={(cta) => patch({ cta })} />
          ) : null}
          <AppSwitch
            label="Show a button"
            checked={section.cta !== null}
            onChange={(event) =>
              patch({ cta: event.target.checked ? { label: 'Learn more', to: '/courses' } : null })
            }
          />
        </Stack>
      )
    case 'cta':
      return (
        <Stack spacing={2}>
          <Text
            label="Text"
            multiline
            value={section.body}
            onText={(body) => patch({ body })}
            max={300}
          />
          <LinkFields label="Button" value={section.cta} onChange={(cta) => patch({ cta })} />
        </Stack>
      )
  }
}
