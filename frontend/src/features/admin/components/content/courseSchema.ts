import { z } from 'zod'

import type { Course, LessonKind, Product } from '@/features/catalog'
import { youtubeId } from '@/lib/youtube'

import type { CourseDraft } from '../../store/commands/contentCommands'
import { newId } from '../../utils'
import { planSchema, toPlanDrafts, toPlanForms } from './planSchema'

const LESSON_KINDS = ['video', 'audio', 'pdf', 'document', 'image', 'file', 'article'] as const

/** What the lesson "size" field means for each kind (minutes, pages, or nothing). */
export const LESSON_SIZE: Record<LessonKind, 'minutes' | 'pages' | null> = {
  video: 'minutes',
  audio: 'minutes',
  article: 'minutes',
  pdf: 'pages',
  document: 'pages',
  image: null,
  file: null,
}

const fileSchema = z.object({
  mediaId: z.string(),
  name: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
})

/** Fields shared with free resources (`freeResourceSchema.ts`). */
export const lessonSchema = z.object({
  lessonId: z.string(),
  title: z.string().trim().min(2, 'Enter a lesson title').max(120, 'Keep it under 120 characters'),
  kind: z.enum(LESSON_KINDS),
  size: z.string().regex(/^\d{0,4}$/, 'Whole number'),
  isPreview: z.boolean(),
  file: fileSchema.nullable(),
  /** Video lessons: a YouTube link instead of an uploaded file. */
  youtubeUrl: z
    .string()
    .refine(
      (link) => !link.trim() || youtubeId(link) !== null,
      'Paste a link to one YouTube video, e.g. https://www.youtube.com/watch?v=…',
    ),
  text: z.string().max(20000, 'At most 20000 characters'),
})

const moduleSchema = z.object({
  moduleId: z.string(),
  title: z.string().trim().min(2, 'Enter a module title').max(120, 'Keep it under 120 characters'),
  lessons: z.array(lessonSchema),
})

export const courseFields = z.object({
  title: z.string().trim().min(5, 'At least 5 characters').max(120, 'At most 120 characters'),
  slug: z
    .string()
    .trim()
    .min(3, 'At least 3 characters')
    .max(80, 'At most 80 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single dashes'),
  subtitle: z.string().trim().min(10, 'At least 10 characters').max(200, 'At most 200 characters'),
  description: z
    .string()
    .trim()
    .min(20, 'At least 20 characters')
    .max(5000, 'At most 5000 characters'),
  categoryId: z.string().min(1, 'Choose a category'),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  language: z.string().trim().min(2, 'Enter the language').max(60, 'Too long'),
  /** `public` = free course (downloadable), `paid` = sold through plans, protected. */
  visibility: z.enum(['public', 'paid']),
  status: z.enum(['draft', 'published', 'archived']),
  isFeatured: z.boolean(),
  imageUrl: z.string().nullable(),
  instructorName: z.string().trim().min(2, 'Enter the instructor’s name').max(80, 'Too long'),
  instructorTitle: z.string().trim().max(80, 'Too long'),
  instructorBio: z.string().trim().max(400, 'At most 400 characters'),
  outcomes: z.string().trim().max(2000, 'Too long'),
  modules: z.array(moduleSchema),
  plans: z.array(planSchema),
})

/** Paid courses: every detail is required; publishing needs a lesson and a plan. */
export const courseSchema = courseFields
  .refine((v) => v.visibility !== 'paid' || v.status !== 'published' || v.plans.length > 0, {
    path: ['plans'],
    message: 'Add at least one plan (price) before publishing a paid course.',
  })
  .refine((v) => v.plans.filter((p) => p.isRecommended).length <= 1, {
    path: ['plans'],
    message: 'Only one plan can be marked “Best value”.',
  })
  .refine((v) => v.status !== 'published' || v.modules.some((m) => m.lessons.length > 0), {
    path: ['status'],
    message: 'Add at least one lesson before publishing.',
  })

export type CourseFormValues = z.infer<typeof courseSchema>
export type LessonFormValues = CourseFormValues['modules'][number]['lessons'][number]

export const newLesson = (kind: LessonKind = 'video'): LessonFormValues => ({
  lessonId: newId('les'),
  title: '',
  kind,
  size: '',
  isPreview: false,
  file: null,
  youtubeUrl: '',
  text: '',
})

export const newModule = (): CourseFormValues['modules'][number] => ({
  moduleId: newId('mod'),
  title: '',
  lessons: [newLesson()],
})

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export function toFormValues(
  course: Course | null,
  product: Product | null,
  visibility: Course['visibility'] = 'paid',
): CourseFormValues {
  if (!course) {
    return {
      title: '',
      slug: '',
      subtitle: '',
      description: '',
      categoryId: '',
      level: 'beginner',
      language: 'English',
      visibility,
      status: 'draft',
      isFeatured: false,
      imageUrl: null,
      instructorName: '',
      instructorTitle: '',
      instructorBio: '',
      outcomes: '',
      modules: [newModule()],
      plans: toPlanForms(null),
    }
  }
  return {
    title: course.title,
    slug: course.slug,
    subtitle: course.subtitle,
    description: course.description.join('\n\n'),
    categoryId: course.categoryId,
    level: course.level,
    language: course.language,
    visibility: course.visibility,
    status: course.status,
    isFeatured: course.isFeatured,
    imageUrl: course.imageUrl,
    instructorName: course.instructor.name,
    instructorTitle: course.instructor.title,
    instructorBio: course.instructor.bio,
    outcomes: course.outcomes.join('\n'),
    modules: course.modules.map((m) => ({
      moduleId: m.id,
      title: m.title,
      lessons: m.lessons.map((l) => ({
        lessonId: l.id,
        title: l.title,
        kind: l.kind,
        size: String(l.pages ?? l.durationMin ?? ''),
        isPreview: l.isPreview,
        file: l.file ?? null,
        youtubeUrl: l.youtubeUrl ?? '',
        text: l.text ?? '',
      })),
    })),
    plans: toPlanForms(product),
  }
}

export function toDraft(id: string | null, v: CourseFormValues): CourseDraft {
  return {
    id,
    plans: v.visibility === 'paid' ? toPlanDrafts(v.plans) : [],
    title: v.title.trim(),
    slug: v.slug.trim(),
    subtitle: v.subtitle.trim(),
    description: v.description
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    categoryId: v.categoryId,
    level: v.level,
    language: v.language.trim(),
    visibility: v.visibility,
    status: v.status,
    isFeatured: v.isFeatured,
    imageUrl: v.imageUrl,
    instructor: {
      name: v.instructorName.trim(),
      title: v.instructorTitle.trim(),
      bio: v.instructorBio.trim(),
    },
    outcomes: lines(v.outcomes),
    modules: v.modules.map((m) => ({
      id: m.moduleId,
      title: m.title.trim(),
      lessons: m.lessons.map((l) => {
        const unit = LESSON_SIZE[l.kind]
        // Free resources accept any text here; only a whole number is kept.
        const size = /^\d+$/.test(l.size.trim()) ? Number(l.size) : undefined
        const youtubeUrl = l.kind === 'video' ? l.youtubeUrl.trim() : ''
        return {
          id: l.lessonId,
          title: l.title.trim(),
          kind: l.kind,
          isPreview: l.isPreview,
          ...(l.kind === 'article'
            ? { text: l.text.trim() }
            : { file: youtubeUrl ? null : l.file }),
          ...(youtubeUrl ? { youtubeUrl } : {}),
          ...(unit === 'minutes' && size !== undefined ? { durationMin: size } : {}),
          ...(unit === 'pages' && size !== undefined ? { pages: size } : {}),
        }
      }),
    })),
  }
}
