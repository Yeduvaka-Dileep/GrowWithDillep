import { useMemo } from 'react'

import {
  AppButton,
  AppDialog,
  AppText,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@/components/ui'
import { formatDate } from '@/lib/format'

import { useMediaAssets } from '../../hooks/useAdminData'
import { useMediaUpload } from '../../hooks/useMediaUpload'
import type { MediaAsset, MediaKind } from '../../types'
import { formatBytes } from '../../utils'
import { FileDropZone } from './FileDropZone'
import { acceptFor, limitsHint, MEDIA_ICON } from './mediaDisplay'

export type MediaPickerProps = {
  open: boolean
  title: string
  /** File kinds that fit (e.g. only images for a cover). */
  kinds: readonly MediaKind[]
  selectedId?: string | null
  onSelect: (asset: MediaAsset) => void
  onClose: () => void
}

/** Choose a ready file from the media library, or upload a new one (it is selected when ready). */
export function MediaPicker({
  open,
  title,
  kinds,
  selectedId,
  onSelect,
  onClose,
}: MediaPickerProps) {
  const assets = useMediaAssets().data
  const { uploadFiles, isUploading } = useMediaUpload()
  const choices = useMemo(
    () => (assets ?? []).filter((a) => kinds.includes(a.kind) && a.status === 'ready'),
    [assets, kinds],
  )

  const handleFiles = async (files: File[]) => {
    const [first] = await uploadFiles(files.slice(0, 1), { isPublic: true })
    if (first) onSelect(first)
  }

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="md"
      actions={<AppButton onClick={onClose}>Cancel</AppButton>}
    >
      <Stack spacing={3}>
        <FileDropZone
          onFiles={handleFiles}
          accept={acceptFor(kinds)}
          hint={isUploading ? 'Uploading and processing…' : limitsHint(kinds)}
          disabled={isUploading}
          multiple={false}
        />
        <div>
          <AppText variant="subtitle2" sx={{ mb: 1 }}>
            Or choose from the media library
          </AppText>
          {choices.length === 0 ? (
            <AppText variant="body2" color="text.secondary">
              No ready files of this type yet.
            </AppText>
          ) : (
            <List dense aria-label="Media files">
              {choices.map((asset) => {
                const Icon = MEDIA_ICON[asset.kind]
                return (
                  <ListItemButton
                    key={asset.id}
                    selected={asset.id === selectedId}
                    onClick={() => onSelect(asset)}
                    sx={{ borderRadius: 2 }}
                  >
                    <ListItemIcon>
                      <Icon />
                    </ListItemIcon>
                    <ListItemText
                      primary={asset.name}
                      secondary={`${formatBytes(asset.sizeBytes)} · ${formatDate(asset.createdAt)}`}
                      slotProps={{ primary: { noWrap: true } }}
                    />
                  </ListItemButton>
                )
              })}
            </List>
          )}
        </div>
      </Stack>
    </AppDialog>
  )
}
