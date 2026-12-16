import { ThemeProvider } from '@mui/material/styles'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'

import { makeStore, type AppStore } from '@/store'
import { createAppTheme } from '@/theme'

const theme = createAppTheme({ preset: 'midnight_blue' })

type Options = {
  /** Start URL. */
  route?: string
  /** Use your own store, e.g. one with a signed-in user. */
  store?: AppStore
  /** Extra routes next to the rendered element (e.g. a /login page to assert redirects). */
  routes?: RouteObject[]
  /** Path pattern the element is mounted at; defaults to "*". */
  path?: string
}

/** Renders with Redux, theme and a memory router, like the real app. */
export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const { route = '/', store = makeStore(), routes = [], path = '*' } = options
  const router = createMemoryRouter([{ path, element: ui }, ...routes], {
    initialEntries: [route],
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>
          <RouterProvider router={router} />
        </ThemeProvider>
      </QueryClientProvider>
    </Provider>,
  )
  return { ...result, store, router }
}
