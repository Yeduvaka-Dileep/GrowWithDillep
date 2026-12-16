import { useLocation, useNavigate } from 'react-router'

import { AppTabs, Box, List, ListItemButton, ListItemIcon, ListItemText } from '@/components/ui'
import { useBreakpoint } from '@/hooks'

import { ACCOUNT_NAV, activeNavItem, type AccountNavItem } from './navItems'

/** Side list on desktop, scrolling tabs on phones and tablets. */
export function AccountNav({ items = ACCOUNT_NAV }: { items?: readonly AccountNavItem[] }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { isDesktop } = useBreakpoint()
  const active = activeNavItem(pathname, items)?.to ?? items[0]?.to ?? ''

  if (!isDesktop) {
    return (
      <Box component="nav" aria-label="Account" sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <AppTabs
          aria-label="Account pages"
          value={active}
          onChange={(to) => navigate(to)}
          tabs={items.map((item) => ({ value: item.to, label: item.label }))}
        />
      </Box>
    )
  }

  return (
    <Box component="nav" aria-label="Account" sx={{ position: 'sticky', top: 88 }}>
      <List>
        {items.map(({ to, label, icon: Icon }) => (
          <ListItemButton
            key={to}
            selected={to === active}
            aria-current={to === active ? 'page' : undefined}
            onClick={() => navigate(to)}
            sx={{ borderRadius: 2, mb: 0.5, minHeight: 44 }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  )
}
