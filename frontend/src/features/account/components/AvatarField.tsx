import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined'
import { useRef } from 'react'

import { AppAvatar, AppButton, AppText, Stack, notify } from '@/components/ui'

import { AVATAR_MAX_MB, AVATAR_TYPES, checkAvatarFile } from '../utils'

export type AvatarFieldProps = {
  name: string
  url: string | null
  busy?: boolean
  /** A checked photo to upload, or `null` to remove the current one. */
  onChange: (file: File | null) => void
}

/** Profile photo with "Change photo" / "Remove". */
export function AvatarField({ name, url, busy = false, onChange }: AvatarFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      <AppAvatar
        name={name}
        src={url ?? undefined}
        sx={{ width: 72, height: 72, bgcolor: 'primary.main', typography: 'h5' }}
      />
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <AppButton
            size="small"
            variant="outlined"
            startIcon={<PhotoCameraOutlinedIcon />}
            onClick={() => inputRef.current?.click()}
            loading={busy}
          >
            {url ? 'Change photo' : 'Add photo'}
          </AppButton>
          {url ? (
            <AppButton size="small" color="error" onClick={() => onChange(null)} disabled={busy}>
              Remove
            </AppButton>
          ) : null}
        </Stack>
        <AppText variant="caption" color="text.secondary">
          JPG, PNG or WebP, up to {AVATAR_MAX_MB} MB.
        </AppText>
      </Stack>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={AVATAR_TYPES.join(',')}
        data-testid="avatar-input"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          const problem = checkAvatarFile(file)
          if (problem) return void notify.error(problem)
          onChange(file)
        }}
      />
    </Stack>
  )
}
