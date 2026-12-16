import { z } from 'zod'

import { courseFields, lessonSchema, type CourseFormValues } from './courseSchema'

export const ALL_FIELDS_EMPTY = 'All fields are empty. Fill in at least one field.'

const text = (max: number) => z.string().trim().max(max, `At most ${max} characters`)

/**
 * Free resources: **no field is mandatory** (the server fills in a title, web address and lesson
 * names that were left out). Only the database's size limits and a working YouTube link are checked.
 */
export const freeResourceSchema = courseFields.extend({
  title: text(200),
  slug: z.string(),
  subtitle: z.string(),
  description: z.string(),
  categoryId: z.string(),
  language: text(60),
  instructorName: z.string(),
  instructorTitle: z.string(),
  instructorBio: z.string(),
  outcomes: z.string(),
  modules: z.array(
    z.object({
      moduleId: z.string(),
      title: text(200),
      lessons: z.array(
        lessonSchema.extend({ title: text(200), size: z.string(), text: text(100_000) }),
      ),
    }),
  ),
  // Free resources have no plans; the form's starter plan is never sent.
  plans: z.array(z.any()) as unknown as typeof courseFields.shape.plans,
})

/** True when nothing at all was filled in (level, language and status have starting values). */
export function isFormEmpty(v: CourseFormValues): boolean {
  const texts = [
    v.title,
    v.slug,
    v.subtitle,
    v.description,
    v.categoryId,
    v.imageUrl ?? '',
    v.instructorName,
    v.instructorTitle,
    v.instructorBio,
    v.outcomes,
    ...v.modules.flatMap((m) => [
      m.title,
      ...m.lessons.flatMap((l) => [
        l.title,
        l.size,
        l.kind === 'article' ? l.text : '',
        l.kind === 'video' ? l.youtubeUrl : '',
        l.file?.mediaId ?? '',
      ]),
    ]),
  ]
  const changedDefaults = v.level !== 'beginner' || !['', 'English'].includes(v.language.trim())
  return !changedDefaults && texts.every((value) => !value.trim())
}
