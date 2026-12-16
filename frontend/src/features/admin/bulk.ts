/** Choosing the people for a bulk action. */
import type { Account } from '@/features/auth'

export type Recipients = {
  /** Accounts found, in the order given, without duplicates. */
  matched: Account[]
  /** Pasted entries that are not the email of any account. */
  unknown: string[]
}

/** Largest bulk action in one go (the server limits it too). */
export const MAX_BULK_USERS = 500

/**
 * Pasted text (emails separated by commas, spaces, semicolons or new lines, e.g. a column copied
 * from a spreadsheet) → the matching accounts and the entries that match nobody.
 */
export function resolveEmails(text: string, accounts: readonly Account[]): Recipients {
  const byEmail = new Map(accounts.map((a) => [a.email.toLowerCase(), a]))
  const matched = new Map<string, Account>()
  const unknown = new Set<string>()
  for (const raw of text.split(/[\s,;]+/)) {
    const entry = raw.trim().replace(/^<|>$/g, '').toLowerCase()
    if (!entry) continue
    const account = byEmail.get(entry)
    if (account) matched.set(account.id, account)
    else unknown.add(entry)
  }
  return { matched: [...matched.values()], unknown: [...unknown] }
}
