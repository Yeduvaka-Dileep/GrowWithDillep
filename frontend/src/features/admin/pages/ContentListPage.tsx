import AddIcon from '@mui/icons-material/Add'
import VideoLibraryOutlinedIcon from '@mui/icons-material/VideoLibraryOutlined'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, AppSearchField, AppSelect, AppText, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import { useAuth } from '@/features/auth'
import { courseStats, type Course, type CourseStatus } from '@/features/catalog'
import { useDebounce, useDocumentTitle, useNow } from '@/hooks'
import { formatDate, pluralize } from '@/lib/format'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { coursesSheet } from '../exports'
import { CourseActions } from '../components/content/CourseActions'
import { CourseStatusChip } from '../components/content/CourseStatusChip'
import { COURSE_KIND, type CourseKind } from '../components/content/courseKinds'
import { useAdminCourses, useAllEntitlements, useCatalogLookups } from '../hooks/useAdminData'
import { activeLearnerCount } from '../store/commands/contentCommands'

type StatusFilter = CourseStatus | 'all'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'archived', label: 'Disabled' },
] as const

const SUBTITLE: Record<CourseKind, string> = {
  paid: 'Paid courses: details, files in any format, plans and prices. Learners study them inside their account.',
  free: 'Free notes, PDFs, videos and files anyone can open. Signed-in learners can download and print them.',
}

/**
 * `/admin/courses` (paid courses) and, with `kind="free"`, `/admin/free-resources` (free resources,
 * admin and co-admins only). Search, status filter, Excel export, and per-row edit / publish /
 * disable / delete.
 */
export function ContentListPage({ kind = 'paid' }: { kind?: CourseKind }) {
  const config = COURSE_KIND[kind]
  useDocumentTitle(config.plural)
  const navigate = useNavigate()
  const { can } = useAuth()
  const canWrite = can('content.write') && can(config.permission)
  const query = useAdminCourses()
  const entitlements = useAllEntitlements().data ?? []
  const { categories } = useCatalogLookups()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const status = (STATUS_OPTIONS.find((o) => o.value === params.get('status'))?.value ??
    'all') as StatusFilter
  const [q, setQ] = useState(params.get('q') ?? '')
  const debouncedQ = useDebounce(q, 300)

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value && value !== 'all') next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const rows = useMemo(() => {
    const term = debouncedQ.trim().toLowerCase()
    return (query.data ?? [])
      .filter((c) => c.visibility === config.visibility)
      .filter((c) => status === 'all' || c.status === status)
      .filter(
        (c) => !term || `${c.title} ${c.slug} ${c.instructor.name}`.toLowerCase().includes(term),
      )
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  }, [query.data, status, debouncedQ, config.visibility])

  const columns: AppDataColumn<Course>[] = [
    {
      id: 'title',
      header: config.Noun,
      primary: true,
      render: (c) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{c.title}</AppText>
          <AppText variant="caption" color="text.secondary">
            /courses/{c.slug}
          </AppText>
        </Stack>
      ),
    },
    { id: 'status', header: 'Status', render: (c) => <CourseStatusChip status={c.status} /> },
    {
      id: 'category',
      showFrom: 'lg',
      header: 'Category',
      render: (c) => categories.find((cat) => cat.id === c.categoryId)?.name ?? '—',
    },
    { id: 'lessons', header: 'Lessons', align: 'right', render: (c) => courseStats(c).lessonCount },
    kind === 'paid'
      ? {
          id: 'learners',
          header: 'Active learners',
          align: 'right',
          render: (c) => activeLearnerCount(c.id, entitlements, now),
        }
      : {
          id: 'learners',
          header: 'Learners',
          align: 'right',
          render: (c) => c.learnersCount.toLocaleString('en-IN'),
        },
    {
      id: 'updated',
      header: 'Updated',
      noWrap: true,
      showFrom: 'lg',
      render: (c) => formatDate(c.updatedAt),
    },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title={config.plural}
        subtitle={SUBTITLE[kind]}
        actions={
          <>
            <ExportExcelButton
              name={kind === 'paid' ? 'courses' : 'free-resources'}
              sheets={() => [coursesSheet(rows, config.plural)]}
            />
            {canWrite ? (
              <AppButton variant="contained" startIcon={<AddIcon />} to={`${config.base}/new`}>
                New {config.noun}
              </AppButton>
            ) : null}
          </>
        }
      />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <AppSearchField
          value={q}
          onChange={(value) => {
            setQ(value)
            updateParam('q', value.trim())
          }}
          label={`Search ${config.plural.toLowerCase()}`}
          sx={{ maxWidth: { sm: 360 } }}
        />
        <AppSelect
          size="small"
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => updateParam('status', value)}
          sx={{ maxWidth: { sm: 220 } }}
        />
      </Stack>
      <QueryView
        query={query}
        loading={<PageSkeleton variant="list" />}
        isEmpty={(data) => data.length === 0}
        empty={
          <EmptyState
            icon={<VideoLibraryOutlinedIcon fontSize="inherit" />}
            title={`No ${config.plural.toLowerCase()} yet`}
            description={`Create ${config.article}, add its files and publish it.`}
            action={
              canWrite ? (
                <AppButton variant="contained" to={`${config.base}/new`}>
                  New {config.noun}
                </AppButton>
              ) : undefined
            }
          />
        }
      >
        {() =>
          rows.length === 0 ? (
            <EmptyState
              title={`No ${config.plural.toLowerCase()} match`}
              description={`Try another search or status, or create ${config.article}.`}
            />
          ) : (
            <>
              <AppText variant="body2" color="text.secondary" sx={{ mb: 1.5 }} role="status">
                {pluralize(rows.length, config.noun)}
              </AppText>
              <AppDataTable
                label={config.plural}
                rows={rows}
                columns={columns}
                getRowId={(c) => c.id}
                onRowClick={canWrite ? (c) => navigate(`${config.base}/${c.id}`) : undefined}
                actions={
                  canWrite
                    ? (c) => (
                        <CourseActions
                          kind={kind}
                          course={c}
                          activeLearners={activeLearnerCount(c.id, entitlements, now)}
                        />
                      )
                    : undefined
                }
              />
            </>
          )
        }
      </QueryView>
    </AdminPage>
  )
}
