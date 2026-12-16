import {
  promptProblem,
  selectPromptCategories,
  type Prompt,
  type PromptCategory,
} from '@/features/prompts'

import { adminCommand, CommandError } from './adminCommand'

const isFile = (prompt: Prompt) => prompt.format === 'pdf' || prompt.format === 'doc'

/** Create or update a Prompt studio prompt (`PUT /admin/prompts/:id`, `content.write`). */
export const savePrompt = adminCommand(
  'savePrompt',
  'content.write',
  ({ prompt }: { prompt: Prompt }, { getState, api }): Promise<Prompt> => {
    const problem = promptProblem(prompt, selectPromptCategories(getState()))
    if (problem) throw new CommandError(problem)
    return api.put<Prompt>(`/admin/prompts/${encodeURIComponent(prompt.id)}`, {
      title: prompt.title.trim(),
      summary: prompt.summary.trim(),
      categoryId: prompt.categoryId,
      tools: prompt.tools,
      format: prompt.format,
      body: prompt.body.trim(),
      fileName: isFile(prompt) ? prompt.fileName : null,
      fileMediaId: isFile(prompt) ? (prompt.fileMediaId ?? null) : null,
      linkUrl: prompt.format === 'link' ? (prompt.linkUrl?.trim() ?? null) : null,
      tags: [...new Set(prompt.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))],
      isFeatured: prompt.isFeatured,
      status: prompt.status,
    })
  },
)

export const deletePrompt = adminCommand(
  'deletePrompt',
  'content.write',
  async ({ id }: { id: string }, { api }) => {
    await api.delete(`/admin/prompts/${encodeURIComponent(id)}`)
  },
)

/** Add a category; the name must be new (case-insensitive). */
export const addPromptCategory = adminCommand(
  'addPromptCategory',
  'content.write',
  ({ name, emoji }: { name: string; emoji: string }, { api }) => {
    const clean = name.trim()
    if (clean.length < 2 || clean.length > 40) {
      throw new CommandError('Category names are 2 to 40 characters.')
    }
    return api.post<PromptCategory>('/admin/prompts/categories', {
      name: clean,
      emoji: emoji.trim() || '✨',
    })
  },
)

/** Delete an empty category (the server refuses while prompts use it). */
export const deletePromptCategory = adminCommand(
  'deletePromptCategory',
  'content.write',
  async ({ id }: { id: string }, { api }) => {
    await api.delete(`/admin/prompts/categories/${encodeURIComponent(id)}`)
  },
)
