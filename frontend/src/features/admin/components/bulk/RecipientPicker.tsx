import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { useMemo, useState } from 'react'

import {
  AppAlert,
  AppButton,
  AppCheckbox,
  AppIconButton,
  AppSearchField,
  AppTabs,
  AppText,
  AppTextField,
  Box,
  Stack,
} from '@/components/ui'
import { pluralize } from '@/lib/format'

import { resolveEmails } from '../../bulk'
import type { AdminUserRow, UserBatch } from '../../types'
import { searchUsers } from '../../utils'

type Source = 'search' | 'paste' | 'groups'

export type RecipientPickerProps = {
  /** Learners that can be picked (staff are left out). */
  users: readonly AdminUserRow[]
  batches: readonly UserBatch[]
  selectedIds: readonly string[]
  onChange: (ids: string[]) => void
  onDeleteBatch: (batch: UserBatch) => void
}

/** Three ways to choose people: search and tick, paste emails, or load a saved group. */
export function RecipientPicker({
  users,
  batches,
  selectedIds,
  onChange,
  onDeleteBatch,
}: RecipientPickerProps) {
  const [source, setSource] = useState<Source>('search')
  const [q, setQ] = useState('')
  const [pasted, setPasted] = useState('')
  const [unknown, setUnknown] = useState<string[]>([])
  const found = useMemo(() => searchUsers(users, q), [users, q])
  const selected = new Set(selectedIds)
  const add = (ids: readonly string[]) => onChange([...new Set([...selectedIds, ...ids])])
  // "Select all shown" is a toggle: when every shown learner is already ticked, it unticks them.
  const allShownSelected = found.length > 0 && found.every((u) => selected.has(u.id))
  const toggleShown = () => {
    if (!allShownSelected) return add(found.map((u) => u.id))
    const shown = new Set(found.map((u) => u.id))
    onChange(selectedIds.filter((id) => !shown.has(id)))
  }

  return (
    <Stack spacing={2}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <AppTabs<Source>
          aria-label="How to choose people"
          value={source}
          onChange={setSource}
          tabs={[
            { value: 'search', label: 'Search' },
            { value: 'paste', label: 'Paste emails' },
            { value: 'groups', label: `Saved groups (${batches.length})` },
          ]}
        />
      </Box>
      {source === 'search' ? (
        <>
          <AppSearchField
            size="small"
            value={q}
            onChange={setQ}
            label="Search by name, email or phone"
          />
          <Stack direction="row" sx={{ gap: 1, justifyContent: 'space-between' }}>
            <AppText variant="body2" color="text.secondary">
              {pluralize(found.length, 'learner')}
            </AppText>
            <AppButton
              size="small"
              disabled={found.length === 0}
              aria-pressed={allShownSelected}
              onClick={toggleShown}
            >
              {allShownSelected ? 'Deselect all shown' : 'Select all shown'}
            </AppButton>
          </Stack>
          <Stack
            component="ul"
            aria-label="Learners"
            sx={{
              p: 0,
              m: 0,
              listStyle: 'none',
              maxHeight: (t) => t.spacing(40),
              overflowY: 'auto',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
            }}
          >
            {found.map((u) => (
              <Box
                component="li"
                key={u.id}
                sx={{
                  px: 1,
                  borderBottom: 1,
                  borderColor: 'divider',
                  '& .MuiFormControlLabel-root': { display: 'flex', m: 0 },
                  '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 },
                }}
              >
                <AppCheckbox
                  checked={selected.has(u.id)}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selectedIds, u.id]
                        : selectedIds.filter((id) => id !== u.id),
                    )
                  }
                  label={
                    <Stack sx={{ py: 0.5, minWidth: 0 }}>
                      <AppText variant="body2" sx={{ fontWeight: 600 }}>
                        {u.name}
                        {u.status === 'blocked' ? ' · Restricted' : ''}
                      </AppText>
                      <AppText
                        variant="caption"
                        color="text.secondary"
                        sx={{ wordBreak: 'break-all' }}
                      >
                        {u.email} · {u.activeAccess} active
                      </AppText>
                    </Stack>
                  }
                />
              </Box>
            ))}
          </Stack>
        </>
      ) : null}
      {source === 'paste' ? (
        <>
          <AppTextField
            label="Emails"
            multiline
            minRows={5}
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder={'priya@example.in\nrahul@example.in'}
            helperText="One per line, or separated by commas — a column copied from a spreadsheet works."
          />
          <AppButton
            variant="outlined"
            disabled={!pasted.trim()}
            onClick={() => {
              const { matched, unknown: notFound } = resolveEmails(pasted, users)
              add(matched.map((a) => a.id))
              setUnknown(notFound)
              setPasted(notFound.join('\n'))
            }}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add these people
          </AppButton>
          {unknown.length ? (
            <AppAlert severity="warning">
              {pluralize(unknown.length, 'email')} did not match a learner account and{' '}
              {unknown.length === 1 ? 'was' : 'were'} left in the box: {unknown.join(', ')}
            </AppAlert>
          ) : null}
        </>
      ) : null}
      {source === 'groups' ? (
        batches.length === 0 ? (
          <AppText color="text.secondary">
            No saved groups yet. Choose people, then “Save as group”.
          </AppText>
        ) : (
          <Stack component="ul" spacing={1} sx={{ p: 0, m: 0, listStyle: 'none' }}>
            {batches.map((b) => (
              <Stack
                component="li"
                key={b.id}
                direction="row"
                sx={{
                  gap: 1,
                  alignItems: 'center',
                  p: 1.5,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                }}
              >
                <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
                  <AppText variant="subtitle2">{b.name}</AppText>
                  <AppText variant="caption" color="text.secondary">
                    {pluralize(b.userIds.length, 'person', 'people')} · by {b.createdBy}
                  </AppText>
                </Stack>
                <AppButton size="small" variant="outlined" onClick={() => add(b.userIds)}>
                  Add
                </AppButton>
                <AppIconButton
                  size="small"
                  aria-label={`Delete group ${b.name}`}
                  onClick={() => onDeleteBatch(b)}
                >
                  <DeleteOutlinedIcon fontSize="small" />
                </AppIconButton>
              </Stack>
            ))}
          </Stack>
        )
      ) : null}
    </Stack>
  )
}
