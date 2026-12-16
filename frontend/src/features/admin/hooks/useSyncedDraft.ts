import { useState } from 'react'

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * The editable copy behind a settings form, kept in step with the server's value.
 *
 * - Nothing edited: a change saved elsewhere (another admin, another tab) appears in the form.
 * - Being edited: the edits stay, and `changedElsewhere` tells the admin that saving replaces
 *   someone else's change.
 * - After a save (`markSaved`): the form shows what the server stored (trimmed texts, new ids).
 *
 * Forms that need a different shape while editing (row keys) pass `toDraft` and `fromDraft`.
 */
export function useSyncedDraft<S, D = S>(
  server: S,
  toDraft: (value: S) => D = (value) => value as unknown as D,
  fromDraft: (draft: D) => S = (draft) => draft as unknown as S,
) {
  const [draft, setDraft] = useState(() => toDraft(server))
  /** The server value the draft started from. */
  const [base, setBase] = useState(server)
  const value = fromDraft(draft)
  const dirty = !same(value, base)

  const load = () => {
    setBase(server)
    setDraft(toDraft(server))
  }
  if (!same(base, server) && (!dirty || same(value, server))) load()

  return {
    draft,
    setDraft,
    /** The draft in the server's shape, ready to save. */
    value,
    dirty,
    changedElsewhere: dirty && !same(base, server),
    reset: load,
    markSaved: () => setBase(value),
  }
}
