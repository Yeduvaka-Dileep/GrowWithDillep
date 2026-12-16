import { QueryClientProvider } from '@tanstack/react-query'
import { SnackbarProvider } from 'notistack'
import { lazy, Suspense, type ReactNode } from 'react'
import { Provider as ReduxProvider } from 'react-redux'

import { queryClient } from '@/api/queryClient'
import { AuthBootstrap } from '@/features/auth'
import { store } from '@/store'

import { AppThemeProvider } from './AppThemeProvider'
import { ServerDataGate } from './ServerDataGate'

// Development only: a separate chunk that production users never download.
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })),
    )
  : () => null

/** Every app-wide provider, in dependency order. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <SnackbarProvider
            maxSnack={3}
            autoHideDuration={4000}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <AuthBootstrap />
            <ServerDataGate>{children}</ServerDataGate>
          </SnackbarProvider>
        </AppThemeProvider>
        <Suspense fallback={null}>
          {/* Bottom left: the WhatsApp chat button is on the right. */}
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </Suspense>
      </QueryClientProvider>
    </ReduxProvider>
  )
}
