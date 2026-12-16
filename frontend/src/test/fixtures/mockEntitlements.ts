/**
 * MOCK "server" data: entitlements as `/me/library` (and the admin access API) would return them.
 * Dates are relative to page load so the demo always shows active, expiring and expired access.
 * User and resource ids match the auth and catalog mocks.
 */
import { addDays } from '@/lib/date'

import type { Entitlement, ResourceRef } from '@/features/library/types'

const now = Date.now()
const at = (days: number) => addDays(now, days)

const course = (id: string, slug: string, title: string): ResourceRef => ({
  id,
  type: 'course',
  title,
  slug,
  path: `/sec_courses/${id}/`,
})

export const MOCK_ENTITLEMENTS: Entitlement[] = [
  {
    id: 'ent_1001',
    userId: 'usr_student',
    resource: course('crs_ssc_cgl', 'ssc-cgl-complete-2027', 'SSC CGL 2027 — Complete Course'),
    status: 'active',
    source: 'purchase',
    productName: 'SSC CGL 2027 — 180 days',
    startsAt: at(-120),
    expiresAt: at(60),
    orderId: 'ord_8f3k2a',
  },
  {
    id: 'ent_1002',
    userId: 'usr_student',
    resource: course('crs_banking_po', 'banking-po-prelims-mains', 'Banking PO — Prelims + Mains'),
    status: 'active',
    source: 'purchase',
    productName: 'Banking PO — 90 days',
    startsAt: at(-86),
    expiresAt: at(4),
    orderId: 'ord_7d1m9q',
  },
  {
    id: 'ent_1003',
    userId: 'usr_student',
    resource: course(
      'crs_spoken_english',
      'spoken-english-confidence',
      'Spoken English with Confidence',
    ),
    status: 'active',
    source: 'purchase',
    productName: 'Spoken English — 30 days',
    startsAt: at(-42),
    expiresAt: at(-12),
    orderId: 'ord_2b6x4p',
  },
  {
    id: 'ent_1004',
    userId: 'usr_student',
    resource: course(
      'crs_reasoning',
      'logical-reasoning-masterclass',
      'Logical Reasoning Masterclass',
    ),
    status: 'active',
    source: 'admin_grant',
    productName: 'Scholarship access (granted by admin)',
    startsAt: at(-5),
    expiresAt: at(25),
    orderId: null,
    grantedBy: 'usr_admin',
  },
  // Other learners, so the admin dashboard and user list have real numbers.
  {
    id: 'ent_2001',
    userId: 'usr_1001',
    resource: course('crs_banking_po', 'banking-po-prelims-mains', 'Banking PO — Prelims + Mains'),
    status: 'active',
    source: 'purchase',
    productName: 'Banking PO — Prelims + Mains — 1 year',
    startsAt: at(-200),
    expiresAt: at(165),
    orderId: 'ord_9a1b2c',
  },
  {
    id: 'ent_2002',
    userId: 'usr_1002',
    resource: course(
      'crs_python',
      'python-for-absolute-beginners',
      'Python for Absolute Beginners',
    ),
    status: 'active',
    source: 'purchase',
    productName: 'Python for Absolute Beginners — 90 days',
    startsAt: at(-84),
    expiresAt: at(6),
    orderId: 'ord_3c4d5e',
  },
  {
    id: 'ent_2003',
    userId: 'usr_1004',
    resource: course('crs_ssc_cgl', 'ssc-cgl-complete-2027', 'SSC CGL 2027 — Complete Course'),
    status: 'active',
    source: 'purchase',
    productName: 'SSC CGL 2027 — 30 days',
    startsAt: at(-45),
    expiresAt: at(-15),
    orderId: 'ord_6f7g8h',
  },
  {
    id: 'ent_2004',
    userId: 'usr_1006',
    resource: course('crs_banking_po', 'banking-po-prelims-mains', 'Banking PO — Prelims + Mains'),
    status: 'revoked',
    source: 'purchase',
    productName: 'Banking PO — 90 days',
    startsAt: at(-30),
    expiresAt: at(60),
    orderId: 'ord_1j2k3l',
  },
  {
    id: 'ent_2005',
    userId: 'usr_1007',
    resource: course('crs_banking_po', 'banking-po-prelims-mains', 'Banking PO — Prelims + Mains'),
    status: 'active',
    source: 'admin_grant',
    productName: 'Scholarship access (granted by co-admin)',
    startsAt: at(-10),
    expiresAt: at(80),
    orderId: null,
    grantedBy: 'usr_coadmin',
  },
]
