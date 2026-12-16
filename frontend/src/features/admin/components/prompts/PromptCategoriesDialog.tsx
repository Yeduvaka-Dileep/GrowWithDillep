import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { useState } from 'react'

import { AppButton, AppDialog, AppIconButton, AppText, Stack } from '@/components/ui'
import { useAllPrompts, usePromptCategories } from '@/features/prompts'
import { pluralize } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { addPromptCategory, deletePromptCategory } from '../../store/commands/promptCommands'
import { Text } from '../site/homepage/Text'

/** Add or remove Prompt studio categories (only empty ones can be removed). */
export function PromptCategoriesDialog({ onClose }: { onClose: () => void }) {
  const categories = usePromptCategories().data ?? []
  const prompts = useAllPrompts().data ?? []
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('✨')
  const add = useAdminCommand(addPromptCategory, 'Category added.')
  const remove = useAdminCommand(deletePromptCategory, 'Category deleted.')
  const count = (id: string) => prompts.filter((p) => p.categoryId === id).length

  return (
    <AppDialog
      open
      onClose={onClose}
      title="Prompt categories"
      actions={<AppButton onClick={onClose}>Done</AppButton>}
    >
      <Stack spacing={1} component="ul" sx={{ p: 0, m: 0, listStyle: 'none' }}>
        {categories.map((c) => (
          <Stack
            key={c.id}
            component="li"
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <AppText variant="body2">
              {c.emoji} {c.name}{' '}
              <AppText component="span" variant="caption" color="text.secondary">
                · {pluralize(count(c.id), 'prompt')}
              </AppText>
            </AppText>
            <AppIconButton
              aria-label={`Delete ${c.name}`}
              color="error"
              disabled={count(c.id) > 0 || remove.isPending}
              onClick={() => void remove.mutateAsync({ id: c.id })}
            >
              <DeleteOutlinedIcon fontSize="small" />
            </AppIconButton>
          </Stack>
        ))}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 2, alignItems: 'flex-start' }}>
        <Text label="Emoji" value={emoji} onText={setEmoji} max={4} sx={{ width: 88 }} />
        <Text label="New category" value={name} onText={setName} max={40} />
        <AppButton
          startIcon={<AddIcon />}
          loading={add.isPending}
          disabled={name.trim().length < 2}
          onClick={async () => {
            if ((await add.mutateAsync({ name, emoji })).ok) setName('')
          }}
        >
          Add
        </AppButton>
      </Stack>
    </AppDialog>
  )
}
