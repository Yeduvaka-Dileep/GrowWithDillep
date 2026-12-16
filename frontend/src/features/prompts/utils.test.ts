import { describe, expect, it } from 'vitest'

import { MOCK_PROMPT_CATEGORIES } from '@/test/fixtures/mockPromptCategories'
import { MOCK_PROMPTS } from '@/test/fixtures/mockPrompts'
import type { Prompt } from './types'
import {
  categoryIdFor,
  countByCategory,
  DEFAULT_PROMPT_FILTERS,
  fillPrompt,
  filterPrompts,
  promptProblem,
  promptVariables,
} from './utils'

const ids = (list: Prompt[]) => list.map((p) => p.id)

describe('prompt templates', () => {
  it('finds each blank once, in order', () => {
    expect(promptVariables('Plan for {{exam}} on {{ date }}; again {{exam}}')).toEqual([
      'exam',
      'date',
    ])
  })

  it('fills blanks and keeps empty ones as [name]', () => {
    expect(fillPrompt('Explain {{topic}} for {{exam}}', { topic: 'Percentages' })).toBe(
      'Explain Percentages for [exam]',
    )
  })
})

describe('Prompt studio filters', () => {
  const drafts = [{ ...MOCK_PROMPTS[0]!, id: 'draft', status: 'draft' as const }]
  const all = [...MOCK_PROMPTS, ...drafts]
  const find = (patch: Partial<typeof DEFAULT_PROMPT_FILTERS>) =>
    ids(filterPrompts(all, { ...DEFAULT_PROMPT_FILTERS, ...patch }))

  it('shows only published prompts, most used first', () => {
    const list = find({})
    expect(list).not.toContain('draft')
    expect(list[0]).toBe('pr_intro')
  })

  it('searches text and tags, and filters by category, format and tool', () => {
    expect(find({ q: 'debugging' })).toEqual(['pr_debug'])
    expect(find({ category: 'pc_coding' }).sort()).toEqual(['pr_debug', 'pr_project_ideas'])
    expect(find({ format: 'pdf' })).toEqual(['pr_ca_pack'])
    // "Any AI" prompts work with every tool.
    expect(find({ tool: 'midjourney' })).toContain('pr_poster')
    expect(find({ tool: 'midjourney' })).toContain('pr_study_plan')
    expect(find({ tool: 'midjourney' })).not.toContain('pr_debug')
  })

  it('counts published prompts per category', () => {
    expect(countByCategory(all).pc_coding).toBe(2)
  })
})

describe('admin checks', () => {
  const base = MOCK_PROMPTS.find((p) => p.id === 'pr_debug')!
  it('accepts a complete prompt and explains the first problem', () => {
    expect(promptProblem(base, MOCK_PROMPT_CATEGORIES)).toBeNull()
    expect(promptProblem({ ...base, title: 'Hi' }, MOCK_PROMPT_CATEGORIES)).toMatch(/title/)
    expect(promptProblem({ ...base, tools: [] }, MOCK_PROMPT_CATEGORIES)).toMatch(/AI tool/)
    expect(
      promptProblem(
        { ...base, format: 'link', linkUrl: 'docs.google.com' },
        MOCK_PROMPT_CATEGORIES,
      ),
    ).toMatch(/https/)
    expect(
      promptProblem({ ...base, format: 'pdf', fileName: null }, MOCK_PROMPT_CATEGORIES),
    ).toMatch(/Upload/)
    expect(promptProblem({ ...base, categoryId: 'nope' }, MOCK_PROMPT_CATEGORIES)).toMatch(
      /category/,
    )
  })

  it('makes category ids from names', () => {
    expect(categoryIdFor('Career & jobs')).toBe('pc_career-jobs')
  })
})
