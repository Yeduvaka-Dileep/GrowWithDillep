import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Exam } from '../types'

/**
 * The exam calendar (`/bootstrap` → `exams`) and "Remind me" lists by user: the learner's own
 * (`me.examReminders`), or everyone's for staff with `site.write` (`admin.examReminders`).
 */
export type CareersState = {
  exams: Exam[]
  reminders: Record<string, string[]>
}

const fromServer = (data: ServerData | null): CareersState => {
  const reminders = {
    ...((data?.admin?.examReminders as Record<string, string[]> | undefined) ?? {}),
  }
  const userId = data?.me?.userId as string | undefined
  if (userId) reminders[userId] = (data?.me?.examReminders as string[] | undefined) ?? []
  return { exams: (data?.exams as Exam[] | undefined) ?? [], reminders }
}

export const careersSlice = createSlice({
  name: 'careers',
  initialState: () => fromServer(latestServerData()),
  reducers: {
    /** The server's answer to "Remind me" (the user's whole list). */
    remindersSaved: (state, action: PayloadAction<{ userId: string; examIds: string[] }>) => {
      state.reminders[action.payload.userId] = action.payload.examIds
    },
  },
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectExams: (state) => state.exams,
    selectReminders: (state) => state.reminders,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof careersSlice> {}
}

const injected = careersSlice.injectInto(rootReducer)

export const { selectExams, selectReminders } = injected.selectors
export const { remindersSaved } = careersSlice.actions
