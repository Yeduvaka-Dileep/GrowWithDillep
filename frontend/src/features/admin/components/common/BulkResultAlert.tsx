import { AppAlert, AppText, Stack } from '@/components/ui'
import { pluralize } from '@/lib/format'

import type { BulkResult } from '../../types'

export type BulkResultAlertProps = {
  result: BulkResult
  /** What was done, e.g. "Reminder sent". */
  doneLabel: string
  onClose: () => void
}

/** Outcome of a bulk action: how many were done, and who was skipped and why. */
export function BulkResultAlert({ result, doneLabel, onClose }: BulkResultAlertProps) {
  return (
    <AppAlert
      severity={result.skipped.length ? 'warning' : 'success'}
      onClose={onClose}
      sx={{ mb: 2 }}
      role="status"
    >
      <AppText variant="body2" sx={{ fontWeight: 600 }}>
        {doneLabel}: {pluralize(result.done.length, 'person', 'people')}
        {result.skipped.length ? `, ${result.skipped.length} skipped` : ''}.
      </AppText>
      {result.done.length ? <AppText variant="body2">{result.done.join(', ')}</AppText> : null}
      {result.skipped.length ? (
        <Stack component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
          {result.skipped.map((s) => (
            <AppText component="li" variant="body2" key={`${s.name}-${s.reason}`}>
              {s.name} — {s.reason}
            </AppText>
          ))}
        </Stack>
      ) : null}
    </AppAlert>
  )
}
