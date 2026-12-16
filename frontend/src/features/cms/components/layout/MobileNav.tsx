import CloseIcon from '@mui/icons-material/Close'
import MenuIcon from '@mui/icons-material/Menu'
import { useState } from 'react'
import { useLocation } from 'react-router'

import { ModeToggle } from '@/components/layout'
import {
  AppDrawer,
  AppIconButton,
  AppText,
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Stack,
} from '@/components/ui'
import { useOpenLink } from '@/hooks'

import type { NavLink } from '../../types'
import { isActivePath } from './navUtils'

export type MobileNavProps = { brandName: string; links: readonly NavLink[] }

/** Hamburger menu + side drawer for phones and tablets. */
export function MobileNav({ brandName, links }: MobileNavProps) {
  const [isOpen, setOpen] = useState(false)
  const { pathname } = useLocation()
  const openLink = useOpenLink()

  const go = (to: string) => {
    setOpen(false)
    openLink(to)
  }

  return (
    <>
      <AppIconButton
        aria-label="Open menu"
        aria-expanded={isOpen}
        aria-controls="mobile-nav"
        onClick={() => setOpen(true)}
        color="inherit"
        hideTooltip
      >
        <MenuIcon />
      </AppIconButton>
      <AppDrawer anchor="right" open={isOpen} onClose={() => setOpen(false)}>
        <Box
          id="mobile-nav"
          component="nav"
          aria-label="Main"
          sx={{ width: { xs: '85vw', sm: 320 }, maxWidth: 360 }}
        >
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1 }}
          >
            <AppText variant="h6" component="p" sx={{ fontWeight: 800 }}>
              {brandName}
            </AppText>
            <AppIconButton aria-label="Close menu" onClick={() => setOpen(false)} hideTooltip>
              <CloseIcon />
            </AppIconButton>
          </Stack>
          <Divider />
          <List>
            {links.map((link) => {
              const isActive = isActivePath(link.to, pathname)
              return (
                <ListItemButton
                  key={link.to}
                  selected={isActive}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => go(link.to)}
                  sx={{ minHeight: 48 }}
                >
                  <ListItemText primary={link.label} />
                </ListItemButton>
              )
            })}
          </List>
          <Divider />
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1 }}
          >
            <AppText variant="body2">Theme</AppText>
            <ModeToggle />
          </Stack>
        </Box>
      </AppDrawer>
    </>
  )
}
