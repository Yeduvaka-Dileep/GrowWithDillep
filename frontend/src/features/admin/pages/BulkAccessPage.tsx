import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import { AppButton, AppCard, AppText, CardContent, Grid, Stack } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDocumentTitle } from '@/hooks'
import { istEndOfDay } from '@/lib/date'
import { formatDate, pluralize } from '@/lib/format'

import { MAX_BULK_USERS } from '../bulk'
import { BulkActionForm } from '../components/bulk/BulkActionForm'
import {
  BULK_ACTION_LABEL,
  BULK_DEFAULTS,
  validateBulk,
  type BulkActionValues,
} from '../components/bulk/bulkAction'
import { RecipientPicker } from '../components/bulk/RecipientPicker'
import { SaveGroupDialog } from '../components/bulk/SaveGroupDialog'
import { SelectedPeople } from '../components/bulk/SelectedPeople'
import { BulkResultAlert } from '../components/common/BulkResultAlert'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { useAdminUsers, useCatalogLookups } from '../hooks/useAdminData'
import { useBatches } from '../hooks/useSalesData'
import { bulkAccess, bulkRestrict, deleteBatch } from '../store/commands/bulkCommands'
import type { BulkResult, UserBatch } from '../types'

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <AppCard sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
          {n}. {title}
        </AppText>
        {children}
      </CardContent>
    </AppCard>
  )
}

/** One sentence saying exactly what will happen, for the confirmation. */
function describe(v: BulkActionValues, count: number, contentTitle: string): string {
  const people = pluralize(count, 'person', 'people')
  switch (v.action) {
    case 'grant':
      return `Give ${people} access to ${contentTitle} ${v.durationType === 'days' ? `for ${v.days} days` : `until ${formatDate(istEndOfDay(v.endsOn))}`}.`
    case 'extend':
      return `Add ${v.days} days to the access ${people} have to ${contentTitle}.`
    case 'revoke':
      return `Remove the access ${people} have to ${contentTitle}. It stops at once.`
    case 'restrict':
      return `Restrict ${people}. They will not be able to log in.`
    case 'unrestrict':
      return `Lift the restriction on ${people}.`
  }
}

export function BulkAccessPage() {
  useDocumentTitle('Bulk access')
  const { can } = useAuth()
  const [params] = useSearchParams()
  const users = useAdminUsers().data
  const batches = useBatches().data ?? []
  const { resources } = useCatalogLookups()
  const learners = useMemo(() => (users ?? []).filter((u) => !u.adminRole), [users])
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => params.get('users')?.split(',').filter(Boolean) ?? [],
  )
  const [values, setValues] = useState(BULK_DEFAULTS)
  const [showErrors, setShowErrors] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [savingGroup, setSavingGroup] = useState(false)
  const [deleting, setDeleting] = useState<UserBatch | null>(null)
  const [result, setResult] = useState<{ label: string; result: BulkResult } | null>(null)
  const access = useAdminCommand(bulkAccess)
  const restrict = useAdminCommand(bulkRestrict)
  const removeBatch = useAdminCommand(deleteBatch, 'Group deleted.')

  const people = learners.filter((u) => selectedIds.includes(u.id))
  const contentTitle = resources.find((r) => r.id === values.resourceId)?.title ?? 'the content'
  const tooMany = people.length > MAX_BULK_USERS

  const run = async () => {
    const userIds = people.map((p) => p.id)
    const v = values
    const outcome =
      v.action === 'restrict' || v.action === 'unrestrict'
        ? await restrict.mutateAsync({
            userIds,
            restrict: v.action === 'restrict',
            reason: v.reason,
          })
        : await access.mutateAsync({
            userIds,
            action: v.action,
            resourceId: v.resourceId,
            validityDays:
              v.action === 'revoke' || (v.action === 'grant' && v.durationType === 'fixed')
                ? null
                : Number(v.days),
            fixedEndsAt:
              v.action === 'grant' && v.durationType === 'fixed' ? istEndOfDay(v.endsOn) : null,
            label: v.label,
          })
    setConfirming(false)
    if (outcome.ok) {
      setResult({ label: BULK_ACTION_LABEL[v.action], result: outcome.data })
      setShowErrors(false)
    }
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Bulk access"
        subtitle="Give, extend or remove access for many learners at once — a coaching batch, a scholarship group or a list from a spreadsheet."
      />
      {result ? (
        <BulkResultAlert
          result={result.result}
          doneLabel={result.label}
          onClose={() => setResult(null)}
        />
      ) : null}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Step n={1} title="Choose people">
            <Stack spacing={2.5}>
              <RecipientPicker
                users={learners}
                batches={batches}
                selectedIds={selectedIds}
                onChange={setSelectedIds}
                onDeleteBatch={setDeleting}
              />
              <SelectedPeople
                people={people}
                onRemove={(id) => setSelectedIds((ids) => ids.filter((x) => x !== id))}
                onClear={() => setSelectedIds([])}
                onSaveGroup={() => setSavingGroup(true)}
              />
            </Stack>
          </Step>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Step n={2} title="Choose what to do">
            <Stack spacing={2.5}>
              <BulkActionForm
                values={values}
                onChange={setValues}
                resources={resources}
                canRestrict={can('users.manage')}
                showErrors={showErrors}
              />
              <AppButton
                variant="contained"
                size="large"
                disabled={people.length === 0 || tooMany}
                onClick={() => {
                  setShowErrors(true)
                  if (Object.keys(validateBulk(values)).length === 0) setConfirming(true)
                }}
              >
                {people.length
                  ? `${BULK_ACTION_LABEL[values.action]} · ${pluralize(people.length, 'person', 'people')}`
                  : 'Choose people first'}
              </AppButton>
              {tooMany ? (
                <AppText variant="body2" color="error">
                  At most {MAX_BULK_USERS} people at a time.
                </AppText>
              ) : null}
            </Stack>
          </Step>
        </Grid>
      </Grid>
      <ConfirmDialog
        open={confirming}
        title={`${BULK_ACTION_LABEL[values.action]}?`}
        message={describe(values, people.length, contentTitle)}
        confirmLabel={BULK_ACTION_LABEL[values.action]}
        destructive={values.action === 'revoke' || values.action === 'restrict'}
        loading={access.isPending || restrict.isPending}
        onConfirm={() => void run()}
        onClose={() => setConfirming(false)}
      >
        <AppText variant="body2" color="text.secondary">
          People who cannot be changed (for example restricted accounts) are skipped and listed
          afterwards.
        </AppText>
      </ConfirmDialog>
      {savingGroup ? (
        <SaveGroupDialog userIds={people.map((p) => p.id)} onClose={() => setSavingGroup(false)} />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this group?"
        message={`“${deleting?.name}” is removed. The people in it and their access are not changed.`}
        confirmLabel="Delete group"
        destructive
        loading={removeBatch.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting && (await removeBatch.mutateAsync(deleting)).ok) setDeleting(null)
        }}
      />
    </AdminPage>
  )
}
