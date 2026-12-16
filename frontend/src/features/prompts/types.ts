/**
 * How a prompt is shared: `text` (copy it straight from the page), `pdf` or `doc` (an uploaded
 * file, e.g. a prompt pack) or `link` (a Google Doc / Notion page).
 */
export type PromptFormat = 'text' | 'pdf' | 'doc' | 'link'

/** Drafts are visible only in the admin panel. */
export type PromptStatus = 'draft' | 'published'

/** AI tools a prompt is written for ("Any AI" works everywhere). */
export type AiTool = 'any' | 'chatgpt' | 'claude' | 'gemini' | 'copilot' | 'midjourney'

/** An admin-managed group of prompts, shown as chips on the Prompt studio page. */
export type PromptCategory = {
  id: string
  name: string
  /** One emoji shown on the chip and cards. */
  emoji: string
}

/** A free AI prompt in the Prompt studio (admin and co-admins manage them). */
export type Prompt = {
  id: string
  title: string
  /** One or two sentences: what the prompt does. */
  summary: string
  categoryId: string
  tools: AiTool[]
  format: PromptFormat
  /**
   * The prompt itself (for `text`), or a short preview of the file / document. Variables are
   * written as `{{exam name}}`; the page asks for them before copying.
   */
  body: string
  /** Uploaded file name (`pdf` / `doc`). */
  fileName: string | null
  /** Where signed-in learners download the file (`/prompts/:id/file`); `null` without one. */
  fileUrl: string | null
  /** Admin editor only: the upload to attach when saving (`PUT /admin/prompts/:id`). */
  fileMediaId?: string | null
  /** `link` prompts: a full `https://` address (Google Docs, Notion…). */
  linkUrl: string | null
  tags: string[]
  isFeatured: boolean
  status: PromptStatus
  /** How many times learners copied or opened it (popularity sort). */
  uses: number
  createdAt: string
  updatedAt: string
}

export type PromptSort = 'popular' | 'newest' | 'title'

/** Prompt studio filters; kept in the URL (`?q&category&tool&format&sort`). */
export type PromptFilters = {
  q: string
  category: string
  tool: AiTool | ''
  format: PromptFormat | ''
  sort: PromptSort
}
