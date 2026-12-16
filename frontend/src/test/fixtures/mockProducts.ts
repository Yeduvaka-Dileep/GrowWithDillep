/**
 * MOCK "server" data: categories, the course section and the products (one per paid course, created
 * by the course editor) that `/catalog/*` would return.
 */
import type { Category, Price, Product, Section } from '@/features/catalog/types'

export const MOCK_CATEGORIES: Category[] = [
  { id: 'cat_govt', name: 'Government exams', slug: 'government-exams' },
  { id: 'cat_banking', name: 'Banking', slug: 'banking' },
  { id: 'cat_skills', name: 'Skills & careers', slug: 'skills-careers' },
  { id: 'cat_tech', name: 'Technology', slug: 'technology' },
]

export const MOCK_SECTIONS: Section[] = [
  {
    id: 'sec_courses',
    title: 'All courses',
    slug: 'all-courses',
    path: '/sec_courses/',
    visibility: 'paid',
  },
]

const price = (
  productId: string,
  id: string,
  label: string,
  rupees: number,
  compareAtRupees: number | null,
  validityDays: number | null,
  extra: Partial<Price> = {},
): Price => ({
  id,
  productId,
  label,
  amountPaise: rupees * 100,
  compareAtPaise: compareAtRupees === null ? null : compareAtRupees * 100,
  validityDays,
  fixedEndsAt: null,
  isRecommended: false,
  ...extra,
})

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prd_ssc_cgl',
    kind: 'course',
    name: 'SSC CGL 2027 — Complete Course',
    description: 'Full course access for the period you choose.',
    resourceIds: ['crs_ssc_cgl'],
    isActive: true,
    prices: [
      price('prd_ssc_cgl', 'prc_ssc_30', '30 days', 399, 799, 30),
      price('prd_ssc_cgl', 'prc_ssc_180', '180 days', 1499, 2999, 180, { isRecommended: true }),
      price('prd_ssc_cgl', 'prc_ssc_exam', 'Until exam day', 1199, 2499, null, {
        // 30 Jun 2027, 23:59:59 IST
        fixedEndsAt: '2027-06-30T18:29:59.000Z',
      }),
    ],
  },
  {
    id: 'prd_banking_po',
    kind: 'course',
    name: 'Banking PO — Prelims + Mains',
    description: 'Prelims and mains preparation with mock tests.',
    resourceIds: ['crs_banking_po'],
    isActive: true,
    prices: [
      price('prd_banking_po', 'prc_bank_90', '90 days', 999, 1999, 90, { isRecommended: true }),
      price('prd_banking_po', 'prc_bank_365', '1 year', 2499, 4999, 365),
    ],
  },
  {
    id: 'prd_reasoning',
    kind: 'course',
    name: 'Logical Reasoning Masterclass',
    description: 'Every reasoning topic asked in competitive exams.',
    resourceIds: ['crs_reasoning'],
    isActive: true,
    prices: [
      price('prd_reasoning', 'prc_reason_60', '60 days', 499, 999, 60, { isRecommended: true }),
    ],
  },
  {
    id: 'prd_spoken_english',
    kind: 'course',
    name: 'Spoken English with Confidence',
    description: 'Daily speaking practice and interview English.',
    resourceIds: ['crs_spoken_english'],
    isActive: true,
    prices: [
      price('prd_spoken_english', 'prc_eng_30', '30 days', 299, 599, 30),
      price('prd_spoken_english', 'prc_eng_90', '90 days', 699, 1499, 90, { isRecommended: true }),
    ],
  },
  {
    id: 'prd_python',
    kind: 'course',
    name: 'Python for Absolute Beginners',
    description: 'Learn programming from zero with hands-on projects.',
    resourceIds: ['crs_python'],
    isActive: true,
    prices: [
      price('prd_python', 'prc_py_90', '90 days', 1299, 2499, 90, { isRecommended: true }),
      price('prd_python', 'prc_py_365', '1 year', 2999, 5999, 365),
    ],
  },
]
