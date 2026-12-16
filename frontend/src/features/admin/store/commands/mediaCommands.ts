import type { MediaAsset } from '../../types'
import { adminCommand } from './adminCommand'

export type UploadInput = { file: File; isPublic: boolean }

/**
 * Uploads one file (`POST /admin/media`, multipart). The server checks the type and size again,
 * stores it outside the web root and records it in the activity log. Used by the course editor
 * (lesson files, cover), Prompt studio files and site images.
 */
export const uploadMedia = adminCommand(
  'uploadMedia',
  ['content.write', 'site.write'],
  ({ file, isPublic }: UploadInput, { api }) => {
    const form = new FormData()
    form.append('file', file)
    if (isPublic) form.append('public', '1')
    return api.upload<MediaAsset>('/admin/media', form)
  },
)
