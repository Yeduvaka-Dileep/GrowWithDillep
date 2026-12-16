import AddIcon from '@mui/icons-material/Add'
import { useState } from 'react'

import { AppButton, AppMenu, ListItemText, MenuItem } from '@/components/ui'
import { SECTION_HINT, SECTION_LABEL, type HomeSectionType } from '@/features/cms'

const TYPES = Object.keys(SECTION_LABEL) as HomeSectionType[]

/** "Add block" button with every block type and a one-line hint. */
export function AddBlockMenu({
  onAdd,
  disabled,
}: {
  onAdd: (type: HomeSectionType) => void
  disabled?: boolean
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <AppButton
        variant="outlined"
        startIcon={<AddIcon />}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={anchor ? 'true' : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        Add block
      </AppButton>
      <AppMenu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        {TYPES.map((type) => (
          <MenuItem
            key={type}
            onClick={() => {
              onAdd(type)
              setAnchor(null)
            }}
            sx={{ whiteSpace: 'normal', maxWidth: 420 }}
          >
            <ListItemText primary={SECTION_LABEL[type]} secondary={SECTION_HINT[type]} />
          </MenuItem>
        ))}
      </AppMenu>
    </>
  )
}
