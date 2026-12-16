import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight'
import MenuIcon from '@mui/icons-material/Menu'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import { useEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useNavigation } from 'react-router'

import { MAIN_CONTENT_ID, ModeToggle, SkipLink } from '@/components/layout'
import {
  AppBar,
  AppButton,
  AppDrawer,
  AppIconButton,
  AppLinearProgress,
  AppText,
  AppTooltip,
  Box,
  Divider,
  Stack,
  Toolbar,
  useMediaQuery,
  useTheme,
} from '@/components/ui'
import { AccountMenu, ROLE_LABEL, useAuth } from '@/features/auth'
import { useSiteConfig } from '@/features/cms'
import { setDocumentTitleSiteName } from '@/hooks'

import { useNavCollapsed } from '../../hooks/useNavCollapsed'
import { AdminNav } from './AdminNav'

/** Sidebar widths in theme spacing units: 30 × 8 = 240 px open, 8 × 8 = 64 px icons only. */
const OPEN = 30
const MINI = 8

/**
 * Frame of the admin area: top bar, sidebar, page outlet. From `lg` the sidebar is permanent and
 * can be collapsed to icons (remembered in this browser); below `lg` it is a drawer.
 * The whole admin area is a separate lazy chunk that learners never download.
 */
export function AdminLayout() {
  const theme = useTheme()
  const isWide = useMediaQuery(theme.breakpoints.up('lg'))
  const { collapsed, toggle } = useNavCollapsed()
  const [isDrawerOpen, setDrawerOpen] = useState(false)
  const navigation = useNavigation()
  const { user } = useAuth()
  const { data: config } = useSiteConfig()
  const mini = isWide && collapsed
  const width = theme.spacing(mini ? MINI : OPEN)

  useEffect(() => {
    if (config) setDocumentTitleSiteName(`Admin · ${config.brand.name}`)
  }, [config])

  const sidebar = (
    <>
      <Toolbar variant="dense" />
      <AdminNav collapsed={mini} onNavigate={() => setDrawerOpen(false)} />
      <Divider />
      {mini ? null : user?.adminRole ? (
        <Stack sx={{ px: 2, pt: 1.5 }}>
          <AppText variant="caption" color="text.secondary">
            Signed in as
          </AppText>
          <AppText variant="body2" noWrap>
            {user.name} · {ROLE_LABEL[user.adminRole]}
          </AppText>
        </Stack>
      ) : null}
      {isWide ? (
        <Box sx={{ p: 1, display: 'flex', justifyContent: mini ? 'center' : 'flex-end' }}>
          <AppTooltip title={mini ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
            <AppIconButton
              aria-label={mini ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!mini}
              onClick={toggle}
              size="small"
            >
              {mini ? <KeyboardDoubleArrowRightIcon /> : <KeyboardDoubleArrowLeftIcon />}
            </AppIconButton>
          </AppTooltip>
        </Box>
      ) : null}
    </>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <SkipLink />
      {navigation.state === 'loading' ? (
        <AppLinearProgress
          aria-label="Loading page"
          sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 'tooltip', borderRadius: 0 }}
        />
      ) : null}
      <AppBar
        position="fixed"
        sx={{ zIndex: (t) => t.zIndex.drawer + 1, borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar variant="dense" sx={{ gap: 1, px: { xs: 1, sm: 2 } }}>
          <AppIconButton
            aria-label={isWide ? (mini ? 'Expand sidebar' : 'Collapse sidebar') : 'Open admin menu'}
            edge="start"
            color="inherit"
            onClick={isWide ? toggle : () => setDrawerOpen(true)}
          >
            <MenuIcon />
          </AppIconButton>
          <AppText
            variant="subtitle1"
            component="p"
            noWrap
            sx={{ flexGrow: 1, minWidth: 0, fontWeight: 700 }}
          >
            {config?.brand.name ?? 'Admin'}
            <AppText component="span" variant="subtitle1" color="text.secondary">
              {' '}
              · Admin
            </AppText>
          </AppText>
          <AppButton
            to="/"
            color="inherit"
            size="small"
            endIcon={<OpenInNewIcon fontSize="small" />}
            sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
          >
            View site
          </AppButton>
          <ModeToggle />
          <AccountMenu compact />
        </Toolbar>
      </AppBar>
      <Box
        component="aside"
        sx={{
          width: { xs: 0, lg: width },
          flexShrink: 0,
          transition: (t) => t.transitions.create('width'),
        }}
      >
        <AppDrawer
          variant={isWide ? 'permanent' : 'temporary'}
          open={isWide || isDrawerOpen}
          onClose={() => setDrawerOpen(false)}
          ModalProps={{ keepMounted: true }}
          slotProps={{
            paper: {
              sx: {
                width: isWide ? width : theme.spacing(OPEN),
                boxSizing: 'border-box',
                overflowX: 'hidden',
                transition: (t) => t.transitions.create('width'),
              },
            },
          }}
        >
          {sidebar}
        </AppDrawer>
      </Box>
      <Box
        component="main"
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        sx={{ flexGrow: 1, minWidth: 0, outline: 'none', bgcolor: 'background.default' }}
      >
        <Toolbar variant="dense" />
        <Outlet />
      </Box>
      <ScrollRestoration />
    </Box>
  )
}
