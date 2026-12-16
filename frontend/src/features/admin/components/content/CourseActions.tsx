import BlockIcon from '@mui/icons-material/Block'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import PublishOutlinedIcon from '@mui/icons-material/PublishOutlined'
import UnpublishedOutlinedIcon from '@mui/icons-material/UnpublishedOutlined'
import { useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router'

import { AppIconButton, AppMenu, ListItemIcon, MenuItem } from '@/components/ui'
import type { Course, CourseStatus } from '@/features/catalog'
import { pluralize } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { deleteCourse, setCourseStatus } from '../../store/commands/contentCommands'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { COURSE_KIND, type CourseKind } from './courseKinds'

export type CourseActionsProps = {
  /** Paid course or free resource: decides the edit link and the wording. */
  kind?: CourseKind
  course: Course
  /** Learners who can open this course right now (shown before disabling or deleting). */
  activeLearners: number
}

type Pending = 'disable' | 'delete' | null

/** Row menu: edit, publish / move to draft, disable / enable, view, delete. */
export function CourseActions({ kind = 'paid', course, activeLearners }: CourseActionsProps) {
  const { noun, Noun, base } = COURSE_KIND[kind]
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const changeStatus = useAdminCommand(setCourseStatus, (_, { status }) =>
    status === 'published'
      ? `${Noun} published.`
      : status === 'draft'
        ? 'Moved to drafts.'
        : `${Noun} disabled.`,
  )
  const remove = useAdminCommand(deleteCourse, `${Noun} deleted.`)

  const close = () => setAnchor(null)
  const setStatus = (status: CourseStatus) => {
    close()
    void changeStatus.mutateAsync({ id: course.id, status })
  }
  const learners =
    kind === 'free'
      ? 'Learners will no longer find it in Free resources.'
      : activeLearners > 0
        ? `${pluralize(activeLearners, 'learner')} currently ha${activeLearners === 1 ? 's' : 've'} access and will lose it.`
        : 'Nobody currently has access to it.'

  return (
    <>
      <AppIconButton
        aria-label={`Actions for ${course.title}`}
        aria-haspopup="menu"
        onClick={(event: MouseEvent<HTMLElement>) => {
          event.stopPropagation()
          setAnchor(event.currentTarget)
        }}
      >
        <MoreVertIcon />
      </AppIconButton>
      <AppMenu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        <MenuItem onClick={() => navigate(`${base}/${course.id}`)}>
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Edit
        </MenuItem>
        {course.status !== 'published' ? (
          <MenuItem onClick={() => setStatus('published')}>
            <ListItemIcon>
              <PublishOutlinedIcon fontSize="small" />
            </ListItemIcon>
            {course.status === 'archived' ? 'Enable (publish)' : 'Publish'}
          </MenuItem>
        ) : (
          <MenuItem onClick={() => setStatus('draft')}>
            <ListItemIcon>
              <UnpublishedOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Move to drafts
          </MenuItem>
        )}
        {course.status !== 'archived' ? (
          <MenuItem
            onClick={() => {
              close()
              setPending('disable')
            }}
          >
            <ListItemIcon>
              <BlockIcon fontSize="small" />
            </ListItemIcon>
            Disable
          </MenuItem>
        ) : null}
        <MenuItem
          onClick={() => {
            close()
            window.open(`/courses/${course.slug}`, '_blank', 'noopener')
          }}
        >
          <ListItemIcon>
            <OpenInNewIcon fontSize="small" />
          </ListItemIcon>
          View on site
        </MenuItem>
        <MenuItem
          onClick={() => {
            close()
            setPending('delete')
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </AppMenu>
      <ConfirmDialog
        open={pending === 'disable'}
        title={`Disable this ${noun}?`}
        message={
          <>
            “{course.title}” will be hidden from the site and nobody can open it. {learners} You can
            enable it again at any time; their access dates are kept.
          </>
        }
        confirmLabel="Disable"
        destructive
        loading={changeStatus.isPending}
        onClose={() => setPending(null)}
        onConfirm={async () => {
          const outcome = await changeStatus.mutateAsync({ id: course.id, status: 'archived' })
          if (outcome.ok) setPending(null)
        }}
      />
      <ConfirmDialog
        open={pending === 'delete'}
        title={`Delete this ${noun} permanently?`}
        message={
          <>
            “{course.title}” and all its files will be deleted
            {kind === 'paid' ? ' and removed from every product' : ''}. {learners} This cannot be
            undone — disable it instead if you may need it again.
          </>
        }
        confirmLabel={`Delete ${noun}`}
        destructive
        loading={remove.isPending}
        onClose={() => setPending(null)}
        onConfirm={async () => {
          const outcome = await remove.mutateAsync({ id: course.id })
          if (outcome.ok) setPending(null)
        }}
      />
    </>
  )
}
