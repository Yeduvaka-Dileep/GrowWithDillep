import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import { useState } from 'react'

import {
  AppButton,
  AppChip,
  AppDialog,
  AppText,
  AppTextField,
  Box,
  Grid,
  Stack,
} from '@/components/ui'

import type { Prompt, PromptCategory } from '../types'
import { AI_TOOL_LABEL, fillPrompt, promptVariables } from '../utils'

export type PromptDialogProps = {
  prompt: Prompt
  category: PromptCategory | undefined
  onCopy: (prompt: Prompt, text: string) => void
  /** PDF / document prompts: save the file. */
  onDownload: (prompt: Prompt) => void
  /** Link prompts: open the document (in a new tab). */
  onOpenLink: (prompt: Prompt) => void
  onClose: () => void
}

/**
 * The whole prompt. Blanks (`{{exam name}}`) become fields; the preview fills in as the learner
 * types, and Copy copies the finished prompt. File and link prompts open from here.
 */
export function PromptDialog({
  prompt,
  category,
  onCopy,
  onDownload,
  onOpenLink,
  onClose,
}: PromptDialogProps) {
  const blanks = promptVariables(prompt.body)
  const [values, setValues] = useState<Record<string, string>>({})
  const filled = fillPrompt(prompt.body, values)
  const missing = blanks.filter((b) => !values[b]?.trim()).length

  const actions =
    prompt.format === 'text' ? (
      <AppButton
        variant="contained"
        startIcon={<ContentCopyIcon />}
        onClick={() => onCopy(prompt, filled)}
      >
        {missing > 0 ? 'Copy with blanks' : 'Copy prompt'}
      </AppButton>
    ) : prompt.format === 'link' && prompt.linkUrl ? (
      <AppButton variant="contained" endIcon={<OpenInNewIcon />} onClick={() => onOpenLink(prompt)}>
        Open document
      </AppButton>
    ) : (
      <AppButton
        variant="contained"
        startIcon={<DownloadOutlinedIcon />}
        onClick={() => onDownload(prompt)}
      >
        Download {prompt.format === 'pdf' ? 'PDF' : 'document'}
      </AppButton>
    )

  return (
    <AppDialog
      open
      onClose={onClose}
      title={prompt.title}
      maxWidth="md"
      fullWidth
      actions={actions}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap' }}>
          {category ? (
            <AppChip size="small" color="primary" label={`${category.emoji} ${category.name}`} />
          ) : null}
          {prompt.tools.map((tool) => (
            <AppChip key={tool} size="small" variant="outlined" label={AI_TOOL_LABEL[tool]} />
          ))}
          {prompt.tags.map((tag) => (
            <AppChip key={tag} size="small" label={`#${tag}`} />
          ))}
        </Stack>
        <AppText color="text.secondary">{prompt.summary}</AppText>
        {blanks.length > 0 ? (
          <div>
            <AppText variant="subtitle2" component="h3" sx={{ mb: 1 }}>
              Fill in the blanks
            </AppText>
            <Grid container spacing={1.5}>
              {blanks.map((blank) => (
                <Grid key={blank} size={{ xs: 12, sm: 6 }}>
                  <AppTextField
                    fullWidth
                    size="small"
                    label={blank.charAt(0).toUpperCase() + blank.slice(1)}
                    value={values[blank] ?? ''}
                    onChange={(e) => setValues((v) => ({ ...v, [blank]: e.target.value }))}
                    multiline={blank.includes('text') || blank.includes('code')}
                    minRows={blank.includes('text') || blank.includes('code') ? 3 : undefined}
                  />
                </Grid>
              ))}
            </Grid>
          </div>
        ) : null}
        <div>
          <AppText variant="subtitle2" component="h3" sx={{ mb: 1 }}>
            {prompt.format === 'text' ? 'Your prompt' : 'What is inside'}
          </AppText>
          <Box
            aria-live="polite"
            sx={{
              fontFamily: 'monospace',
              typography: 'body2',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              bgcolor: 'action.hover',
              borderRadius: 2,
              p: 2,
              borderLeft: 4,
              borderColor: 'primary.main',
            }}
          >
            {prompt.format === 'text' ? filled : prompt.body}
          </Box>
          {prompt.fileName ? (
            <AppText variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              File: {prompt.fileName}
            </AppText>
          ) : null}
        </div>
      </Stack>
    </AppDialog>
  )
}
