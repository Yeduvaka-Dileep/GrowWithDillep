import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import FolderZipOutlinedIcon from '@mui/icons-material/FolderZipOutlined'
import HeadphonesOutlinedIcon from '@mui/icons-material/HeadphonesOutlined'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined'
import PlayCircleOutlinedIcon from '@mui/icons-material/PlayCircleOutlined'
import type { ComponentProps } from 'react'

import type { LessonKind } from '../types'

const ICONS: Record<LessonKind, typeof ArticleOutlinedIcon> = {
  video: PlayCircleOutlinedIcon,
  audio: HeadphonesOutlinedIcon,
  pdf: PictureAsPdfOutlinedIcon,
  document: DescriptionOutlinedIcon,
  image: ImageOutlinedIcon,
  file: FolderZipOutlinedIcon,
  article: ArticleOutlinedIcon,
}

export type LessonKindIconProps = ComponentProps<typeof ArticleOutlinedIcon> & { kind: LessonKind }

/** The icon for a kind of lesson (video, PDF, audio…). Decorative: the label carries the meaning. */
export function LessonKindIcon({ kind, ...rest }: LessonKindIconProps) {
  const Icon = ICONS[kind]
  return <Icon aria-hidden {...rest} />
}
