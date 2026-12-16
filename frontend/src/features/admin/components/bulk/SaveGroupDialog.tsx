import { useState } from 'react'

import { AppButton, AppDialog, AppText, AppTextField } from '@/components/ui'
import { pluralize } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { saveBatch } from '../../store/commands/bulkCommands'

export type SaveGroupDialogProps = { userIds: string[]; onClose: () => void }

/** Names the chosen people as a reusable group (a coaching batch, a scholarship group). */
export function SaveGroupDialog({ userIds, onClose }: SaveGroupDialogProps) {
  const [name, setName] = useState('')
  const save = useAdminCommand(saveBatch, (b) => `Saved the group “${b.name}”.`)
  const valid = name.trim().length >= 3
  return (
    <AppDialog
      open
      onClose={onClose}
      maxWidth="xs"
      title="Save as group"
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton
            variant="contained"
            disabled={!valid}
            loading={save.isPending}
            onClick={async () => {
              if ((await save.mutateAsync({ id: null, name, userIds })).ok) onClose()
            }}
          >
            Save group
          </AppButton>
        </>
      }
    >
      <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {pluralize(userIds.length, 'person', 'people')}. Load the group later from “Saved groups”.
      </AppText>
      <AppTextField
        label="Group name"
        fullWidth
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="SSC CGL — weekend batch"
        helperText={valid || !name ? ' ' : 'At least 3 characters'}
        error={Boolean(name) && !valid}
      />
    </AppDialog>
  )
}
