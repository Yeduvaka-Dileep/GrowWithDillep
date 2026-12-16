import { useId, useMemo, useState } from 'react'

import { AppButton, AppCheckbox, AppPaper, AppSearchField, AppText, Stack } from '@/components/ui'

export type MultiSelectOption = { value: string; label: string; hint?: string }

export type MultiSelectListProps = {
  label: string
  options: readonly MultiSelectOption[]
  value: readonly string[]
  onChange: (value: string[]) => void
  /** Explains what "nothing selected" means, e.g. "None selected = every product". */
  helperText?: string
  error?: string
  /** Show a search box when there are more options than this. */
  searchAbove?: number
}

/**
 * Checkbox list with optional search and **Select all / Deselect all** (both act on the options the
 * search shows), for choosing several items (courses, products, users).
 */
export function MultiSelectList({
  label,
  options,
  value,
  onChange,
  helperText,
  error,
  searchAbove = 8,
}: MultiSelectListProps) {
  const labelId = useId()
  const [q, setQ] = useState('')
  const visible = useMemo(() => {
    const query = q.trim().toLowerCase()
    return query
      ? options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(query))
      : options
  }, [options, q])
  const toggle = (optionValue: string, checked: boolean) =>
    onChange(checked ? [...value, optionValue] : value.filter((v) => v !== optionValue))
  const visibleValues = visible.map((o) => o.value)
  const allVisibleSelected =
    visibleValues.length > 0 && visibleValues.every((v) => value.includes(v))
  const selectAll = () => onChange([...new Set([...value, ...visibleValues])])
  const deselectAll = () => onChange(value.filter((v) => !visibleValues.includes(v)))

  return (
    <Stack spacing={1} role="group" aria-labelledby={labelId}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}
      >
        <AppText id={labelId} variant="subtitle2">
          {label} {value.length > 0 ? `(${value.length} selected)` : ''}
        </AppText>
        <Stack direction="row" spacing={0.5}>
          <AppButton
            size="small"
            disabled={allVisibleSelected}
            onClick={selectAll}
            aria-label={`Select all ${label}`}
          >
            Select all
          </AppButton>
          <AppButton
            size="small"
            color="inherit"
            disabled={!visibleValues.some((v) => value.includes(v))}
            onClick={deselectAll}
            aria-label={`Deselect all ${label}`}
          >
            Deselect all
          </AppButton>
        </Stack>
      </Stack>
      {options.length > searchAbove ? (
        <AppSearchField
          value={q}
          onChange={setQ}
          placeholder="Search"
          slotProps={{ htmlInput: { 'aria-label': `Search ${label}` } }}
        />
      ) : null}
      <AppPaper variant="outlined" sx={{ maxHeight: 240, overflowY: 'auto', px: 1.5, py: 0.5 }}>
        {visible.length === 0 ? (
          <AppText variant="body2" color="text.secondary" sx={{ py: 1 }}>
            Nothing matches.
          </AppText>
        ) : (
          <Stack>
            {visible.map((option) => (
              <AppCheckbox
                key={option.value}
                checked={value.includes(option.value)}
                onChange={(event) => toggle(option.value, event.target.checked)}
                label={
                  <span>
                    {option.label}
                    {option.hint ? (
                      <AppText component="span" variant="body2" color="text.secondary">
                        {' '}
                        · {option.hint}
                      </AppText>
                    ) : null}
                  </span>
                }
              />
            ))}
          </Stack>
        )}
      </AppPaper>
      {error || helperText ? (
        <AppText
          variant="caption"
          color={error ? 'error' : 'text.secondary'}
          role={error ? 'alert' : undefined}
        >
          {error ?? helperText}
        </AppText>
      ) : null}
    </Stack>
  )
}
