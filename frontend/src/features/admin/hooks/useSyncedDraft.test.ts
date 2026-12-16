import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useSyncedDraft } from './useSyncedDraft'

const setup = () =>
  renderHook(({ server }) => useSyncedDraft(server), {
    initialProps: { server: { text: 'one' } },
  })

describe('useSyncedDraft', () => {
  it('takes over a change made elsewhere while nothing is edited', () => {
    const { result, rerender } = setup()
    rerender({ server: { text: 'two' } })
    expect(result.current.draft).toEqual({ text: 'two' })
    expect(result.current.dirty).toBe(false)
  })

  it('keeps unsaved edits and says that someone else changed it', () => {
    const { result, rerender } = setup()
    act(() => result.current.setDraft({ text: 'mine' }))
    rerender({ server: { text: 'theirs' } })
    expect(result.current.draft).toEqual({ text: 'mine' })
    expect(result.current).toMatchObject({ dirty: true, changedElsewhere: true })
    act(() => result.current.reset())
    expect(result.current.draft).toEqual({ text: 'theirs' })
    expect(result.current).toMatchObject({ dirty: false, changedElsewhere: false })
  })

  it('shows what the server stored after a save', () => {
    const { result, rerender } = setup()
    act(() => result.current.setDraft({ text: ' mine ' }))
    rerender({ server: { text: 'mine' } })
    act(() => result.current.markSaved())
    expect(result.current.draft).toEqual({ text: 'mine' })
    expect(result.current).toMatchObject({ dirty: false, changedElsewhere: false })
  })
})
