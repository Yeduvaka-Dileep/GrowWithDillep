import AddIcon from '@mui/icons-material/Add'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import { useMemo, useState } from 'react'

import {
  AppButton,
  AppChip,
  AppIconButton,
  AppSearchField,
  AppSelect,
  AppText,
  Box,
  Stack,
} from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import {
  PROMPT_FORMAT_LABEL,
  useAllPrompts,
  usePromptCategories,
  type Prompt,
} from '@/features/prompts'
import { useDocumentTitle } from '@/hooks'
import { formatDate } from '@/lib/format'

import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { promptsSheet } from '../exports'
import { PromptCategoriesDialog } from '../components/prompts/PromptCategoriesDialog'
import { PromptEditorDialog } from '../components/prompts/PromptEditorDialog'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { deletePrompt } from '../store/commands/promptCommands'

const ALL = { value: '', label: 'All' }

/** Prompt studio admin (admins and co-admins): the free prompts learners see at /prompts. */
export function PromptsAdminPage() {
  useDocumentTitle('Prompt studio')
  const prompts = useAllPrompts().data
  const categories = usePromptCategories().data ?? []
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<{ prompt: Prompt | null } | null>(null)
  const [isCategoriesOpen, setCategoriesOpen] = useState(false)
  const [deleting, setDeleting] = useState<Prompt | null>(null)
  const remove = useAdminCommand(deletePrompt, 'Prompt deleted.')
  const categoryOf = (id: string) => categories.find((c) => c.id === id)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (prompts ?? []).filter(
      (p) =>
        (!category || p.categoryId === category) &&
        (!status || p.status === status) &&
        (!q || `${p.title} ${p.summary} ${p.tags.join(' ')}`.toLowerCase().includes(q)),
    )
  }, [prompts, search, category, status])

  const columns: AppDataColumn<Prompt>[] = [
    {
      id: 'title',
      header: 'Prompt',
      primary: true,
      render: (p) => (
        <Box sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">
            {p.isFeatured ? '★ ' : ''}
            {p.title}
          </AppText>
          <AppText variant="caption" color="text.secondary">
            {categoryOf(p.categoryId)?.name ?? 'No category'}
          </AppText>
        </Box>
      ),
    },
    { id: 'format', header: 'Format', render: (p) => PROMPT_FORMAT_LABEL[p.format] },
    {
      id: 'status',
      header: 'Status',
      render: (p) => (
        <AppChip
          size="small"
          color={p.status === 'published' ? 'success' : 'default'}
          label={p.status === 'published' ? 'Published' : 'Draft'}
        />
      ),
    },
    { id: 'uses', header: 'Uses', align: 'right', render: (p) => p.uses },
    {
      id: 'updated',
      header: 'Updated',
      noWrap: true,
      showFrom: 'lg',
      render: (p) => formatDate(p.updatedAt),
    },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title="Prompt studio"
        subtitle="Free AI prompts for learners: text to copy, PDFs and documents, or document links."
        actions={
          <>
            <ExportExcelButton
              name="prompts"
              sheets={() => [promptsSheet(rows, (id) => categoryOf(id)?.name ?? '')]}
            />
            <AppButton startIcon={<CategoryOutlinedIcon />} onClick={() => setCategoriesOpen(true)}>
              Categories
            </AppButton>
            <AppButton
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setEditing({ prompt: null })}
            >
              Add prompt
            </AppButton>
          </>
        }
      />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
        <AppSearchField label="Search prompts" value={search} onChange={setSearch} fullWidth />
        <AppSelect
          size="small"
          label="Category"
          value={category}
          options={[ALL, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          onChange={setCategory}
          sx={{ minWidth: 180 }}
        />
        <AppSelect
          size="small"
          label="Status"
          value={status}
          options={[
            ALL,
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Draft' },
          ]}
          onChange={setStatus}
          sx={{ minWidth: 140 }}
        />
      </Stack>
      <AppDataTable
        label="Prompts"
        rows={rows}
        columns={columns}
        getRowId={(p) => p.id}
        actions={(p) => (
          <>
            <AppIconButton aria-label={`Edit ${p.title}`} onClick={() => setEditing({ prompt: p })}>
              <EditOutlinedIcon />
            </AppIconButton>
            <AppIconButton
              aria-label={`Delete ${p.title}`}
              color="error"
              onClick={() => setDeleting(p)}
            >
              <DeleteOutlinedIcon />
            </AppIconButton>
          </>
        )}
      />
      {editing ? (
        <PromptEditorDialog prompt={editing.prompt} onClose={() => setEditing(null)} />
      ) : null}
      {isCategoriesOpen ? (
        <PromptCategoriesDialog onClose={() => setCategoriesOpen(false)} />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this prompt?"
        message="It disappears from Prompt studio for everyone."
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return
          if ((await remove.mutateAsync({ id: deleting.id })).ok) setDeleting(null)
        }}
      />
    </AdminPage>
  )
}
