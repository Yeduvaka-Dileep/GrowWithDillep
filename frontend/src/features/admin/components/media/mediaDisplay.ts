import AttachFileIcon from '@mui/icons-material/AttachFile'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import HeadphonesOutlinedIcon from '@mui/icons-material/HeadphonesOutlined'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined'
import PlayCircleOutlinedIcon from '@mui/icons-material/PlayCircleOutlined'

import { MEDIA_RULES } from '../../rules'
import type { MediaKind } from '../../types'

export const MEDIA_ICON: Record<MediaKind, typeof ImageOutlinedIcon> = {
  video: PlayCircleOutlinedIcon,
  audio: HeadphonesOutlinedIcon,
  pdf: PictureAsPdfOutlinedIcon,
  document: DescriptionOutlinedIcon,
  image: ImageOutlinedIcon,
  file: AttachFileIcon,
}

/** `accept` attribute for the given kinds ('' = any format, when `file` is included). */
export function acceptFor(kinds: readonly MediaKind[]): string {
  if (kinds.includes('file')) return ''
  return kinds.flatMap((kind) => MEDIA_RULES[kind].extensions.map((ext) => `.${ext}`)).join(',')
}

/** "Video up to 4096 MB · PDF up to 200 MB" */
export function limitsHint(kinds: readonly MediaKind[]): string {
  return kinds
    .map((kind) => `${MEDIA_RULES[kind].label} up to ${MEDIA_RULES[kind].maxMb} MB`)
    .join(' · ')
}
