/** Prompt studio data hooks: the prompts slice (filled by `/bootstrap`) in the `QueryResult` shape. */
import { useCallback, useMemo } from 'react'

import { api, getAccessToken } from '@/api/http'
import { useServerQuery } from '@/api/useServerQuery'
import { notify } from '@/components/ui'
import type { QueryResult } from '@/lib/query'
import { useAppDispatch, useAppSelector } from '@/store'

import { promptUsed, selectPromptCategories, selectPrompts } from '../store/promptsSlice'
import type { Prompt, PromptCategory, PromptFilters } from '../types'
import { filterPrompts } from '../utils'

export function usePromptCategories(): QueryResult<PromptCategory[]> {
  return useServerQuery(useAppSelector(selectPromptCategories))
}

/** Every prompt the viewer may see (staff also get drafts). */
export function useAllPrompts(): QueryResult<Prompt[]> {
  return useServerQuery(useAppSelector(selectPrompts))
}

/** Published prompts after search and filters (done in the browser: the list is small). */
export function usePrompts(filters: PromptFilters): QueryResult<Prompt[]> {
  const prompts = useAppSelector(selectPrompts)
  return useServerQuery(useMemo(() => filterPrompts(prompts, filters), [prompts, filters]))
}

/**
 * Copy a prompt's text to the clipboard and count the use (`POST /prompts/:id/use`, signed-in
 * learners only; a failed count is not worth an error message).
 */
export function usePromptActions() {
  const dispatch = useAppDispatch()
  const countUse = useCallback(
    (prompt: Prompt) => {
      if (!getAccessToken()) return
      api
        .post<{ uses: number }>(`/prompts/${encodeURIComponent(prompt.id)}/use`)
        .then(({ uses }) => dispatch(promptUsed({ id: prompt.id, uses })))
        .catch(() => undefined)
    },
    [dispatch],
  )
  const copy = useCallback(
    async (prompt: Prompt, text: string) => {
      try {
        await navigator.clipboard.writeText(text)
        countUse(prompt)
        notify.success('Prompt copied. Paste it into your AI tool.')
      } catch {
        notify.error('Could not copy. Select the text and copy it.')
      }
    },
    [countUse],
  )
  return { copy, markUsed: countUse }
}
