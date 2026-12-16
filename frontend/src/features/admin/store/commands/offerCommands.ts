import { normalizeCode, type Coupon } from '@/features/checkout'

import { adminCommand, CommandError } from './adminCommand'

export type CouponDraft = Omit<Coupon, 'id' | 'redeemedBy' | 'createdAt'> & { id: string | null }

/** `POST /admin/offers` or `PUT /admin/offers/:id`. The server checks every rule again. */
export const saveCoupon = adminCommand(
  'saveCoupon',
  'products.write',
  (draft: CouponDraft, { api }): Promise<Coupon> => {
    const code = normalizeCode(draft.code)
    if (!/^[A-Z0-9]{3,20}$/.test(code)) {
      throw new CommandError('The code must be 3–20 letters or digits.')
    }
    const { id, ...body } = { ...draft, code }
    return id
      ? api.put<Coupon>(`/admin/offers/${encodeURIComponent(id)}`, body)
      : api.post<Coupon>('/admin/offers', body)
  },
)

export const deleteCoupon = adminCommand(
  'deleteCoupon',
  'products.write',
  async ({ id }: { id: string }, { api }) => {
    await api.delete(`/admin/offers/${encodeURIComponent(id)}`)
  },
)
