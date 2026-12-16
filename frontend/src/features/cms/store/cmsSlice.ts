import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import { normalizeSite } from '../normalizeSite'
import type { LegalPage, SiteConfig } from '../types'
import { EMPTY_SITE_CONFIG } from './emptySiteConfig'

/**
 * Site settings and legal pages, as `/bootstrap` returns them (`site`, `legalPages`). The admin
 * "Site settings" screens save through `/admin/site/*`, then the data is reloaded.
 */
export type CmsState = { config: SiteConfig; legalPages: LegalPage[] }

const fromServer = (data: ServerData | null): CmsState => ({
  config: data
    ? normalizeSite(
        data.site as SiteConfig,
        (data.catalog.categories as { id: string }[]).map((c) => c.id),
      )
    : EMPTY_SITE_CONFIG,
  legalPages: (data?.legalPages as LegalPage[] | undefined) ?? [],
})

export const cmsSlice = createSlice({
  name: 'cms',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectSiteConfig: (state) => state.config,
    selectLegalPages: (state) => state.legalPages,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof cmsSlice> {}
}

const injected = cmsSlice.injectInto(rootReducer)

export const { selectSiteConfig, selectLegalPages } = injected.selectors
