import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import EventNoteIcon from '@mui/icons-material/EventNote'
import FacebookIcon from '@mui/icons-material/Facebook'
import GroupsIcon from '@mui/icons-material/Groups'
import InstagramIcon from '@mui/icons-material/Instagram'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'
import StarIcon from '@mui/icons-material/Star'
import TelegramIcon from '@mui/icons-material/Telegram'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import YouTubeIcon from '@mui/icons-material/YouTube'

import { socialColors } from '@/theme'

import type { HeroIcon } from '../../types'

type IconEntry = { Icon: typeof StarIcon | null; color: string }

/** Every hero icon with its colour (a network's own colour, or the brand colour). */
const HERO_ICONS: Record<HeroIcon, IconEntry> = {
  none: { Icon: null, color: 'primary.main' },
  instagram: { Icon: InstagramIcon, color: socialColors.instagram },
  youtube: { Icon: YouTubeIcon, color: socialColors.youtube },
  telegram: { Icon: TelegramIcon, color: socialColors.telegram },
  whatsapp: { Icon: WhatsAppIcon, color: socialColors.whatsapp },
  facebook: { Icon: FacebookIcon, color: socialColors.facebook },
  learners: { Icon: GroupsIcon, color: 'primary.main' },
  courses: { Icon: SchoolOutlinedIcon, color: 'primary.main' },
  free: { Icon: CardGiftcardIcon, color: 'primary.main' },
  exams: { Icon: EventNoteIcon, color: 'primary.main' },
  prompts: { Icon: AutoAwesomeIcon, color: 'primary.main' },
  star: { Icon: StarIcon, color: 'warning.main' },
  trophy: { Icon: EmojiEventsIcon, color: 'warning.main' },
}

/** The icon, or nothing for `none`. Decorative: the text beside it says what it is. */
export function HeroIconView({
  icon,
  coloured = false,
  fontSize,
}: {
  icon: HeroIcon
  coloured?: boolean
  fontSize?: 'inherit' | 'small' | 'medium' | 'large'
}) {
  const { Icon, color } = HERO_ICONS[icon]
  if (!Icon) return null
  return <Icon aria-hidden fontSize={fontSize} sx={coloured ? { color } : undefined} />
}
