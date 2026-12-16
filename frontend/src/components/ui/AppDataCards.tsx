import { Card, CardActionArea, CardContent, Checkbox, Stack, Typography } from '@mui/material'

import type { AppDataTableProps } from './dataTableTypes'

/** Phone layout of AppDataTable: one card per row with "label: value" lines. */
export function AppDataCards<T>({
  rows,
  columns,
  getRowId,
  getRowLabel,
  label,
  onRowClick,
  actions,
  selection,
  sx,
}: AppDataTableProps<T>) {
  const primary = columns.find((c) => c.primary)
  const details = columns.filter((c) => !c.primary && !c.hideOnMobile)
  return (
    <Stack
      component="ul"
      aria-label={label}
      spacing={1.5}
      sx={[{ p: 0, m: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {rows.map((row) => {
        const id = getRowId(row)
        const content = (
          <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
            {primary ? <div>{primary.render(row)}</div> : null}
            <Stack spacing={0.5} sx={{ mt: primary ? 1 : 0 }}>
              {details.map((column) => (
                <Stack key={column.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                    {column.header}:
                  </Typography>
                  <Typography component="div" variant="body2" sx={{ minWidth: 0 }}>
                    {column.render(row)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        )
        return (
          <Card
            component="li"
            key={id}
            sx={{ listStyle: 'none', display: 'flex', alignItems: 'flex-start' }}
          >
            {selection ? (
              <Checkbox
                sx={{ mt: 0.5, ml: 0.5 }}
                checked={selection.selectedIds.includes(id)}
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
            ) : null}
            <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
              {onRowClick ? (
                <CardActionArea onClick={() => onRowClick(row)}>{content}</CardActionArea>
              ) : (
                content
              )}
              {actions ? (
                <Stack
                  direction="row"
                  sx={{ px: 2, pb: 1.5, gap: 1, flexWrap: 'wrap', alignItems: 'center' }}
                >
                  {actions(row)}
                </Stack>
              ) : null}
            </Stack>
          </Card>
        )
      })}
    </Stack>
  )
}
