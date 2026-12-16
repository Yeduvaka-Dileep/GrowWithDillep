import { AppButton, AppChoiceChips, AppSelect, Grid, Stack } from '@/components/ui'

import type { AiTool, PromptCategory, PromptFilters, PromptFormat, PromptSort } from '../types'
import { AI_TOOL_LABEL, PROMPT_FORMAT_LABEL, PROMPT_SORT_LABEL } from '../utils'

export type PromptFilterBarProps = {
  filters: PromptFilters
  categories: readonly PromptCategory[]
  /** Published prompts per category id. */
  counts: Readonly<Record<string, number>>
  isFiltered: boolean
  onChange: (patch: Partial<PromptFilters>) => void
  onReset: () => void
}

const keys = <K extends string>(labels: Record<K, string>) => Object.keys(labels) as K[]

/** Category chips (with counts) and the tool, format and sort pickers. */
export function PromptFilterBar({
  filters,
  categories,
  counts,
  isFiltered,
  onChange,
  onReset,
}: PromptFilterBarProps) {
  return (
    <Stack spacing={2} sx={{ mb: 3 }} role="search" aria-label="Filter prompts">
      <AppChoiceChips
        aria-label="Categories"
        single
        options={categories
          .filter((c) => (counts[c.id] ?? 0) > 0)
          .map((c) => ({ value: c.id, label: `${c.emoji} ${c.name} · ${counts[c.id] ?? 0}` }))}
        value={filters.category ? [filters.category] : []}
        onChange={(next) => onChange({ category: next[0] ?? '' })}
      />
      <Grid container spacing={2} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, sm: 4, md: 3 }}>
          <AppSelect<AiTool | ''>
            size="small"
            label="Works with"
            value={filters.tool}
            onChange={(tool) => onChange({ tool })}
            options={[
              { value: '', label: 'Any tool' },
              ...keys(AI_TOOL_LABEL)
                .filter((t) => t !== 'any')
                .map((t) => ({ value: t, label: AI_TOOL_LABEL[t] })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 3 }}>
          <AppSelect<PromptFormat | ''>
            size="small"
            label="Format"
            value={filters.format}
            onChange={(format) => onChange({ format })}
            options={[
              { value: '', label: 'All formats' },
              ...keys(PROMPT_FORMAT_LABEL).map((f) => ({
                value: f,
                label: PROMPT_FORMAT_LABEL[f],
              })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 3 }}>
          <AppSelect<PromptSort>
            size="small"
            label="Sort by"
            value={filters.sort}
            onChange={(sort) => onChange({ sort })}
            options={keys(PROMPT_SORT_LABEL).map((s) => ({
              value: s,
              label: PROMPT_SORT_LABEL[s],
            }))}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 3 }} sx={{ display: 'flex', justifyContent: { md: 'flex-end' } }}>
          {isFiltered ? (
            <AppButton size="small" onClick={onReset}>
              Clear filters
            </AppButton>
          ) : null}
        </Grid>
      </Grid>
    </Stack>
  )
}
