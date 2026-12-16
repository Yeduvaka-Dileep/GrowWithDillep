import { NavLink } from 'react-router'

import {
  AppText,
  AppTooltip,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@/components/ui'
import { useAuth } from '@/features/auth'

import { ADMIN_NAV } from './navItems'

export type AdminNavProps = {
  /** Icons only (desktop mini sidebar). Labels move into tooltips. */
  collapsed?: boolean
  /** Called after a link is chosen (closes the mobile drawer). */
  onNavigate?: () => void
}

/** Sidebar links in groups, filtered by the staff member's permissions. */
export function AdminNav({ collapsed = false, onNavigate }: AdminNavProps) {
  const { can } = useAuth()
  const groups = ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || can(item.permission)),
  })).filter((group) => group.items.length > 0)

  return (
    <Stack component="nav" aria-label="Admin" sx={{ flexGrow: 1, overflowY: 'auto', py: 1 }}>
      {groups.map((group, index) => (
        <List
          key={group.title ?? 'main'}
          dense
          aria-label={group.title ?? 'Main'}
          sx={{ px: 1, py: 0.5 }}
        >
          {group.title ? (
            collapsed ? (
              index > 0 ? (
                <Divider sx={{ my: 1, mx: 1 }} />
              ) : null
            ) : (
              <AppText
                component="p"
                variant="overline"
                color="text.secondary"
                sx={{ px: 1.5, pt: 1, lineHeight: 2.5 }}
              >
                {group.title}
              </AppText>
            )
          ) : null}
          {group.items.map(({ label, to, icon: Icon }) => {
            const link = (
              <ListItemButton
                key={to}
                component={NavLink}
                to={to}
                end={to === '/admin'}
                onClick={onNavigate}
                aria-label={collapsed ? label : undefined}
                sx={{
                  borderRadius: 2,
                  mb: 0.25,
                  minHeight: (t) => t.spacing(5),
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  px: 1.5,
                  '&.active': {
                    bgcolor: 'action.selected',
                    color: 'primary.main',
                    fontWeight: 600,
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 0, mr: collapsed ? 0 : 1.5 }}>
                  <Icon fontSize="small" />
                </ListItemIcon>
                {collapsed ? null : (
                  <ListItemText primary={label} slotProps={{ primary: { noWrap: true } }} />
                )}
              </ListItemButton>
            )
            return collapsed ? (
              <AppTooltip key={to} title={label} placement="right">
                {link}
              </AppTooltip>
            ) : (
              link
            )
          })}
        </List>
      ))}
    </Stack>
  )
}
