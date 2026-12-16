import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'

import { AppIconButton } from '@/components/ui'

export type MoveButtonsProps = {
  index: number
  count: number
  /** Name of the item, for the button labels. */
  name: string
  onMove: (from: number, to: number) => void
}

/** Up / down buttons to reorder an item in a list (keyboard friendly, unlike drag and drop). */
export function MoveButtons({ index, count, name, onMove }: MoveButtonsProps) {
  return (
    <>
      <AppIconButton
        size="small"
        aria-label={`Move ${name} up`}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        <ArrowUpwardIcon fontSize="small" />
      </AppIconButton>
      <AppIconButton
        size="small"
        aria-label={`Move ${name} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <ArrowDownwardIcon fontSize="small" />
      </AppIconButton>
    </>
  )
}
