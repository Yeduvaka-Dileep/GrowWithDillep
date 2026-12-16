import UploadFileIcon from '@mui/icons-material/UploadFile'
import { useRef, useState } from 'react'

import {
  AppButton,
  AppChoiceChips,
  AppDialog,
  AppSelect,
  AppSwitch,
  AppText,
  Grid,
  Stack,
} from '@/components/ui'
import {
  AI_TOOL_LABEL,
  PROMPT_FORMAT_LABEL,
  promptVariables,
  usePromptCategories,
  type AiTool,
  type Prompt,
  type PromptFormat,
} from '@/features/prompts'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useMediaUpload } from '../../hooks/useMediaUpload'
import { savePrompt } from '../../store/commands/promptCommands'
import { newId } from '../../utils'
import { Text } from '../site/homepage/Text'

const blank = (categoryId: string): Prompt => ({
  id: newId('prm'),
  title: '',
  summary: '',
  categoryId,
  tools: ['any'],
  format: 'text',
  body: '',
  fileName: null,
  fileUrl: null,
  linkUrl: null,
  tags: [],
  isFeatured: false,
  status: 'published',
  uses: 0,
  createdAt: '',
  updatedAt: '',
})

const option = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }))

const BODY_HELP: Record<PromptFormat, string> = {
  text: 'Write {{blanks}} for parts the learner fills in, e.g. {{exam name}}.',
  pdf: 'Optional: a short preview shown on the card.',
  doc: 'Optional: a short preview shown on the card.',
  link: 'Optional: a short preview shown on the card.',
}

export type PromptEditorDialogProps = { prompt: Prompt | null; onClose: () => void }

/** Add or edit a free prompt: text to copy, an uploaded PDF / document, or a document link. */
export function PromptEditorDialog({ prompt, onClose }: PromptEditorDialogProps) {
  const categories = usePromptCategories().data ?? []
  const [value, setValue] = useState<Prompt>(() => prompt ?? blank(categories[0]?.id ?? ''))
  const [tags, setTags] = useState(() => value.tags.join(', '))
  const save = useAdminCommand(savePrompt, 'Prompt saved.')
  const { uploadFiles, isUploading } = useMediaUpload()
  const fileInput = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Prompt>) => setValue((v) => ({ ...v, ...patch }))
  const blanks = value.format === 'text' ? promptVariables(value.body) : []

  const onFile = async (file: File | undefined) => {
    if (!file) return
    const [ready] = await uploadFiles([file])
    if (ready) set({ fileName: ready.name, fileMediaId: ready.id })
  }

  const onSave = async () => {
    const draft = { ...value, tags: tags.split(',') }
    if ((await save.mutateAsync({ prompt: draft })).ok) onClose()
  }

  return (
    <AppDialog
      open
      onClose={onClose}
      maxWidth="md"
      title={prompt ? `Edit “${prompt.title}”` : 'Add a prompt'}
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton variant="contained" loading={save.isPending} onClick={onSave}>
            Save prompt
          </AppButton>
        </>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Text label="Title" value={value.title} onText={(title) => set({ title })} max={100} />
        <Text
          label="What it does"
          value={value.summary}
          onText={(summary) => set({ summary })}
          max={240}
          multiline
          minRows={2}
        />
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <AppSelect
              size="small"
              fullWidth
              label="Category"
              value={value.categoryId}
              options={categories.map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` }))}
              onChange={(categoryId) => set({ categoryId })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <AppSelect
              size="small"
              fullWidth
              label="Status"
              value={value.status}
              options={[
                { value: 'published', label: 'Published — on Prompt studio' },
                { value: 'draft', label: 'Draft — admins only' },
              ]}
              onChange={(status) => set({ status })}
            />
          </Grid>
        </Grid>
        <AppText variant="subtitle2">Works with</AppText>
        <AppChoiceChips
          aria-label="AI tools"
          options={option(AI_TOOL_LABEL)}
          value={value.tools}
          onChange={(tools) => set({ tools: tools as AiTool[] })}
        />
        <AppText variant="subtitle2">Format</AppText>
        <AppChoiceChips
          aria-label="Format"
          single
          options={option(PROMPT_FORMAT_LABEL)}
          value={[value.format]}
          onChange={([format]) => format && set({ format: format as PromptFormat })}
        />
        {value.format === 'pdf' || value.format === 'doc' ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <AppText variant="body2" color={value.fileName ? 'text.primary' : 'warning.main'}>
              {value.fileName ?? 'No file uploaded yet'}
            </AppText>
            <AppButton
              size="small"
              startIcon={<UploadFileIcon />}
              loading={isUploading}
              onClick={() => fileInput.current?.click()}
            >
              {value.fileName ? 'Replace file' : 'Upload file'}
            </AppButton>
            <input
              ref={fileInput}
              type="file"
              hidden
              accept={value.format === 'pdf' ? '.pdf' : '.doc,.docx,.odt,.txt,.rtf'}
              data-testid="prompt-file"
              onChange={(event) => {
                void onFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </Stack>
        ) : null}
        {value.format === 'link' ? (
          <Text
            label="Document link"
            placeholder="https://docs.google.com/…"
            value={value.linkUrl ?? ''}
            onText={(linkUrl) => set({ linkUrl })}
            max={500}
          />
        ) : null}
        <Text
          label={value.format === 'text' ? 'Prompt text' : 'Preview text'}
          value={value.body}
          onText={(body) => set({ body })}
          max={8000}
          multiline
          minRows={value.format === 'text' ? 6 : 2}
          helperText={
            blanks.length > 0
              ? `Blanks learners fill in: ${blanks.join(', ')}`
              : BODY_HELP[value.format]
          }
        />
        <Text
          label="Tags"
          value={tags}
          onText={setTags}
          helperText="Comma separated, up to 8 (used by search)."
        />
        <AppSwitch
          label="Feature at the top of Prompt studio"
          checked={value.isFeatured}
          onChange={(_, isFeatured) => set({ isFeatured })}
        />
      </Stack>
    </AppDialog>
  )
}
