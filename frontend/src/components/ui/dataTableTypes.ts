import type { Breakpoint, SxProps, Theme } from '@mui/material/styles'
import type { ReactNode } from 'react'

export type AppDataColumn<T> = {
  /** Stable column id (also the React key). */
  id: string
  header: string
  render: (row: T) => ReactNode
  align?: 'left' | 'right' | 'center'
  /** Shown as the card title on phones instead of a "label: value" line. */
  primary?: boolean
  /** Left out of the phone card (e.g. action buttons shown elsewhere). */
  hideOnMobile?: boolean
  /**
   * In table view, the column is shown only from this breakpoint up, so less important columns give
   * way on laptops instead of squeezing the table. Phone cards still show it.
   */
  showFrom?: Breakpoint
  /** Keep the cell on one line (dates, amounts). */
  noWrap?: boolean
}

/** Checkbox selection for bulk actions. */
export type AppDataSelection = {
  selectedIds: readonly string[]
  onChange: (ids: string[]) => void
  /** Rows that cannot be selected (e.g. restricted accounts). */
  isSelectable?: (id: string) => boolean
}

export type AppDataTableProps<T> = {
  rows: readonly T[]
  columns: readonly AppDataColumn<T>[]
  getRowId: (row: T) => string
  /** Accessible name of the table. */
  label: string
  /** Makes rows/cards clickable (e.g. open the detail page). */
  onRowClick?: (row: T) => void
  /** Per-row actions, shown in the last column and at the bottom of each phone card. */
  actions?: (row: T) => ReactNode
  selection?: AppDataSelection
  /** Short text for the row's checkbox label, e.g. the user's name. Defaults to the row id. */
  getRowLabel?: (row: T) => string
  /** Taller rows; tables are compact by default. */
  comfortable?: boolean
  sx?: SxProps<Theme>
}
