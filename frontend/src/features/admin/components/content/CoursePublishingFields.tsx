import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import { useState } from 'react'
import { useController, type Control } from 'react-hook-form'

import { AppButton, Box, Stack } from '@/components/ui'
import { FormSelect, FormSwitch } from '@/components/ui/form'
import { CoverImage } from '@/components/media'

import { MediaPicker } from '../media/MediaPicker'
import type { CourseFormValues } from './courseSchema'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft — only admins can see it' },
  { value: 'published', label: 'Published — live on the site' },
  { value: 'archived', label: 'Disabled — hidden, nobody can open it' },
]

export type CoursePublishingFieldsProps = { control: Control<CourseFormValues>; title: string }

/** Status, featured flag and the cover image (free or paid is fixed by the module: Courses or Free resources). */
export function CoursePublishingFields({ control, title }: CoursePublishingFieldsProps) {
  const { field: image } = useController({ control, name: 'imageUrl' })
  const [isPickerOpen, setPickerOpen] = useState(false)
  return (
    <Stack spacing={2}>
      <FormSelect control={control} name="status" label="Status" options={STATUS_OPTIONS} />
      <FormSwitch control={control} name="isFeatured" label="Feature on the homepage" />
      <Box>
        <CoverImage src={image.value} seed={title || 'new-course'} />
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <AppButton
            size="small"
            startIcon={<ImageOutlinedIcon />}
            onClick={() => setPickerOpen(true)}
          >
            {image.value ? 'Change cover' : 'Add cover image'}
          </AppButton>
          {image.value ? (
            <AppButton size="small" color="inherit" onClick={() => image.onChange(null)}>
              Remove
            </AppButton>
          ) : null}
        </Stack>
      </Box>
      {isPickerOpen ? (
        <MediaPicker
          open
          title="Choose a cover image"
          kinds={['image']}
          onSelect={(asset) => {
            if (asset.previewUrl) image.onChange(asset.previewUrl)
            setPickerOpen(false)
          }}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}
    </Stack>
  )
}
