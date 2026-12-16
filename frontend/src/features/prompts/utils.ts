import type {
  AiTool,
  Prompt,
  PromptCategory,
  PromptFilters,
  PromptFormat,
  PromptSort,
} from './types'

export const AI_TOOL_LABEL: Record<AiTool, string> = {
  any: 'Any AI',
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini',
  copilot: 'Copilot',
  midjourney: 'Midjourney',
}

export const PROMPT_FORMAT_LABEL: Record<PromptFormat, string> = {
  text: 'Copy & paste',
  pdf: 'PDF',
  doc: 'Document',
  link: 'Doc link',
}

export const PROMPT_SORT_LABEL: Record<PromptSort, string> = {
  popular: 'Most used',
  newest: 'Newest',
  title: 'Title (A–Z)',
}

export const DEFAULT_PROMPT_FILTERS: PromptFilters = {
  q: '',
  category: '',
  tool: '',
  format: '',
  sort: 'popular',
}

const VARIABLE = /\{\{\s*([^{}]+?)\s*\}\}/g

/** The variables in a prompt, in order of first use: "Act as a {{role}}…" → ["role"]. */
export function promptVariables(body: string): string[] {
  return [...new Set([...body.matchAll(VARIABLE)].map((m) => m[1] ?? '').filter(Boolean))]
}

/** Fills `{{variables}}` with the learner's values; empty ones keep their `[name]` placeholder. */
export function fillPrompt(body: string, values: Readonly<Record<string, string>>): string {
  return body.replace(VARIABLE, (_, raw: string) => {
    const name = raw.trim()
    const value = values[name]?.trim()
    return value ? value : `[${name}]`
  })
}

/** Published prompts after search, filters and sort. Search covers title, summary, text and tags. */
export function filterPrompts(prompts: readonly Prompt[], filters: PromptFilters): Prompt[] {
  const q = filters.q.trim().toLowerCase()
  const list = prompts.filter(
    (p) =>
      p.status === 'published' &&
      (!filters.category || p.categoryId === filters.category) &&
      (!filters.tool || p.tools.includes(filters.tool) || p.tools.includes('any')) &&
      (!filters.format || p.format === filters.format) &&
      (!q || `${p.title} ${p.summary} ${p.body} ${p.tags.join(' ')}`.toLowerCase().includes(q)),
  )
  const sorters: Record<PromptSort, (a: Prompt, b: Prompt) => number> = {
    popular: (a, b) => b.uses - a.uses,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    title: (a, b) => a.title.localeCompare(b.title),
  }
  return list.toSorted(sorters[filters.sort])
}

/** Published prompts per category id (for the counts on the chips). */
export function countByCategory(prompts: readonly Prompt[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const p of prompts) {
    if (p.status === 'published') counts[p.categoryId] = (counts[p.categoryId] ?? 0) + 1
  }
  return counts
}

const https = (url: string | null) => url !== null && /^https:\/\/\S+$/.test(url)

/**
 * The first problem with a prompt the admin is saving, as a sentence, or `null`. The server runs
 * the same checks.
 */
export function promptProblem(
  prompt: Pick<
    Prompt,
    | 'title'
    | 'summary'
    | 'categoryId'
    | 'tools'
    | 'format'
    | 'body'
    | 'fileName'
    | 'linkUrl'
    | 'tags'
  >,
  categories: readonly PromptCategory[],
): string | null {
  const checks: (string | null)[] = [
    prompt.title.trim().length >= 5 && prompt.title.length <= 100
      ? null
      : 'Give the prompt a title of 5 to 100 characters.',
    prompt.summary.trim().length >= 10 && prompt.summary.length <= 240
      ? null
      : 'Describe what the prompt does in 10 to 240 characters.',
    categories.some((c) => c.id === prompt.categoryId) ? null : 'Choose a category.',
    prompt.tools.length > 0 ? null : 'Pick at least one AI tool (or “Any AI”).',
    prompt.format !== 'text' || prompt.body.trim().length >= 20
      ? null
      : 'Write the prompt text (at least 20 characters).',
    prompt.body.length <= 8000 ? null : 'Keep the prompt under 8000 characters.',
    (prompt.format !== 'pdf' && prompt.format !== 'doc') || prompt.fileName
      ? null
      : 'Upload the PDF or document.',
    prompt.format !== 'link' || https(prompt.linkUrl)
      ? null
      : 'Add the document link with a full https:// address.',
    prompt.tags.length <= 8 ? null : 'Use at most 8 tags.',
  ]
  return checks.find((c) => c !== null) ?? null
}

/** Category id from a name: "Career & jobs" → "pc_career-jobs". */
export function categoryIdFor(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `pc_${slug || 'category'}`
}
