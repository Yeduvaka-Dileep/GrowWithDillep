import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Category, Course, Product, Section } from '../types'

/**
 * The catalogue as `/bootstrap` returns it (`catalog`): published courses and plans for
 * everyone, drafts too for staff. The admin course editor saves through `/admin/courses`, then
 * the data is reloaded.
 */
export type CatalogState = {
  categories: Category[]
  sections: Section[]
  courses: Course[]
  products: Product[]
}

const fromServer = (data: ServerData | null): CatalogState => {
  const catalog = data?.catalog
  return {
    categories: (catalog?.categories as Category[] | undefined) ?? [],
    sections: (catalog?.sections as Section[] | undefined) ?? [],
    courses: (catalog?.courses as Course[] | undefined) ?? [],
    products: (catalog?.products as Product[] | undefined) ?? [],
  }
}

export const catalogSlice = createSlice({
  name: 'catalog',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectCategories: (state) => state.categories,
    selectSections: (state) => state.sections,
    selectCourses: (state) => state.courses,
    selectProducts: (state) => state.products,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof catalogSlice> {}
}

const injected = catalogSlice.injectInto(rootReducer)

export const { selectCategories, selectSections, selectCourses, selectProducts } =
  injected.selectors
