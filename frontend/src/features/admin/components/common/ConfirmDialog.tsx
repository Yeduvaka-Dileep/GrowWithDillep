import type { ReactNode } from 'react'

import { AppButton, AppDialog, AppText } from '@/components/ui'

export type ConfirmDialogProps = {
  open: boolean
  title: string
  /** What will happen, in plain words. */
  message: ReactNode
  confirmLabel: string
  /** Red confirm button for destructive actions (delete, remove access). */
  destructive?: boolean
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
  /** Extra content (e.g. a reason field). */
  children?: ReactNode
  confirmDisabled?: boolean
}

/** "Are you sure?" dialog used before every destructive admin action. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  destructive = false,
  loading = false,
  onConfirm,
  onClose,
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="xs"
      actions={
        <>
          <AppButton onClick={onClose} disabled={loading}>
            Cancel
          </AppButton>
          <AppButton
            variant="contained"
            color={destructive ? 'error' : 'primary'}
            loading={loading}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AppButton>
        </>
      }
    >
      <AppText component="div" sx={{ mb: children ? 2 : 0 }}>
        {message}
      </AppText>
      {children}
    </AppDialog>
  )
}
