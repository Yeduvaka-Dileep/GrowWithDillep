import { describe, expect, it } from 'vitest'

import { addItem, MAX_CART_ITEMS, mergeItems, toggleId } from './utils'

const item = (priceId: string, productId: string, addedAt = '2026-12-01T00:00:00.000Z') => ({
  priceId,
  productId,
  addedAt,
})

describe('cart rules', () => {
  it('keeps one plan per course: a new plan of the same course replaces the old one', () => {
    const cart = addItem([item('prc_ssc_30', 'prd_ssc')], item('prc_ssc_180', 'prd_ssc'))
    expect(cart.map((i) => i.priceId)).toEqual(['prc_ssc_180'])
    expect(addItem(cart, item('prc_py_90', 'prd_py'))).toHaveLength(2)
  })

  it(`holds at most ${MAX_CART_ITEMS} plans`, () => {
    let cart = [item('p0', 'prd0')]
    for (let i = 1; i <= MAX_CART_ITEMS + 2; i += 1) cart = addItem(cart, item(`p${i}`, `prd${i}`))
    expect(cart).toHaveLength(MAX_CART_ITEMS)
  })

  it('merges a visitor cart at login; the newer choice wins for the same course', () => {
    const merged = mergeItems(
      [item('prc_ssc_30', 'prd_ssc', '2026-12-01T00:00:00.000Z')],
      [
        item('prc_ssc_180', 'prd_ssc', '2026-12-05T00:00:00.000Z'),
        item('prc_py_90', 'prd_py', '2026-12-04T00:00:00.000Z'),
      ],
    )
    expect(merged.map((i) => i.priceId).sort()).toEqual(['prc_py_90', 'prc_ssc_180'])
  })

  it('toggles wishlist ids', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b'])
  })
})
