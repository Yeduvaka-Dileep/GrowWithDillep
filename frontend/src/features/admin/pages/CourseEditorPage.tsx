import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useStore } from 'react-redux'
import { Navigate, useNavigate, useParams } from 'react-router'

import { NotFoundView, PageSkeleton, QueryView } from '@/components/feedback'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppText,
  Box,
  CardContent,
  Grid,
  notify,
  Stack,
} from '@/components/ui'
import { courseStats, selectProducts, type Course } from '@/features/catalog'
import { useDocumentTitle } from '@/hooks'
import { pluralize } from '@/lib/format'
import type { RootState } from '@/store'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { CourseDetailsFields } from '../components/content/CourseDetailsFields'
import { COURSE_KIND, kindOf, type CourseKind } from '../components/content/courseKinds'
import { CoursePlansEditor } from '../components/content/CoursePlansEditor'
import { CoursePublishingFields } from '../components/content/CoursePublishingFields'
import {
  courseSchema,
  toDraft,
  toFormValues,
  type CourseFormValues,
} from '../components/content/courseSchema'
import {
  ALL_FIELDS_EMPTY,
  freeResourceSchema,
  isFormEmpty,
} from '../components/content/freeResourceSchema'
import { CurriculumEditor } from '../components/content/CurriculumEditor'
import { useAdminCommand } from '../hooks/useAdminCommand'
import {
  useAdminCourse,
  useAdminCourses,
  useAdminProducts,
  useCatalogLookups,
} from '../hooks/useAdminData'
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard'
import { productForCourse, saveCourse } from '../store/commands/contentCommands'

/**
 * `/admin/courses/new` and `/admin/courses/:courseId` (paid courses); with `kind="free"`,
 * `/admin/free-resources/new` and `/admin/free-resources/:courseId`. An item opened in the other
 * module's address is sent to its own.
 */
export function CourseEditorPage({ kind = 'paid' }: { kind?: CourseKind }) {
  const { courseId } = useParams()
  const query = useAdminCourse(courseId)
  const config = COURSE_KIND[kind]
  if (!courseId) return <CourseEditor kind={kind} course={null} />
  return (
    <QueryView
      query={query}
      loading={<PageSkeleton variant="detail" />}
      notFound={
        <AdminPage>
          <NotFoundView
            title={`${config.Noun} not found`}
            description="It may have been deleted."
            backTo={config.base}
            backLabel={`Back to ${config.plural.toLowerCase()}`}
          />
        </AdminPage>
      }
    >
      {(course) =>
        kindOf(course) === kind ? (
          <CourseEditor key={course.id} kind={kind} course={course} />
        ) : (
          <Navigate to={`${COURSE_KIND[kindOf(course)].base}/${course.id}`} replace />
        )
      }
    </QueryView>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <AppText variant="h6" component="h2" sx={{ mb: 2 }}>
          {title}
        </AppText>
        {children}
      </CardContent>
    </AppCard>
  )
}

function CourseEditor({ kind, course }: { kind: CourseKind; course: Course | null }) {
  const isNew = course === null
  const isFree = kind === 'free'
  const config = COURSE_KIND[kind]
  const [isBlank, setBlank] = useState(false)
  useDocumentTitle(isNew ? `New ${config.noun}` : `Edit · ${course.title}`)
  const navigate = useNavigate()
  const { categories } = useCatalogLookups()
  const courses = useAdminCourses().data ?? []
  const products = useAdminProducts().data ?? []
  const save = useAdminCommand(saveCourse)
  const appStore = useStore<RootState>()
  const { control, handleSubmit, getValues, setValue, setError, reset, formState } =
    useForm<CourseFormValues>({
      resolver: zodResolver(isFree ? freeResourceSchema : courseSchema),
      defaultValues: toFormValues(
        course,
        course ? productForCourse(products, course.id) : null,
        config.visibility,
      ),
      mode: 'onBlur',
      reValidateMode: 'onChange',
    })
  const { blocker, allowNavigation } = useUnsavedChangesGuard(
    formState.isDirty && !formState.isSubmitting,
  )
  const title = useWatch({ control, name: 'title' })

  const onSubmit = handleSubmit(async (values) => {
    // Free resources have no mandatory field, but a completely empty one is not saved.
    const blank = isFree && isFormEmpty(values)
    setBlank(blank)
    if (blank) return
    // The server also checks this; checking first lets us show the message on the field.
    if (!isFree && courses.some((c) => c.slug === values.slug && c.id !== course?.id)) {
      setError(
        'slug',
        { message: 'Another course already uses this web address.' },
        { shouldFocus: true },
      )
      return
    }
    const outcome = await save.mutateAsync(toDraft(course?.id ?? null, values))
    if (!outcome.ok) return
    // Continue from what the server stored: the ids of new lessons and plans, and whatever it
    // filled in for a free resource.
    const stored = selectProducts(appStore.getState())
    const product = isFree ? null : productForCourse(stored, outcome.data.id)
    reset(toFormValues(outcome.data, product, config.visibility))
    if (isNew) {
      allowNavigation()
      navigate(`${config.base}/${outcome.data.id}`, { replace: true })
    }
    const lessons = courseStats(outcome.data).lessonCount
    notify.success(`Saved “${outcome.data.title}” (${pluralize(lessons, 'lesson')}).`)
  })

  return (
    <AdminPage>
      <AdminPageHeader
        title={isNew ? `New ${config.noun}` : `Edit ${config.noun}`}
        subtitle={
          isNew
            ? kind === 'paid'
              ? 'Details, files in any format, plans and prices, all in one place.'
              : 'Details and files in any format (PDFs, videos, notes, documents) that anyone can open. No field is mandatory.'
            : course.title
        }
        actions={
          !isNew && course.status === 'published' ? (
            <AppButton variant="outlined" to={`/courses/${course.slug}`}>
              View on site
            </AppButton>
          ) : null
        }
      />
      <Box
        component="form"
        noValidate
        onSubmit={onSubmit}
        aria-label={isNew ? `New ${config.noun}` : `Edit ${config.noun}`}
      >
        {isBlank ? (
          <AppAlert severity="error" sx={{ mb: 3 }} role="alert">
            {ALL_FIELDS_EMPTY}
          </AppAlert>
        ) : null}
        {Object.keys(formState.errors).length > 0 && formState.isSubmitted ? (
          <AppAlert severity="error" sx={{ mb: 3 }} role="alert">
            Some fields need attention. Check the highlighted fields below.
          </AppAlert>
        ) : null}
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Stack spacing={3}>
              <Section title="Details">
                <CourseDetailsFields
                  control={control}
                  categories={categories}
                  getValues={getValues}
                  setValue={setValue}
                  allOptional={isFree}
                />
              </Section>
              <Section title={kind === 'paid' ? 'Curriculum' : 'Files and lessons'}>
                <CurriculumEditor control={control} />
              </Section>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3}>
              <Section title="Publishing">
                <CoursePublishingFields control={control} title={title} />
              </Section>
              {kind === 'paid' ? (
                <Section title="Plans & prices">
                  <CoursePlansEditor control={control} />
                </Section>
              ) : (
                <AppAlert severity="info">
                  Free resource: anyone can open it; signed-in learners can download its files to
                  their device and print them.
                </AppAlert>
              )}
            </Stack>
          </Grid>
        </Grid>
        <Stack
          direction="row"
          spacing={1}
          sx={{
            position: 'sticky',
            bottom: 0,
            zIndex: 'appBar',
            justifyContent: 'flex-end',
            mt: 3,
            py: 1.5,
            borderTop: 1,
            borderColor: 'divider',
            bgcolor: 'background.default',
          }}
        >
          <AppButton to={config.base}>
            {formState.isDirty ? 'Cancel' : `Back to ${config.plural.toLowerCase()}`}
          </AppButton>
          <AppButton
            type="submit"
            variant="contained"
            loading={save.isPending || formState.isSubmitting}
          >
            {isNew ? `Create ${config.noun}` : 'Save changes'}
          </AppButton>
        </Stack>
      </Box>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        message={`Your changes to this ${config.noun} will be lost.`}
        confirmLabel="Leave"
        destructive
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </AdminPage>
  )
}
