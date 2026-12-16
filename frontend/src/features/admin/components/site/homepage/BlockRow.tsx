import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'

import { AppChip, AppIconButton, AppSwitch, AppText, Stack } from '@/components/ui'
import { SECTION_LABEL, type HomeSection } from '@/features/cms'

import { MoveButtons } from '../MoveButtons'
import { SectionEditor } from './SectionEditor'

export type BlockRowProps = {
  section: HomeSection
  index: number
  count: number
  expanded: boolean
  /** Who does not see this block although it is on (`blockNotes.ts`). */
  note: string | null
  /** "Starts 20 Dec 2026" */
  schedule: string | null
  onToggle: () => void
  onChange: (patch: Partial<HomeSection>) => void
  onMove: (from: number, to: number) => void
  onDuplicate: () => void
  onDelete: () => void
}

/** Chips that say at a glance who sees a block and when. */
function targetChips(s: HomeSection): string[] {
  const chips: string[] = []
  if (s.audience.who !== 'everyone') chips.push(s.audience.who.replace('_', '-'))
  if (s.audience.interests.length > 0) chips.push(`${s.audience.interests.length} goal(s)`)
  return chips
}

export function BlockRow({
  section,
  index,
  count,
  expanded,
  note,
  schedule,
  onToggle,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
}: BlockRowProps) {
  const name = `${SECTION_LABEL[section.type]}: ${section.heading || 'untitled'}`
  return (
    <Stack
      component="li"
      spacing={1.5}
      sx={{
        p: 1.5,
        border: 1,
        borderColor: expanded ? 'primary.main' : 'divider',
        borderRadius: 1,
        opacity: section.visible ? 1 : 0.7,
      }}
    >
      <Stack direction="row" sx={{ gap: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
        <Stack sx={{ flexGrow: 1, minWidth: 180 }}>
          <AppText variant="caption" color="text.secondary">
            {index + 1}. {SECTION_LABEL[section.type]}
          </AppText>
          <AppText variant="subtitle2" noWrap>
            {section.heading || 'Untitled'}
          </AppText>
        </Stack>
        {section.visible ? null : <AppChip size="small" label="Hidden" />}
        {targetChips(section).map((chip) => (
          <AppChip key={chip} size="small" variant="outlined" label={chip} />
        ))}
        {schedule ? (
          <AppChip size="small" variant="outlined" color="warning" label={schedule} />
        ) : null}
        <AppSwitch
          label="Show"
          checked={section.visible}
          onChange={(event) => onChange({ visible: event.target.checked })}
        />
        <AppIconButton
          size="small"
          aria-label={`Edit ${name}`}
          aria-expanded={expanded}
          onClick={onToggle}
        >
          <EditOutlinedIcon fontSize="small" />
        </AppIconButton>
        <MoveButtons index={index} count={count} name={name} onMove={onMove} />
        <AppIconButton size="small" aria-label={`Duplicate ${name}`} onClick={onDuplicate}>
          <ContentCopyIcon fontSize="small" />
        </AppIconButton>
        <AppIconButton size="small" aria-label={`Delete ${name}`} onClick={onDelete}>
          <DeleteOutlinedIcon fontSize="small" />
        </AppIconButton>
      </Stack>
      {note ? (
        <AppText variant="caption" color="text.secondary">
          {note}
        </AppText>
      ) : null}
      {expanded ? <SectionEditor section={section} onChange={onChange} /> : null}
    </Stack>
  )
}
