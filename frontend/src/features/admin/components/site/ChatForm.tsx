import { AppSwitch, AppText, Grid, Stack } from '@/components/ui'
import type { ChatSettings } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { MAX_CHAT_REPLIES } from '../../siteRules'
import { saveChat } from '../../store/commands/siteCommands'
import { ItemListEditor } from './fields/ItemListEditor'
import { Text } from './homepage/Text'
import { SettingsCard } from './SettingsCard'

export type ChatFormProps = {
  chat: ChatSettings
  /** The number in Footer & contact, used when the chat has none of its own. */
  footerNumber: string
}

/** The WhatsApp chat button: on/off, number, texts, and questions that are answered at once. */
export function ChatForm({ chat, footerNumber }: ChatFormProps) {
  const form = useSyncedDraft(chat)
  const { draft, setDraft } = form
  const save = useAdminCommand(saveChat, (_, { chat: saved }) =>
    saved.enabled ? 'WhatsApp chat is live on every page.' : 'WhatsApp chat turned off.',
  )
  const set = (patch: Partial<ChatSettings>) => setDraft((d) => ({ ...d, ...patch }))
  return (
    <SettingsCard
      title="WhatsApp chat"
      description="A button in the bottom right corner of every page. It answers common questions at once and hands over to your WhatsApp for everything else."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save
          .mutateAsync({ chat: draft, footerNumber })
          .then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={2}>
        <AppSwitch
          label="Show the chat button"
          checked={draft.enabled}
          onChange={(event) => set({ enabled: event.target.checked })}
        />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Text
              label="WhatsApp number (with +91)"
              type="tel"
              value={draft.number}
              onText={(number) => set({ number })}
              max={20}
              helperText={
                footerNumber
                  ? `Empty = the number in Footer & contact (${footerNumber}).`
                  : 'Include the country code, e.g. +91 98765 43210.'
              }
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Text
              label="Window title"
              value={draft.title}
              onText={(title) => set({ title })}
              max={40}
            />
          </Grid>
        </Grid>
        <Text
          label="Greeting"
          multiline
          value={draft.greeting}
          onText={(greeting) => set({ greeting })}
          max={300}
        />
        <Text
          label="Message that is ready to send in WhatsApp"
          multiline
          value={draft.message}
          onText={(message) => set({ message })}
          max={300}
          helperText="The learner can change it before sending."
        />
        <div>
          <AppText variant="subtitle2" sx={{ mb: 1 }}>
            Quick questions (up to {MAX_CHAT_REPLIES}), answered by the chat itself
          </AppText>
          <ItemListEditor
            noun="question"
            max={MAX_CHAT_REPLIES}
            items={draft.replies}
            onChange={(replies) => set({ replies })}
            create={() => ({ id: `chat_${Date.now().toString(36)}`, question: '', answer: '' })}
            title={(reply) => reply.question}
            renderItem={(reply, update) => (
              <Stack spacing={1.5}>
                <Text
                  label="Question"
                  value={reply.question}
                  onText={(question) => update({ question })}
                  max={80}
                />
                <Text
                  label="Answer"
                  multiline
                  value={reply.answer}
                  onText={(answer) => update({ answer })}
                  max={500}
                />
              </Stack>
            )}
          />
        </div>
      </Stack>
    </SettingsCard>
  )
}
