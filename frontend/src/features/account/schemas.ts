import { z } from 'zod'

import { phoneField, strongPassword } from '@/features/auth'

const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters`)

/** Personal details on the profile page. A new email needs the current password. */
export const detailsSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
  email: z.email('Enter a valid email address'),
  phone: phoneField,
  currentPassword: z.string(),
})

export type DetailsFormValues = z.infer<typeof detailsSchema>

/** The goals step (after sign-up) and the profile's "Goals" tab. */
export const goalsSchema = z.object({
  interests: z.array(z.string()).min(1, 'Pick at least one goal'),
  learnerType: z.string(),
  qualification: z.string(),
  state: z.string(),
  city: optionalText(60),
  targetExam: optionalText(80),
})

export type GoalsFormValues = z.infer<typeof goalsSchema>

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: strongPassword,
    confirmPassword: z.string().min(1, 'Confirm the new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export type PasswordFormValues = z.infer<typeof passwordSchema>
