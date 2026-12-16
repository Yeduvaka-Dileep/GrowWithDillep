import { combineSlices, configureStore, createAsyncThunk } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'

/**
 * The Redux store. It knows no feature: each feature slice injects itself with
 * `slice.injectInto(rootReducer)` and declares its state type by extending `LazyLoadedSlices`:
 *
 *   declare module '@/store' {
 *     export interface LazyLoadedSlices extends WithSlice<typeof mySlice> {}
 *   }
 *
 * This keeps the rule "shared code never imports features" (FRONTEND_RULES.md §3).
 */
// Extended by feature slices through module augmentation.
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type
export interface LazyLoadedSlices {}

export const rootReducer = combineSlices({}).withLazyLoadedSlices<LazyLoadedSlices>()

export type RootState = ReturnType<typeof rootReducer>

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState })
}

export const store = makeStore()

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  state: RootState
  dispatch: AppDispatch
  rejectValue: string
}>()
