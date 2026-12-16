import { useCallback } from 'react'

import { api } from '@/api/http'
import { useServerQuery } from '@/api/useServerQuery'
import { notify } from '@/components/ui'
import { useAuth, useRequireLogin } from '@/features/auth'
import { toErrorMessage } from '@/lib/errors'
import type { QueryResult } from '@/lib/query'
import { useAppDispatch, useAppSelector } from '@/store'

import { remindersSaved, selectExams, selectReminders } from '../store/careersSlice'
import type { Exam } from '../types'

const NONE: string[] = []

/** The exam calendar, loaded by `/bootstrap`. */
export function useExams(): QueryResult<Exam[]> {
  return useServerQuery(useAppSelector(selectExams))
}

/**
 * Exams this learner asked to be reminded about (dates show in their notifications). Visitors who
 * press "Remind me" are sent to log in first and come back to the calendar.
 */
export function useExamReminders() {
  const { user } = useAuth()
  const ids = useAppSelector(selectReminders)[user?.id ?? ''] ?? NONE
  const dispatch = useAppDispatch()
  const { requireLogin } = useRequireLogin()
  const toggle = useCallback(
    (examId: string) => {
      const userId = requireLogin()
      if (!userId) return
      api
        .post<string[]>(`/me/exam-reminders/${encodeURIComponent(examId)}`)
        .then((examIds) => dispatch(remindersSaved({ userId, examIds })))
        .catch((error: unknown) => notify.error(toErrorMessage(error)))
    },
    [dispatch, requireLogin],
  )
  return { ids, toggle }
}
