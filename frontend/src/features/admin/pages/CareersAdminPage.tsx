import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import { useMemo, useState } from 'react'

import { AppButton, AppChip, AppIconButton, AppSearchField, AppText, Box } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import {
  EXAM_PHASE_LABEL,
  examPhase,
  selectReminders,
  sortExams,
  useExams,
  type Exam,
} from '@/features/careers'
import { useDocumentTitle, useNow } from '@/hooks'
import { formatDate } from '@/lib/format'
import { useAppSelector } from '@/store'

import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { ExamDialog } from '../components/engagement/ExamDialog'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { deleteExam } from '../store/commands/engagementCommands'

/** The exam calendar learners see at /exams (and the homepage "Upcoming exams" block). */
export function CareersAdminPage() {
  useDocumentTitle('Exam calendar')
  const now = useNow()
  const exams = useExams().data
  const reminders = useAppSelector(selectReminders)
  const [search, setSearch] = useState('')
  const [editExam, setEditExam] = useState<{ exam: Exam | null } | null>(null)
  const [deleting, setDeleting] = useState<Exam | null>(null)
  const removeExam = useAdminCommand(deleteExam, 'Exam deleted.')
  const followers = (id: string) => Object.values(reminders).filter((l) => l.includes(id)).length

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sortExams(exams ?? [], now).filter(
      (e) => !q || `${e.name} ${e.conductingBody}`.toLowerCase().includes(q),
    )
  }, [exams, now, search])

  const columns: AppDataColumn<Exam>[] = [
    {
      id: 'name',
      header: 'Exam',
      primary: true,
      render: (e) => (
        <Box sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{e.name}</AppText>
          <AppText variant="caption" color="text.secondary">
            {e.conductingBody}
          </AppText>
        </Box>
      ),
    },
    {
      id: 'phase',
      header: 'Status',
      render: (e) => <AppChip size="small" label={EXAM_PHASE_LABEL[examPhase(e, now)]} />,
    },
    {
      id: 'apply',
      header: 'Apply',
      noWrap: true,
      render: (e) => `${formatDate(e.applyStartsAt)} – ${formatDate(e.applyEndsAt)}`,
    },
    {
      id: 'date',
      header: 'Exam',
      noWrap: true,
      showFrom: 'lg',
      render: (e) => (e.examDate ? formatDate(e.examDate) : 'TBA'),
    },
    { id: 'reminders', header: 'Reminders', align: 'right', render: (e) => followers(e.id) },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title="Exam calendar"
        subtitle="Keep dates current: learners get reminders from them, and the homepage shows the next exams for each goal."
        actions={
          <AppButton
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setEditExam({ exam: null })}
          >
            Add exam
          </AppButton>
        }
      />
      <AppSearchField
        label="Search exams"
        value={search}
        onChange={setSearch}
        sx={{ mb: 2, maxWidth: { sm: 360 } }}
        fullWidth
      />
      <AppDataTable
        label="Exams"
        rows={rows}
        columns={columns}
        getRowId={(e) => e.id}
        actions={(e) => (
          <>
            <AppIconButton aria-label={`Edit ${e.name}`} onClick={() => setEditExam({ exam: e })}>
              <EditOutlinedIcon />
            </AppIconButton>
            <AppIconButton
              aria-label={`Delete ${e.name}`}
              color="error"
              onClick={() => setDeleting(e)}
            >
              <DeleteOutlinedIcon />
            </AppIconButton>
          </>
        )}
      />
      {editExam ? <ExamDialog exam={editExam.exam} onClose={() => setEditExam(null)} /> : null}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this exam?"
        message="It disappears from the calendar, and reminders for it stop."
        confirmLabel="Delete"
        destructive
        loading={removeExam.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return
          const outcome = await removeExam.mutateAsync({ exam: deleting })
          if (outcome.ok) setDeleting(null)
        }}
      />
    </AdminPage>
  )
}
