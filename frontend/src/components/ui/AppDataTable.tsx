import {
  Card,
  Checkbox,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useMediaQuery,
} from '@mui/material'
import { useTheme, type Breakpoint } from '@mui/material/styles'

import { AppDataCards } from './AppDataCards'
import type { AppDataTableProps } from './dataTableTypes'

export type { AppDataColumn, AppDataSelection, AppDataTableProps } from './dataTableTypes'

const showFrom = (breakpoint?: Breakpoint) =>
  breakpoint ? { display: { xs: 'none', [breakpoint]: 'table-cell' } } : undefined

/**
 * Data table that switches to a card list below `md` (FRONTEND_RULES §7.2), so there is never
 * sideways scrolling. Columns marked `showFrom` give way on narrower screens. Optional checkbox
 * selection for bulk actions. For very long server-paginated lists use AppDataGrid (MUI X).
 */
export function AppDataTable<T>(props: AppDataTableProps<T>) {
  const { rows, columns, getRowId, getRowLabel, label, onRowClick, actions, selection, sx } = props
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  if (!isDesktop) return <AppDataCards {...props} />

  const selectable = selection
    ? rows.map(getRowId).filter((id) => selection.isSelectable?.(id) ?? true)
    : []
  const selectedCount = selection
    ? selectable.filter((id) => selection.selectedIds.includes(id)).length
    : 0

  return (
    <TableContainer component={Card} sx={sx}>
      <Table aria-label={label} size={props.comfortable ? 'medium' : 'small'}>
        <TableHead>
          <TableRow>
            {selection ? (
              <TableCell padding="checkbox">
                <Checkbox
                  checked={selectable.length > 0 && selectedCount === selectable.length}
                  indeterminate={selectedCount > 0 && selectedCount < selectable.length}
                  disabled={selectable.length === 0}
                  onChange={(event) => selection.onChange(event.target.checked ? selectable : [])}
                  slotProps={{ input: { 'aria-label': 'Select all' } }}
                />
              </TableCell>
            ) : null}
            {columns.map((column) => (
              <TableCell
                key={column.id}
                align={column.align}
                sx={{ whiteSpace: 'nowrap', ...showFrom(column.showFrom) }}
              >
                {column.header}
              </TableCell>
            ))}
            {actions ? <TableCell align="right">Actions</TableCell> : null}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const id = getRowId(row)
            const isSelected = selection?.selectedIds.includes(id) ?? false
            return (
              <TableRow
                key={id}
                hover={Boolean(onRowClick)}
                selected={isSelected}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                sx={onRowClick ? { cursor: 'pointer' } : undefined}
              >
                {selection ? (
                  <TableCell padding="checkbox" onClick={(event) => event.stopPropagation()}>
                    <Checkbox
                      checked={isSelected}
                      disabled={selection.isSelectable ? !selection.isSelectable(id) : false}
                      onChange={(event) =>
                        selection.onChange(
                          event.target.checked
                            ? [...selection.selectedIds, id]
                            : selection.selectedIds.filter((x) => x !== id),
                        )
                      }
                      slotProps={{ input: { 'aria-label': `Select ${getRowLabel?.(row) ?? id}` } }}
                    />
                  </TableCell>
                ) : null}
                {columns.map((column) => (
                  <TableCell
                    key={column.id}
                    align={column.align}
                    sx={{
                      ...(column.noWrap ? { whiteSpace: 'nowrap' } : null),
                      ...showFrom(column.showFrom),
                    }}
                  >
                    {column.render(row)}
                  </TableCell>
                ))}
                {actions ? (
                  // Clicks on action buttons must not also open the row.
                  <TableCell align="right" onClick={(event) => event.stopPropagation()}>
                    <Stack
                      direction="row"
                      spacing={0.5}
                      sx={{ justifyContent: 'flex-end', alignItems: 'center' }}
                    >
                      {actions(row)}
                    </Stack>
                  </TableCell>
                ) : null}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
