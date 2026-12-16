import { Link, type LinkProps } from '@mui/material'
import { Link as RouterLink } from 'react-router'

import { isExternalUrl, NEW_TAB } from '@/lib/links'

export type AppLinkProps = Omit<LinkProps, 'href'> & {
  /** In-app path (client-side navigation) or an external URL. */
  to: string
}

/** Email and phone links open the mail or phone app in place. */
const isAppLink = (to: string) => /^(mailto|tel):/.test(to)

/** Link for in-app routes (React Router) and external URLs (opens in a new tab safely). */
export function AppLink({ to, ...rest }: AppLinkProps) {
  if (isAppLink(to)) return <Link href={to} {...rest} />
  if (isExternalUrl(to)) return <Link href={to} {...NEW_TAB} {...rest} />
  return <Link component={RouterLink} to={to} {...rest} />
}
