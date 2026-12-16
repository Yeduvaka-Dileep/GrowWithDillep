import { useState } from 'react'

import { AppButton, AppDialog, AppSelect, Grid, Stack } from '@/components/ui'
import type { Exam } from '@/features/careers'
import { useCategories } from '@/features/catalog'
import { addDays, istEndOfDay, istStartOfDay, toIstDateInput } from '@/lib/date'

import { useAdminCourses } from '../../hooks/useAdminData'
import { useAdminCommand } from '../../hooks/useAdminCommand'
import { saveExam } from '../../store/commands/engagementCommands'
import { Text } from '../site/homepage/Text'

const blank = (categoryId: string): Exam => ({
  id: `exm_${Date.now().toString(36)}`,
  name: '',
  conductingBody: '',
  categoryId,
  applyStartsAt: istStartOfDay(toIstDateInput(new Date().toISOString())),
  applyEndsAt: istEndOfDay(toIstDateInput(addDays(Date.now(), 21))),
  examDate: null,
  officialUrl: 'https://',
  courseId: null,
  notes: '',
})

/** Add or edit an exam on the calendar (dates in India time). */
export function ExamDialog({ exam, onClose }: { exam: Exam | null; onClose: () => void }) {
  const categories = useCategories().data ?? []
  const [value, setValue] = useState<Exam>(() => exam ?? blank(categories[0]?.id ?? ''))
  const courses = useAdminCourses().data ?? []
  const save = useAdminCommand(saveExam, 'Exam saved. It is on the calendar now.')
  const set = (patch: Partial<Exam>) => setValue((v) => ({ ...v, ...patch }))
  const date = (iso: string | null) => (iso ? toIstDateInput(iso) : '')

  return (
    <AppDialog
      open
      onClose={onClose}
      title={exam ? `Edit ${exam.name}` : 'Add an exam'}
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton
            variant="contained"
            loading={save.isPending}
            onClick={async () => {
              if ((await save.mutateAsync({ exam: value })).ok) onClose()
            }}
          >
            Save exam
          </AppButton>
        </>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Text label="Exam name" value={value.name} onText={(name) => set({ name })} max={80} />
        <Text
          label="Conducted by"
          value={value.conductingBody}
          onText={(conductingBody) => set({ conductingBody })}
          max={80}
        />
        <AppSelect
          size="small"
          label="Goal"
          value={value.categoryId}
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          onChange={(categoryId) => set({ categoryId })}
        />
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Text
              label="Applications open"
              type="date"
              value={date(value.applyStartsAt)}
              onText={(d) => d && set({ applyStartsAt: istStartOfDay(d) })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Text
              label="Last date to apply"
              type="date"
              value={date(value.applyEndsAt)}
              onText={(d) => d && set({ applyEndsAt: istEndOfDay(d) })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Text
              label="Exam date (empty = TBA)"
              type="date"
              value={date(value.examDate)}
              onText={(d) => set({ examDate: d ? istStartOfDay(d) : null })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
        </Grid>
        <Text
          label="Official website"
          value={value.officialUrl}
          onText={(officialUrl) => set({ officialUrl })}
        />
        <AppSelect
          size="small"
          label="Course that prepares for it"
          value={value.courseId ?? ''}
          options={[
            { value: '', label: 'None' },
            ...courses.map((c) => ({ value: c.id, label: c.title })),
          ]}
          onChange={(courseId) => set({ courseId: courseId || null })}
        />
        <Text
          label="Notes (eligibility, pattern)"
          multiline
          value={value.notes}
          onText={(notes) => set({ notes })}
          max={300}
        />
      </Stack>
    </AppDialog>
  )
}
