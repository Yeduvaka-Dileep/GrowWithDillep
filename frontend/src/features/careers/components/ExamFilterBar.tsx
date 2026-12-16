import {
  AppButton,
  AppChoiceChips,
  AppSearchField,
  AppSelect,
  AppSwitch,
  Grid,
  Stack,
} from '@/components/ui'

import type { ExamFilters, ExamPhase, ExamSort } from '../types'
import { EXAM_PHASE_LABEL, EXAM_SORT_LABEL, monthLabel } from '../utils'

export type ExamFilterBarProps = {
  /** Text in the search box (the URL follows after typing pauses). */
  search: string
  onSearchChange: (value: string) => void
  filters: ExamFilters
  goals: readonly { id: string; name: string }[]
  bodies: readonly string[]
  months: readonly string[]
  /** "Only my reminders" is offered to signed-in learners. */
  canFilterReminders: boolean
  isFiltered: boolean
  onChange: (patch: Partial<ExamFilters>) => void
  onReset: () => void
}

const PHASES = Object.keys(EXAM_PHASE_LABEL) as ExamPhase[]

/** Search, goals, stage, conducting body, exam month, sort and switches for the exam calendar. */
export function ExamFilterBar({
  search,
  onSearchChange,
  filters,
  goals,
  bodies,
  months,
  canFilterReminders,
  isFiltered,
  onChange,
  onReset,
}: ExamFilterBarProps) {
  return (
    <Stack spacing={2} sx={{ mb: 3 }} role="search" aria-label="Filter exams">
      <Grid container spacing={2} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <AppSearchField
            fullWidth
            label="Search exams"
            placeholder="Exam, board or post"
            value={search}
            onChange={onSearchChange}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <AppSelect<ExamPhase | ''>
            size="small"
            label="Stage"
            value={filters.phase}
            onChange={(phase) => onChange({ phase })}
            options={[
              { value: '', label: 'Any stage' },
              ...PHASES.map((p) => ({ value: p, label: EXAM_PHASE_LABEL[p] })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <AppSelect
            size="small"
            label="Exam month"
            value={filters.month}
            onChange={(month) => onChange({ month })}
            options={[
              { value: '', label: 'Any month' },
              ...months.map((m) => ({ value: m, label: monthLabel(m) })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <AppSelect
            size="small"
            label="Conducted by"
            value={filters.body}
            onChange={(body) => onChange({ body })}
            options={[
              { value: '', label: 'Any board' },
              ...bodies.map((b) => ({ value: b, label: b })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <AppSelect<ExamSort>
            size="small"
            label="Sort by"
            value={filters.sort}
            onChange={(sort) => onChange({ sort })}
            options={(Object.keys(EXAM_SORT_LABEL) as ExamSort[]).map((s) => ({
              value: s,
              label: EXAM_SORT_LABEL[s],
            }))}
          />
        </Grid>
      </Grid>
      <AppChoiceChips
        aria-label="Goals"
        options={goals.map((g) => ({ value: g.id, label: g.name }))}
        value={filters.goals}
        onChange={(next) => onChange({ goals: next })}
      />
      <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <AppSwitch
          label="Show finished exams"
          checked={filters.finished}
          disabled={filters.phase !== ''}
          onChange={(e) => onChange({ finished: e.target.checked })}
        />
        {canFilterReminders ? (
          <AppSwitch
            label="Only my reminders"
            checked={filters.mine}
            onChange={(e) => onChange({ mine: e.target.checked })}
          />
        ) : null}
        {isFiltered ? (
          <AppButton size="small" onClick={onReset}>
            Clear filters
          </AppButton>
        ) : null}
      </Stack>
    </Stack>
  )
}
