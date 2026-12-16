import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { AppButton, AppIconButton, AppSelect, AppTextField, Stack } from '@/components/ui'
import type { NavLink } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { saveMenu } from '../../store/commands/siteCommands'
import { MoveButtons } from './MoveButtons'
import { moveItem } from './moveItem'
import { SettingsCard } from './SettingsCard'

type Audience = NonNullable<NavLink['audience']>

const AUDIENCE = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'guests', label: 'Only visitors' },
  { value: 'members', label: 'Only logged-in' },
] as const

/** A menu row with a key that stays the same while rows are moved or removed. */
type Row = NavLink & { key: number }

let nextKey = 0
const toRows = (menu: readonly NavLink[]): Row[] =>
  menu.map((link) => ({ ...link, key: nextKey++ }))
const toLinks = (rows: readonly Row[]): NavLink[] => rows.map(({ key: _key, ...link }) => link)

/** The links in the site header, in order, each for everyone, visitors or members. */
export function MenuForm({ menu }: { menu: NavLink[] }) {
  const form = useSyncedDraft(menu, toRows, toLinks)
  const { draft: links, setDraft: setLinks } = form
  const save = useAdminCommand(saveMenu, 'Menu saved.')
  const update = (index: number, patch: Partial<NavLink>) =>
    setLinks((all) => all.map((l, i) => (i === index ? { ...l, ...patch } : l)))

  return (
    <SettingsCard
      title="Top menu"
      description="Links in the site header. Up to 8; on phones they move into the menu button."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save
          .mutateAsync({ menu: form.value })
          .then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={2}>
        {links.map((link, index) => (
          <Stack
            key={link.key}
            direction={{ xs: 'column', md: 'row' }}
            sx={{
              gap: 1,
              alignItems: { md: 'center' },
              pb: { xs: 2, md: 0 },
              borderBottom: { xs: 1, md: 0 },
              borderColor: 'divider',
            }}
          >
            <AppTextField
              size="small"
              label="Label"
              value={link.label}
              onChange={(event) => update(index, { label: event.target.value })}
              sx={{ flex: { md: '1 1 0' }, minWidth: 0 }}
            />
            <AppTextField
              size="small"
              label="Goes to"
              value={link.to}
              onChange={(event) => update(index, { to: event.target.value })}
              sx={{ flex: { md: '1 1 0' }, minWidth: 0 }}
            />
            <AppSelect<Audience>
              size="small"
              label="Shown to"
              value={link.audience ?? 'everyone'}
              options={AUDIENCE}
              onChange={(audience) => update(index, { audience })}
              sx={(t) => ({ flex: { md: '0 0 auto' }, width: { md: t.spacing(22) } })}
            />
            <Stack direction="row" sx={{ flexShrink: 0 }}>
              <MoveButtons
                index={index}
                count={links.length}
                name={link.label || 'link'}
                onMove={(from, to) => setLinks((all) => moveItem(all, from, to))}
              />
              <AppIconButton
                size="small"
                aria-label={`Remove ${link.label || 'link'}`}
                onClick={() => setLinks((all) => all.filter((_, i) => i !== index))}
              >
                <DeleteOutlinedIcon fontSize="small" />
              </AppIconButton>
            </Stack>
          </Stack>
        ))}
        <AppButton
          startIcon={<AddIcon />}
          disabled={links.length >= 8}
          onClick={() => setLinks((all) => [...all, ...toRows([{ label: '', to: '/' }])])}
          sx={{ alignSelf: 'flex-start' }}
        >
          Add link
        </AppButton>
      </Stack>
    </SettingsCard>
  )
}
