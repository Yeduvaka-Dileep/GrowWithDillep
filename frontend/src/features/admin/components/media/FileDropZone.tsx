import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined'
import { useId, useRef, useState, type DragEvent } from 'react'

import { AppButton, AppText, Box, Stack } from '@/components/ui'

export type FileDropZoneProps = {
  onFiles: (files: File[]) => void
  /** `accept` attribute, e.g. ".mp4,.pdf". */
  accept: string
  /** Short list of what is allowed, shown under the button. */
  hint: string
  disabled?: boolean
  multiple?: boolean
}

/** Drag-and-drop area with a "Choose files" button (works with keyboard and touch too). */
export function FileDropZone({
  onFiles,
  accept,
  hint,
  disabled = false,
  multiple = true,
}: FileDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const [isOver, setOver] = useState(false)

  const handleDrop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    if (!disabled) onFiles(Array.from(event.dataTransfer.files))
  }

  return (
    <Box
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      sx={{
        border: 2,
        borderStyle: 'dashed',
        borderColor: isOver ? 'primary.main' : 'divider',
        bgcolor: isOver ? 'action.hover' : 'transparent',
        borderRadius: 3,
        p: { xs: 3, md: 4 },
        textAlign: 'center',
        transition: (t) => t.transitions.create(['border-color', 'background-color']),
      }}
    >
      <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
        <CloudUploadOutlinedIcon color="primary" sx={{ fontSize: 40 }} aria-hidden />
        <AppText>Drag files here, or</AppText>
        <AppButton
          variant="contained"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          aria-describedby={hintId}
        >
          Choose files
        </AppButton>
        <AppText id={hintId} variant="caption" color="text.secondary">
          {hint}
        </AppText>
      </Stack>
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple={multiple}
        accept={accept}
        data-testid="file-input"
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []))
          event.target.value = ''
        }}
      />
    </Box>
  )
}
