import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import type { ReactNode } from 'react'

import { AppButton, AppIconButton, AppText, Stack } from '@/components/ui'

import { MoveButtons } from '../MoveButtons'
import { moveItem } from '../moveItem'

export type ItemListEditorProps<T extends { id: string }> = {
  /** Singular name for buttons ("story", "slide"). */
  noun: string
  items: readonly T[]
  onChange: (items: T[]) => void
  /** A new item with starter content. */
  create: () => T
  /** Title in each item's bar (e.g. the learner's name). */
  title: (item: T, index: number) => string
  renderItem: (item: T, update: (patch: Partial<T>) => void) => ReactNode
  max?: number
}

/** Add, edit, reorder and delete the items of a list (slides, stories, questions…). */
export function ItemListEditor<T extends { id: string }>({
  noun,
  items,
  onChange,
  create,
  title,
  renderItem,
  max = 12,
}: ItemListEditorProps<T>) {
  const update = (id: string, patch: Partial<T>) =>
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  return (
    <Stack spacing={1.5}>
      {items.map((item, index) => {
        const name = title(item, index) || `${noun} ${index + 1}`
        return (
          <Stack
            key={item.id}
            spacing={1.5}
            sx={{
              p: 1.5,
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              bgcolor: 'background.default',
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}>
              <AppText variant="body2" sx={{ flexGrow: 1, fontWeight: 600 }} noWrap>
                {index + 1}. {name}
              </AppText>
              <MoveButtons
                index={index}
                count={items.length}
                name={name}
                onMove={(from, to) => onChange(moveItem(items, from, to))}
              />
              <AppIconButton
                size="small"
                aria-label={`Delete ${name}`}
                onClick={() => onChange(items.filter((i) => i.id !== item.id))}
              >
                <DeleteOutlineIcon fontSize="small" />
              </AppIconButton>
            </Stack>
            {renderItem(item, (patch) => update(item.id, patch))}
          </Stack>
        )
      })}
      <AppButton
        size="small"
        startIcon={<AddIcon />}
        disabled={items.length >= max}
        onClick={() => onChange([...items, create()])}
        sx={{ alignSelf: 'flex-start' }}
      >
        Add {noun}
      </AppButton>
    </Stack>
  )
}
