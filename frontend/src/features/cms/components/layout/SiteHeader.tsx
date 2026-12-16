import { useLocation } from 'react-router'

import { ModeToggle } from '@/components/layout'
import { AppBar, AppButton, AppLink, Box, Container, Stack, Toolbar } from '@/components/ui'
import { AccountMenu, useAuth } from '@/features/auth'
import { CartButton } from '@/features/cart'
import { NotificationBell } from '@/features/notifications'
import { useBreakpoint } from '@/hooks'

import type { SiteConfig } from '../../types'
import { SiteImg } from '../media/SiteImg'
import { MobileNav } from './MobileNav'
import { isActivePath, visibleLinks } from './navUtils'

/**
 * Sticky top bar: brand, main menu (from site config), theme toggle, account. The menu has up to 8
 * links, so it is inline from `lg` and a drawer below that.
 */
export function SiteHeader({ config }: { config: SiteConfig }) {
  const { pathname } = useLocation()
  const { isAuthenticated } = useAuth()
  const { isWide, isMobile } = useBreakpoint()
  const links = visibleLinks(config.menu, isAuthenticated)

  return (
    <AppBar
      position="sticky"
      sx={(theme) => ({
        bgcolor: 'background.paper',
        borderBottom: `1px solid ${(theme.vars ?? theme).palette.divider}`,
        displayPrint: 'none',
      })}
    >
      <Container maxWidth="lg" disableGutters>
        <Toolbar sx={{ gap: 1, minHeight: { xs: 60, md: 68 } }}>
          <AppLink
            to="/"
            color="inherit"
            underline="none"
            variant="h6"
            sx={{
              fontWeight: 800,
              letterSpacing: '-0.02em',
              mr: 2,
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            {config.brand.logo ? (
              <SiteImg
                image={{ url: config.brand.logo.url, alt: '' }}
                eager
                sx={{ height: 32, width: 'auto' }}
              />
            ) : null}
            {config.brand.name}
          </AppLink>

          {isWide ? (
            <Stack component="nav" aria-label="Main" direction="row" spacing={0.25}>
              {links.map((link) => {
                const isActive = isActivePath(link.to, pathname)
                return (
                  <AppButton
                    key={link.to}
                    to={link.to}
                    color={isActive ? 'primary' : 'inherit'}
                    aria-current={isActive ? 'page' : undefined}
                    sx={{ fontWeight: isActive ? 700 : 500, px: 1.25, whiteSpace: 'nowrap' }}
                  >
                    {link.label}
                  </AppButton>
                )
              })}
            </Stack>
          ) : null}

          <Box sx={{ flexGrow: 1 }} />
          {isWide ? <ModeToggle /> : null}
          {isAuthenticated ? <NotificationBell /> : null}
          <CartButton />
          <AccountMenu compact={isMobile} />
          {isWide ? null : <MobileNav brandName={config.brand.name} links={links} />}
        </Toolbar>
      </Container>
    </AppBar>
  )
}
