import { notify } from '@/components/ui'
import { pluralize } from '@/lib/format'

import { uploadMedia } from '../store/commands/mediaCommands'
import type { MediaAsset } from '../types'
import { classifyFile } from '../rules'
import { useAdminCommand } from './useAdminCommand'

type Options = {
  /** Site pictures and course covers: anyone may view them (`/media/:id/preview`). */
  isPublic?: boolean
}

/**
 * Checks and uploads files (`POST /admin/media`). Rejected files (blocked type, empty, too large)
 * are reported one by one; accepted files upload in parallel. Resolves with the stored files.
 */
export function useMediaUpload() {
  const upload = useAdminCommand(uploadMedia)

  const uploadFiles = async (
    files: readonly File[],
    { isPublic = false }: Options = {},
  ): Promise<MediaAsset[]> => {
    const accepted = files.filter((file) => {
      const check = classifyFile(file.name, file.size)
      if (!check.ok) notify.error(check.reason)
      return check.ok
    })
    const outcomes = await Promise.all(
      accepted.map(async (file) => {
        const outcome = await upload.mutateAsync({ file, isPublic })
        return outcome.ok ? [outcome.data] : []
      }),
    )
    const ready = outcomes.flat()
    if (ready.length > 0) notify.success(`${pluralize(ready.length, 'file')} uploaded and ready.`)
    return ready
  }

  return { uploadFiles, isUploading: upload.isPending }
}
