import UploadFileIcon from '@mui/icons-material/UploadFile'
import { useRef } from 'react'
import { useController, type Control } from 'react-hook-form'

import { AppButton, AppText, Stack } from '@/components/ui'

import { useMediaUpload } from '../../hooks/useMediaUpload'
import { formatBytes } from '../../utils'
import type { CourseFormValues } from './courseSchema'

export type LessonFileFieldProps = {
  control: Control<CourseFormValues>
  /** `modules.<m>.lessons.<l>` */
  base: `modules.${number}.lessons.${number}`
  label: string
}

/**
 * Upload the lesson's file straight from the course editor, in any format (PDF, Word, slides,
 * video, audio, images, zip…). The lesson type follows the file automatically.
 */
export function LessonFileField({ control, base, label }: LessonFileFieldProps) {
  const { field: file } = useController({ control, name: `${base}.file` })
  const { field: kind } = useController({ control, name: `${base}.kind` })
  const { uploadFiles, isUploading } = useMediaUpload()
  const input = useRef<HTMLInputElement>(null)

  const onPick = async (picked: File | undefined) => {
    if (!picked) return
    const [ready] = await uploadFiles([picked])
    if (!ready) return
    file.onChange({
      mediaId: ready.id,
      name: ready.name,
      mimeType: ready.mimeType,
      sizeBytes: ready.sizeBytes,
    })
    kind.onChange(ready.kind)
  }

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <AppText
        variant="body2"
        color={file.value ? 'text.primary' : 'warning.main'}
        sx={{ minWidth: 0, wordBreak: 'break-all' }}
      >
        {file.value
          ? `${file.value.name} · ${formatBytes(file.value.sizeBytes)}`
          : 'No file uploaded yet'}
      </AppText>
      <AppButton
        size="small"
        startIcon={<UploadFileIcon />}
        loading={isUploading}
        onClick={() => input.current?.click()}
        aria-label={`${file.value ? 'Replace' : 'Upload'} file for ${label}`}
      >
        {file.value ? 'Replace file' : 'Upload file'}
      </AppButton>
      {file.value && !isUploading ? (
        <AppButton size="small" color="inherit" onClick={() => file.onChange(null)}>
          Remove file
        </AppButton>
      ) : null}
      <input
        ref={input}
        type="file"
        hidden
        data-testid={`${base}.upload`}
        onChange={(event) => {
          void onPick(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </Stack>
  )
}
