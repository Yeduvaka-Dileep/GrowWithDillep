import { useCallback, useMemo } from 'react'

import { api } from '@/api/http'
import { useServerQuery } from '@/api/useServerQuery'
import { notify } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { toErrorMessage } from '@/lib/errors'
import type { QueryResult } from '@/lib/query'
import { useAppDispatch, useAppSelector } from '@/store'

import { downloadRemoved, downloadSaved, selectDownloads } from '../store/downloadsSlice'
import type { SavedDownload } from '../types'

/**
 * The signed-in learner's downloads (lessons saved to their account): loaded by `/bootstrap`,
 * changed with `POST /me/downloads` and `DELETE /me/downloads/:id`.
 */
export function useDownloads(): QueryResult<SavedDownload[]> & {
  isSaved: (lessonId: string) => boolean
  save: (courseId: string, lessonId: string) => void
  remove: (lessonId: string) => void
} {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const all = useAppSelector(selectDownloads)
  const mine = useMemo(() => all.filter((d) => d.userId === user?.id), [all, user])

  const save = useCallback(
    (courseId: string, lessonId: string) => {
      if (!user) return
      api
        .post<SavedDownload>('/me/downloads', { courseId, lessonId })
        .then((saved) => {
          dispatch(downloadSaved(saved))
          notify.success('Saved to your account. Open it any time from My downloads.')
        })
        .catch((error: unknown) => notify.error(toErrorMessage(error)))
    },
    [dispatch, user],
  )
  const remove = useCallback(
    (lessonId: string) => {
      const saved = mine.find((d) => d.lessonId === lessonId)
      if (!saved) return
      api
        .delete(`/me/downloads/${encodeURIComponent(saved.id)}`)
        .then(() => {
          dispatch(downloadRemoved({ id: saved.id }))
          notify.info('Removed from your downloads.')
        })
        .catch((error: unknown) => notify.error(toErrorMessage(error)))
    },
    [dispatch, mine],
  )

  return {
    ...useServerQuery(mine),
    isSaved: (lessonId) => mine.some((d) => d.lessonId === lessonId),
    save,
    remove,
  }
}
