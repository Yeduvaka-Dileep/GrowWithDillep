import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppSelector } from '@/store'

import { selectLegalPages, selectSiteConfig } from '../store/cmsSlice'
import type { LegalPage, SiteConfig } from '../types'

/** Site-wide settings managed by the admin. Loaded by `/bootstrap`. */
export function useSiteConfig(): QueryResult<SiteConfig> {
  return useServerQuery(useAppSelector(selectSiteConfig))
}

export function useLegalPage(slug: string | undefined): QueryResult<LegalPage> {
  const pages = useAppSelector(selectLegalPages)
  return useServerQuery(pages.find((page) => page.slug === slug))
}

/** All legal pages (terms, privacy, refunds…) for the admin editor and the footer. */
export function useLegalPages(): QueryResult<LegalPage[]> {
  return useServerQuery(useAppSelector(selectLegalPages))
}
