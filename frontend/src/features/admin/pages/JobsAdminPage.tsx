import AddOutlinedIcon from '@mui/icons-material/AddOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import dayjs from 'dayjs'
import { useState } from 'react'

import { api } from '@/api/http'
import { queryClient } from '@/api/queryClient'
import { PageSkeleton, QueryView } from '@/components/feedback'
import {
  AppButton,
  AppChip,
  AppDialog,
  AppIconButton,
  AppPaper,
  AppSelect,
  AppSwitch,
  AppText,
  AppTextField,
  Grid,
  Stack,
  notify,
} from '@/components/ui'
import { jobKeys, useJobs, type JobPosting, type JobSector } from '@/features/jobs'
import { useDocumentTitle } from '@/hooks'

import { AdminPageHeader } from '../components/layout/AdminPageHeader'

type JobForm = {
  id: string
  title: string
  organization: string
  sector: JobSector
  category: string
  jobType: string
  workMode: string
  location: string
  batches: string
  qualification: string
  experience: string
  salaryText: string
  vacancies: string
  applyUrl: string
  summary: string
  description: string
  relatedCourseSlug: string
  deadlineAt: string
  isFeatured: boolean
  status: 'draft' | 'published'
}

const EMPTY_FORM: JobForm = {
  id: '',
  title: '',
  organization: '',
  sector: 'govt',
  category: 'SSC / Central Govt',
  jobType: 'Full-time',
  workMode: 'On-site',
  location: 'Pan India',
  batches: '2025, 2026',
  qualification: 'Any Graduate',
  experience: 'Fresher',
  salaryText: '',
  vacancies: '',
  applyUrl: 'https://',
  summary: '',
  description: '',
  relatedCourseSlug: '',
  deadlineAt: dayjs().add(14, 'day').format('YYYY-MM-DD'),
  isFeatured: false,
  status: 'published',
}

function toForm(job: JobPosting): JobForm {
  return {
    id: job.id,
    title: job.title,
    organization: job.organization,
    sector: job.sector,
    category: job.category,
    jobType: job.jobType,
    workMode: job.workMode,
    location: job.location,
    batches: job.batches.join(', '),
    qualification: job.qualification,
    experience: job.experience,
    salaryText: job.salaryText,
    vacancies: job.vacancies ? String(job.vacancies) : '',
    applyUrl: job.applyUrl,
    summary: job.summary,
    description: job.description,
    relatedCourseSlug: job.relatedCourseSlug ?? '',
    deadlineAt: dayjs(job.deadlineAt).format('YYYY-MM-DD'),
    isFeatured: job.isFeatured,
    status: job.status,
  }
}

export function JobsAdminPage() {
  useDocumentTitle('Job Notifications · Admin')
  const query = useJobs()
  const [form, setForm] = useState<JobForm | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!form) return
    setSaving(true)
    try {
      const id = form.id || `job_${Date.now()}`
      await api.put(`/admin/jobs/${id}`, {
        title: form.title,
        organization: form.organization,
        sector: form.sector,
        category: form.category,
        jobType: form.jobType,
        workMode: form.workMode,
        location: form.location,
        batches: form.batches
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        qualification: form.qualification,
        experience: form.experience,
        salaryText: form.salaryText,
        vacancies: form.vacancies ? Number(form.vacancies) : null,
        applyUrl: form.applyUrl,
        summary: form.summary,
        description: form.description,
        relatedCourseSlug: form.relatedCourseSlug || null,
        deadlineAt: `${form.deadlineAt}T18:29:00.000Z`,
        isFeatured: form.isFeatured,
        status: form.status,
      })
      await queryClient.invalidateQueries({ queryKey: jobKeys.all })
      notify.success('Job notification saved')
      setForm(null)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not save job')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (job: JobPosting) => {
    try {
      await api.delete(`/admin/jobs/${job.id}`)
      await queryClient.invalidateQueries({ queryKey: jobKeys.all })
      notify.success('Job notification deleted')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not delete job')
    }
  }

  return (
    <Stack spacing={3}>
      <AdminPageHeader
        title="Job Notifications"
        subtitle="Post Government and Private job openings with deadline, batch, and qualification filters."
        actions={
          <AppButton
            variant="contained"
            startIcon={<AddOutlinedIcon />}
            onClick={() => setForm(EMPTY_FORM)}
          >
            Post Job
          </AppButton>
        }
      />

      <QueryView query={query} loading={<PageSkeleton variant="list" />}>
        {(jobs) => (
          <Stack spacing={1.5}>
            {jobs.map((job) => (
              <AppPaper key={job.id} variant="outlined" sx={{ p: 2 }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                >
                  <Stack spacing={0.5}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <AppChip
                        size="small"
                        label={job.sector === 'govt' ? 'Government' : 'Private'}
                        color={job.sector === 'govt' ? 'primary' : 'secondary'}
                      />
                      <AppChip size="small" label={job.status} variant="outlined" />
                      <AppText variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {job.title}
                      </AppText>
                    </Stack>
                    <AppText variant="body2" color="text.secondary">
                      {job.organization} · {job.location} · Batches: {job.batches.join(', ') || 'All'} ·
                      Deadline: {dayjs(job.deadlineAt).format('DD MMM YYYY')}
                    </AppText>
                  </Stack>

                  <Stack direction="row" spacing={1}>
                    <AppIconButton aria-label="Edit job" onClick={() => setForm(toForm(job))}>
                      <EditOutlinedIcon />
                    </AppIconButton>
                    <AppIconButton
                      aria-label="Delete job"
                      color="error"
                      onClick={() => void remove(job)}
                    >
                      <DeleteOutlinedIcon />
                    </AppIconButton>
                  </Stack>
                </Stack>
              </AppPaper>
            ))}
          </Stack>
        )}
      </QueryView>

      <AppDialog
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit Job Notification' : 'Post Job Notification'}
        maxWidth="md"
        fullWidth
        actions={
          <>
            <AppButton onClick={() => setForm(null)}>Cancel</AppButton>
            <AppButton variant="contained" disabled={saving} onClick={() => void save()}>
              {saving ? 'Saving...' : 'Save Job'}
            </AppButton>
          </>
        }
      >
        {form ? (
          <Grid container spacing={2} sx={{ pt: 1 }}>
            <Grid size={{ xs: 12, sm: 8 }}>
              <AppTextField
                fullWidth
                label="Job Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <AppSelect<JobSector>
                fullWidth
                label="Sector"
                value={form.sector}
                onChange={(sector) => setForm({ ...form, sector })}
                options={[
                  { value: 'govt', label: 'Government' },
                  { value: 'private', label: 'Private' },
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Organization"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <AppTextField
                fullWidth
                label="Job Type"
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <AppTextField
                fullWidth
                label="Work Mode"
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Batches (comma separated)"
                value={form.batches}
                onChange={(e) => setForm({ ...form, batches: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Qualification"
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <AppTextField
                fullWidth
                label="Salary / Package"
                value={form.salaryText}
                onChange={(e) => setForm({ ...form, salaryText: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <AppTextField
                fullWidth
                type="date"
                label="Deadline"
                slotProps={{ inputLabel: { shrink: true } }}
                value={form.deadlineAt}
                onChange={(e) => setForm({ ...form, deadlineAt: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <AppSelect<'draft' | 'published'>
                fullWidth
                label="Status"
                value={form.status}
                onChange={(status) => setForm({ ...form, status })}
                options={[
                  { value: 'published', label: 'Published' },
                  { value: 'draft', label: 'Draft' },
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppTextField
                fullWidth
                label="Apply URL (https://...)"
                value={form.applyUrl}
                onChange={(e) => setForm({ ...form, applyUrl: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppTextField
                fullWidth
                label="Short Summary"
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppTextField
                fullWidth
                multiline
                minRows={3}
                label="Detailed Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppSwitch
                label="Featured job"
                checked={form.isFeatured}
                onChange={(_, checked) => setForm({ ...form, isFeatured: checked })}
              />
            </Grid>
          </Grid>
        ) : null}
      </AppDialog>
    </Stack>
  )
}
