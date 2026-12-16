import { QueryClient } from '@tanstack/react-query'

/** Shared TanStack Query client with the defaults from FRONTEND_RULES.md §9. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
      mutations: { retry: 0 },
    },
  })
}

export const queryClient = createQueryClient()
