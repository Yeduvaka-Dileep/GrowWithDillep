let next = 0

/** Gives list items stable editor keys (ids) that are stripped again before saving. */
export function withIds<T extends object>(items: readonly T[]): (T & { id: string })[] {
  return items.map((item) => ({ ...item, id: `row_${next++}` }))
}

export function withoutIds<T extends object>(items: readonly (T & { id: string })[]): T[] {
  return items.map(({ id: _id, ...item }) => item as unknown as T)
}
