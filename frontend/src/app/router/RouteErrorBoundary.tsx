import { isRouteErrorResponse, useRouteError } from 'react-router'

import { ErrorState, NotFoundView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'

/** Catches errors thrown while rendering or loading a route. Never shows technical details. */
export function RouteErrorBoundary() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundView />
  if (import.meta.env.DEV) console.error(error)
  // A failed lazy chunk usually means a new version was deployed: reloading fetches it.
  return (
    <PageContainer>
      <ErrorState
        title="This page could not be shown"
        message="Something went wrong on our side. Reloading usually fixes it."
        onRetry={() => window.location.reload()}
      />
    </PageContainer>
  )
}
