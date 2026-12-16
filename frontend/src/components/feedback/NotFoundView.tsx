import SearchOffIcon from '@mui/icons-material/SearchOff'

import { AppButton } from '@/components/ui'

import { EmptyState } from './EmptyState'

export type NotFoundViewProps = {
  title?: string
  description?: string
  backTo?: string
  backLabel?: string
}

export function NotFoundView({
  title = 'Page not found',
  description = 'The page you are looking for does not exist or has been moved.',
  backTo = '/',
  backLabel = 'Go to home page',
}: NotFoundViewProps) {
  return (
    <EmptyState
      icon={<SearchOffIcon fontSize="inherit" />}
      title={title}
      description={description}
      action={
        <AppButton variant="contained" to={backTo}>
          {backLabel}
        </AppButton>
      }
    />
  )
}
