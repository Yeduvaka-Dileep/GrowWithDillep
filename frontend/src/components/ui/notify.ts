import { enqueueSnackbar } from 'notistack'

/**
 * Toast notifications (wraps notistack). Callable from anywhere, including thunks:
 * `notify.success('Purchase complete')`.
 */
export const notify = {
  success: (message: string) => enqueueSnackbar(message, { variant: 'success' }),
  error: (message: string) => enqueueSnackbar(message, { variant: 'error' }),
  info: (message: string) => enqueueSnackbar(message, { variant: 'info' }),
  warning: (message: string) => enqueueSnackbar(message, { variant: 'warning' }),
}
