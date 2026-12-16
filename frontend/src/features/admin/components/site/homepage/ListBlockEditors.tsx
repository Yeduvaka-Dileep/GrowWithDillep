import { AppSelect, AppSwitch, Stack } from '@/components/ui'
import {
  newSectionId,
  type HighlightIcon,
  type HomeSection,
  type Testimonial,
} from '@/features/cms'

import { ImageField } from '../fields/ImageField'
import { ItemListEditor } from '../fields/ItemListEditor'
import { Text } from './Text'

type Of<T extends HomeSection['type']> = Extract<HomeSection, { type: T }>
type EditorProps<T extends HomeSection['type']> = {
  section: Of<T>
  onChange: (patch: Partial<Of<T>>) => void
}

const ICONS: readonly { value: HighlightIcon; label: string }[] = [
  { value: 'shield', label: 'Shield (secure)' },
  { value: 'timer', label: 'Timer (time)' },
  { value: 'devices', label: 'Devices' },
  { value: 'support', label: 'Support' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'update', label: 'Updates' },
]

const newTestimonial = (): Testimonial => ({
  id: newSectionId('t'),
  name: '',
  role: '',
  quote: '',
  rating: 5,
  photo: null,
  visible: true,
})

export function TestimonialsEditor({ section, onChange }: EditorProps<'testimonials'>) {
  return (
    <Stack spacing={2}>
      <AppSelect<'carousel' | 'grid'>
        size="small"
        label="Layout"
        value={section.display}
        options={[
          { value: 'carousel', label: 'Sliding carousel' },
          { value: 'grid', label: 'Cards side by side' },
        ]}
        onChange={(display) => onChange({ display })}
      />
      <ItemListEditor
        noun="story"
        max={24}
        items={section.items}
        onChange={(items) => onChange({ items })}
        create={newTestimonial}
        title={(t) => t.name}
        renderItem={(t, update) => (
          <Stack spacing={1.5}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Text
                label="Learner name"
                value={t.name}
                onText={(name) => update({ name })}
                max={60}
              />
              <Text
                label="Exam or result (e.g. SSC CGL 2026, selected)"
                value={t.role}
                onText={(role) => update({ role })}
                max={80}
              />
            </Stack>
            <Text
              label="What they said"
              multiline
              minRows={2}
              value={t.quote}
              onText={(quote) => update({ quote })}
              max={400}
            />
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <AppSelect
                size="small"
                label="Stars"
                value={String(t.rating)}
                options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: '★'.repeat(n) }))}
                onChange={(value) => update({ rating: Number(value) })}
                sx={{ minWidth: 140 }}
              />
              <AppSwitch
                label="Show on site"
                checked={t.visible}
                onChange={(e) => update({ visible: e.target.checked })}
              />
            </Stack>
            <ImageField
              label="Photo"
              hint="Square, at least 200 × 200."
              value={t.photo}
              onChange={(photo) => update({ photo })}
            />
          </Stack>
        )}
      />
    </Stack>
  )
}

export function HighlightsEditor({ section, onChange }: EditorProps<'highlights'>) {
  return (
    <ItemListEditor
      noun="item"
      max={12}
      items={section.items}
      onChange={(items) => onChange({ items })}
      create={() => ({
        id: newSectionId('hl'),
        icon: 'shield' as HighlightIcon,
        title: '',
        body: '',
      })}
      title={(item) => item.title}
      renderItem={(item, update) => (
        <Stack spacing={1.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <AppSelect<HighlightIcon>
              size="small"
              label="Icon"
              value={item.icon}
              options={ICONS}
              onChange={(icon) => update({ icon })}
              sx={{ minWidth: 180 }}
            />
            <Text label="Title" value={item.title} onText={(title) => update({ title })} max={60} />
          </Stack>
          <Text
            label="Text"
            multiline
            value={item.body}
            onText={(body) => update({ body })}
            max={200}
          />
        </Stack>
      )}
    />
  )
}

export function StatsEditor({ section, onChange }: EditorProps<'stats'>) {
  return (
    <ItemListEditor
      noun="number"
      max={6}
      items={section.items}
      onChange={(items) => onChange({ items })}
      create={() => ({ id: newSectionId('st'), value: 100, suffix: '+', label: '' })}
      title={(item) => item.label}
      renderItem={(item, update) => (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Text
            label="Number"
            type="number"
            value={String(item.value)}
            onText={(value) => update({ value: value === '' ? 0 : Number(value) })}
          />
          <Text
            label="After the number (+, %, k)"
            value={item.suffix}
            onText={(suffix) => update({ suffix })}
            max={4}
          />
          <Text label="Label" value={item.label} onText={(label) => update({ label })} max={40} />
        </Stack>
      )}
    />
  )
}

export function LogosEditor({ section, onChange }: EditorProps<'logos'>) {
  return (
    <ItemListEditor
      noun="logo"
      max={24}
      items={section.items}
      onChange={(items) => onChange({ items })}
      create={() => ({ id: newSectionId('lg'), name: '', image: null })}
      title={(item) => item.name}
      renderItem={(item, update) => (
        <Stack spacing={1.5}>
          <Text
            label="Name (shown when there is no logo)"
            value={item.name}
            onText={(name) => update({ name })}
            max={40}
          />
          <ImageField
            label="Logo"
            hint="Transparent PNG or SVG, about 160 × 40."
            decorative
            value={item.image}
            onChange={(image) => update({ image })}
          />
        </Stack>
      )}
    />
  )
}

export function FaqEditor({ section, onChange }: EditorProps<'faq'>) {
  return (
    <ItemListEditor
      noun="question"
      max={20}
      items={section.items}
      onChange={(items) => onChange({ items })}
      create={() => ({ id: newSectionId('faq'), question: '', answer: '' })}
      title={(item) => item.question}
      renderItem={(item, update) => (
        <Stack spacing={1.5}>
          <Text
            label="Question"
            value={item.question}
            onText={(question) => update({ question })}
            max={150}
          />
          <Text
            label="Answer"
            multiline
            minRows={2}
            value={item.answer}
            onText={(answer) => update({ answer })}
            max={800}
          />
        </Stack>
      )}
    />
  )
}
