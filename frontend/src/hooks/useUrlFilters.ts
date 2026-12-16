import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { useDebounce } from './useDebounce'

export type UrlFilterValue = string | boolean | readonly string[]
export type UrlFilters = Record<string, UrlFilterValue>

const same = (a: UrlFilterValue | undefined, b: UrlFilterValue | undefined) =>
  Array.isArray(a) && Array.isArray(b) ? a.join(',') === b.join(',') : a === b

/**
 * Filters kept in the URL (shareable, survive a refresh) plus a search box that updates the URL
 * 300 ms after typing stops.
 *
 * - `parse` reads the filters from the URL and must ignore unknown values (links can be edited).
 * - `update(patch)` writes only the changed keys: text and booleans equal to the default are
 *   removed (`true` is written as `1`); lists are always written (`goals=` = explicitly none), so a
 *   page can tell "not chosen yet" (use a personal default) from "cleared".
 * - `reset()` clears every filter and the search box.
 */
export function useUrlFilters<F extends UrlFilters>(params: {
  defaults: F
  parse: (search: URLSearchParams) => F
  /** The text filter that the search box drives (e.g. `q`). */
  searchKey: keyof F & string
}) {
  const { defaults, parse, searchKey } = params
  const [searchParams, setSearchParams] = useSearchParams()
  // `parse` may close over values like the learner's goals, so it is a dependency on purpose.
  const filters = useMemo(() => parse(searchParams), [parse, searchParams])
  const initialSearch = filters[searchKey]
  const [search, setSearch] = useState(typeof initialSearch === 'string' ? initialSearch : '')
  const debouncedSearch = useDebounce(search, 300)

  const update = (patch: Partial<F>) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(patch) as [string, UrlFilterValue][]) {
          if (Array.isArray(value)) next.set(key, value.join(','))
          else if (value === '' || value === false || same(value, defaults[key])) next.delete(key)
          else next.set(key, value === true ? '1' : String(value))
        }
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    if (debouncedSearch !== filters[searchKey])
      update({ [searchKey]: debouncedSearch } as Partial<F>)
    // Only react to the debounced text; `update` reads the latest URL itself.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const reset = () => {
    setSearch('')
    setSearchParams({}, { replace: true })
  }

  const isFiltered = search !== '' || searchParams.size > 0

  return { filters, update, reset, search, setSearch, isFiltered }
}
