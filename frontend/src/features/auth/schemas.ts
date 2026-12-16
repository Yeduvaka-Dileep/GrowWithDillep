import { z } from 'zod'

import { normalizePhone, PASSWORD_RULES } from './utils'

export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const strongPassword = PASSWORD_RULES.reduce(
  (schema, rule) => schema.refine(rule.test, rule.message),
  z.string(),
)

/** Indian mobile number (stored as "+91 98450 12345"). */
export const phoneField = z
  .string()
  .trim()
  .refine((value) => normalizePhone(value) !== null, 'Enter a valid 10-digit mobile number')

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
    email: z.email('Enter a valid email address'),
    phone: phoneField,
    password: strongPassword,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    acceptTerms: z.boolean().refine(Boolean, 'You must accept the terms to continue'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export type RegisterFormValues = z.infer<typeof registerSchema>
