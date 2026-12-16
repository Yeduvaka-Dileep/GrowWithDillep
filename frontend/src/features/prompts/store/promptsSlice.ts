import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Prompt, PromptCategory } from '../types'

/**
 * Prompt studio from `/bootstrap` (`prompts`): published prompts for everyone, drafts too for
 * staff with `content.write`. The admin saves through `/admin/prompts`, then the data is reloaded.
 */
export type PromptsState = {
  categories: PromptCategory[]
  prompts: Prompt[]
}

const fromServer = (data: ServerData | null): PromptsState => ({
  categories: (data?.prompts.categories as PromptCategory[] | undefined) ?? [],
  prompts: (data?.prompts.prompts as Prompt[] | undefined) ?? [],
})

export const promptsSlice = createSlice({
  name: 'prompts',
  initialState: () => fromServer(latestServerData()),
  reducers: {
    /** The server counted a copy or open (`POST /prompts/:id/use`). */
    promptUsed: (state, action: PayloadAction<{ id: string; uses: number }>) => {
      const prompt = state.prompts.find((p) => p.id === action.payload.id)
      if (prompt) prompt.uses = action.payload.uses
    },
  },
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectPrompts: (state) => state.prompts,
    selectPromptCategories: (state) => state.categories,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof promptsSlice> {}
}

const injected = promptsSlice.injectInto(rootReducer)

export const { selectPrompts, selectPromptCategories } = injected.selectors
export const { promptUsed } = promptsSlice.actions
