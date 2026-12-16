import { describe, expect, it } from 'vitest'

import { toFormValues } from './courseSchema'
import { freeResourceSchema, isFormEmpty } from './freeResourceSchema'

const blank = toFormValues(null, null, 'public')

describe('free resources', () => {
  it('an untouched form is empty but has no field errors', () => {
    expect(isFormEmpty(blank)).toBe(true)
    expect(freeResourceSchema.safeParse(blank).success).toBe(true)
  })

  it('any single field is enough', () => {
    expect(isFormEmpty({ ...blank, instructorName: 'Asha' })).toBe(false)
    expect(isFormEmpty({ ...blank, title: '   ' })).toBe(true)
    const modules = structuredClone(blank.modules)
    modules[0]!.lessons[0]!.youtubeUrl = 'https://youtu.be/dQw4w9WgXcQ'
    expect(isFormEmpty({ ...blank, modules })).toBe(false)
  })
})
