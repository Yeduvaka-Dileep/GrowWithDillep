import {
  Alert,
  AlertTitle,
  CircularProgress,
  LinearProgress,
  Skeleton,
  type AlertProps,
  type CircularProgressProps,
  type LinearProgressProps,
  type SkeletonProps,
} from '@mui/material'
import type { ReactNode } from 'react'

export type AppAlertProps = Omit<AlertProps, 'title'> & { title?: ReactNode }

export function AppAlert({ title, children, ...rest }: AppAlertProps) {
  return (
    <Alert {...rest}>
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      {children}
    </Alert>
  )
}

export type AppCircularProgressProps = CircularProgressProps

export function AppCircularProgress(props: AppCircularProgressProps) {
  return <CircularProgress {...props} />
}

export type AppLinearProgressProps = LinearProgressProps

export function AppLinearProgress(props: AppLinearProgressProps) {
  return <LinearProgress {...props} />
}

export type AppSkeletonProps = SkeletonProps

export function AppSkeleton(props: AppSkeletonProps) {
  return <Skeleton {...props} />
}
