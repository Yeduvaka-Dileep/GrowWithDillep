import { AppSelect, AppSwitch, AppText, Stack } from '@/components/ui'
import { newSlide, type PromoCarouselSection, type SlideTone } from '@/features/cms'

import { useAdminCourses } from '../../../hooks/useAdminData'
import { AudienceFields } from '../fields/AudienceFields'
import { ImageField } from '../fields/ImageField'
import { ItemListEditor } from '../fields/ItemListEditor'
import { LinkFields } from '../fields/LinkFields'
import { Text } from './Text'

const TONES: readonly { value: SlideTone; label: string }[] = [
  { value: 'primary', label: 'Brand colour' },
  { value: 'secondary', label: 'Second colour' },
  { value: 'dark', label: 'Dark' },
]

/** Promotion slides: text, badge, picture, linked course price, countdown, audience and dates. */
export function PromoEditor({
  section,
  onChange,
}: {
  section: PromoCarouselSection
  onChange: (patch: Partial<PromoCarouselSection>) => void
}) {
  const courses = useAdminCourses().data ?? []
  const courseOptions = [
    { value: '', label: 'No price on the slide' },
    ...courses.map((c) => ({ value: c.id, label: c.title })),
  ]
  return (
    <Stack spacing={2}>
      <AppSelect
        size="small"
        label="Change slide every"
        value={String(section.autoplaySec)}
        options={[
          { value: '0', label: 'Never (learners swipe)' },
          { value: '4', label: '4 seconds' },
          { value: '6', label: '6 seconds' },
          { value: '8', label: '8 seconds' },
          { value: '12', label: '12 seconds' },
        ]}
        onChange={(value) => onChange({ autoplaySec: Number(value) })}
      />
      <AppText variant="subtitle2">Slides</AppText>
      <ItemListEditor
        noun="slide"
        items={section.slides}
        max={8}
        onChange={(slides) => onChange({ slides })}
        create={newSlide}
        title={(slide) => slide.title}
        renderItem={(slide, update) => (
          <Stack spacing={1.5}>
            <Text
              label="Title"
              value={slide.title}
              onText={(title) => update({ title })}
              max={80}
            />
            <Text
              label="Text"
              multiline
              value={slide.body}
              onText={(body) => update({ body })}
              max={200}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Text
                label="Badge (e.g. 40% OFF)"
                value={slide.badge}
                onText={(badge) => update({ badge })}
                max={24}
              />
              <AppSelect<SlideTone>
                size="small"
                fullWidth
                label="Colour"
                value={slide.tone}
                options={TONES}
                onChange={(tone) => update({ tone })}
              />
            </Stack>
            <LinkFields label="Button" value={slide.cta} onChange={(cta) => update({ cta })} />
            <AppSelect
              size="small"
              label="Show the live price of"
              value={slide.courseId ?? ''}
              options={courseOptions}
              onChange={(courseId) => update({ courseId: courseId || null })}
            />
            <ImageField
              label="Slide picture"
              hint="Optional. Landscape works best (1200 × 800)."
              value={slide.image}
              onChange={(image) => update({ image })}
            />
            <AudienceFields value={slide} onChange={update} />
            <AppSwitch
              label="Show “Offer ends in …” countdown (needs a hide date)"
              checked={slide.showCountdown}
              onChange={(event) => update({ showCountdown: event.target.checked })}
            />
          </Stack>
        )}
      />
    </Stack>
  )
}
