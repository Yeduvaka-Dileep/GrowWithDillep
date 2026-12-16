import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import LinkIcon from '@mui/icons-material/Link'
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined'
import TuneIcon from '@mui/icons-material/Tune'

import { AppButton, AppCard, AppChip, AppText, Box, CardContent, Stack } from '@/components/ui'

import type { Prompt, PromptCategory } from '../types'
import { AI_TOOL_LABEL, PROMPT_FORMAT_LABEL, promptVariables } from '../utils'

export type PromptCardProps = {
  prompt: Prompt
  category: PromptCategory | undefined
  /** Copy the text as it is (text prompts without blanks). */
  onCopy: (prompt: Prompt) => void
  /** Open the full prompt (fill in blanks, read it, open the file or link). */
  onOpen: (prompt: Prompt) => void
}

const OPEN_LABEL = { pdf: 'Open PDF', doc: 'Open document', link: 'Open link' } as const
const OPEN_ICON = {
  pdf: <PictureAsPdfOutlinedIcon />,
  doc: <DescriptionOutlinedIcon />,
  link: <LinkIcon />,
} as const

/** One prompt: category, title, what it does, a preview of the text and the main action. */
export function PromptCard({ prompt, category, onCopy, onOpen }: PromptCardProps) {
  const blanks = promptVariables(prompt.body)
  const isText = prompt.format === 'text'
  return (
    <AppCard
      component="article"
      aria-labelledby={`${prompt.id}-title`}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 150ms ease, box-shadow 150ms ease',
        '&:hover': { transform: 'translateY(-3px)', boxShadow: 6 },
      }}
    >
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, flexGrow: 1 }}>
        <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
          {category ? (
            <AppChip size="small" label={`${category.emoji} ${category.name}`} color="primary" />
          ) : null}
          <AppChip size="small" variant="outlined" label={PROMPT_FORMAT_LABEL[prompt.format]} />
          {prompt.isFeatured ? <AppChip size="small" color="secondary" label="★ Featured" /> : null}
        </Stack>
        <AppText variant="h6" component="h3" id={`${prompt.id}-title`}>
          {prompt.title}
        </AppText>
        <AppText variant="body2" color="text.secondary">
          {prompt.summary}
        </AppText>
        <Box
          sx={{
            position: 'relative',
            fontFamily: 'monospace',
            typography: 'body2',
            whiteSpace: 'pre-wrap',
            bgcolor: 'action.hover',
            borderRadius: 2,
            p: 1.5,
            maxHeight: 120,
            overflow: 'hidden',
            '&::after': {
              content: '""',
              position: 'absolute',
              insetInline: 0,
              bottom: 0,
              height: 40,
              background: (theme) =>
                `linear-gradient(transparent, ${(theme.vars ?? theme).palette.background.paper})`,
            },
          }}
        >
          {prompt.body}
        </Box>
        <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
          {prompt.tools.map((tool) => (
            <AppChip key={tool} size="small" variant="outlined" label={AI_TOOL_LABEL[tool]} />
          ))}
        </Stack>
        <Stack
          direction="row"
          sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: 'auto', pt: 1 }}
        >
          {isText && blanks.length === 0 ? (
            <AppButton
              variant="contained"
              size="small"
              startIcon={<ContentCopyIcon />}
              onClick={() => onCopy(prompt)}
              aria-label={`Copy ${prompt.title}`}
            >
              Copy
            </AppButton>
          ) : null}
          {isText && blanks.length > 0 ? (
            <AppButton
              variant="contained"
              size="small"
              startIcon={<TuneIcon />}
              onClick={() => onOpen(prompt)}
              aria-label={`Fill in and copy ${prompt.title}`}
            >
              Fill in &amp; copy
            </AppButton>
          ) : null}
          {prompt.format === 'text' ? null : (
            <AppButton
              variant="contained"
              size="small"
              startIcon={OPEN_ICON[prompt.format]}
              onClick={() => onOpen(prompt)}
            >
              {OPEN_LABEL[prompt.format]}
            </AppButton>
          )}
          {isText ? (
            <AppButton size="small" onClick={() => onOpen(prompt)}>
              View
            </AppButton>
          ) : null}
          <AppText variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
            {prompt.uses.toLocaleString('en-IN')} uses
          </AppText>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
