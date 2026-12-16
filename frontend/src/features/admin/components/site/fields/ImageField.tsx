import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { useState } from 'react'

import { AppButton, AppText, AppTextField, Box, Stack } from '@/components/ui'
import type { SiteImage } from '@/features/cms'

import { MediaPicker } from '../../media/MediaPicker'

export type ImageFieldProps = {
  label: string
  value: SiteImage | null
  onChange: (value: SiteImage | null) => void
  /** Explains what the picture is for and its best size. */
  hint?: string
  /** Logos and favicons are decorative next to the site name: no description asked. */
  decorative?: boolean
}

/**
 * Pick a picture from the media library (or upload one), or paste a full https:// address, and
 * describe it for screen readers.
 */
export function ImageField({ label, value, onChange, hint, decorative = false }: ImageFieldProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pasting, setPasting] = useState(false)

  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1.5 }}>
      <AppText variant="subtitle2">{label}</AppText>
      {hint ? (
        <AppText variant="caption" color="text.secondary" component="p" sx={{ mb: 1 }}>
          {hint}
        </AppText>
      ) : null}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'center' } }}
      >
        <Box
          sx={{
            width: 96,
            height: 64,
            flexShrink: 0,
            borderRadius: 1,
            bgcolor: 'action.hover',
            display: 'grid',
            placeItems: 'center',
            overflow: 'hidden',
          }}
        >
          {value ? (
            <Box
              component="img"
              src={value.url}
              alt=""
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <AddPhotoAlternateOutlinedIcon color="disabled" aria-hidden />
          )}
        </Box>
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <AppButton size="small" variant="outlined" onClick={() => setPickerOpen(true)}>
            {value ? 'Change image' : 'Choose image'}
          </AppButton>
          <AppButton size="small" onClick={() => setPasting((p) => !p)}>
            Paste a link
          </AppButton>
          {value ? (
            <AppButton size="small" color="error" onClick={() => onChange(null)}>
              Remove
            </AppButton>
          ) : null}
        </Stack>
      </Stack>
      {pasting ? (
        <AppTextField
          size="small"
          fullWidth
          sx={{ mt: 1.5 }}
          label="Image address (https://…)"
          value={value?.url ?? ''}
          onChange={(event) => {
            const url = event.target.value.trim()
            onChange(url ? { url, alt: value?.alt ?? '' } : null)
          }}
        />
      ) : null}
      {value && !decorative ? (
        <AppTextField
          size="small"
          fullWidth
          sx={{ mt: 1.5 }}
          label="Describe the image"
          helperText="Read aloud to blind learners. Leave empty if the picture is only decoration."
          value={value.alt}
          onChange={(event) => onChange({ ...value, alt: event.target.value })}
          slotProps={{ htmlInput: { maxLength: 150 } }}
        />
      ) : null}
      {pickerOpen ? (
        <MediaPicker
          open
          title={`Choose: ${label}`}
          kinds={['image']}
          onSelect={(asset) => {
            if (asset.previewUrl) onChange({ url: asset.previewUrl, alt: value?.alt ?? '' })
            setPickerOpen(false)
          }}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}
    </Box>
  )
}
