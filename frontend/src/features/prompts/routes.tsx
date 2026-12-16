import type { RouteObject } from 'react-router'

/** Public Prompt studio route (inside `SiteLayout`). Actions ask visitors to log in. */
export const promptsRoutes: RouteObject[] = [
  {
    path: 'prompts',
    lazy: async () => ({ Component: (await import('./pages/PromptStudioPage')).PromptStudioPage }),
  },
]
