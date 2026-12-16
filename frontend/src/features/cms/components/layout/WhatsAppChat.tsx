import CloseIcon from '@mui/icons-material/Close'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { AppButton, AppIconButton, AppPaper, AppText, Box, Stack } from '@/components/ui'
import { socialColors } from '@/theme'

import type { ChatSettings } from '../../types'
import { whatsappUrl } from '../../whatsapp'

export type WhatsAppChatProps = {
  chat: ChatSettings
  /** The number in the footer, used when the chat has none of its own. */
  footerNumber: string
}

function Bubble({ from, children }: { from: 'site' | 'visitor'; children: ReactNode }) {
  const own = from === 'visitor'
  return (
    <Box
      sx={{
        alignSelf: own ? 'flex-end' : 'flex-start',
        maxWidth: '85%',
        px: 1.5,
        py: 1,
        borderRadius: 2,
        bgcolor: own ? 'primary.main' : 'action.hover',
        color: own ? 'primary.contrastText' : 'text.primary',
      }}
    >
      <AppText variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
        {children}
      </AppText>
    </Box>
  )
}

/**
 * The chat button fixed in the bottom right corner of every page. The window greets, answers the
 * admin's quick questions itself, and opens the admin's WhatsApp for anything else. Open to visitors
 * too (`data-guest-ok`): asking a question needs no account.
 */
export function WhatsAppChat({ chat, footerNumber }: WhatsAppChatProps) {
  const [isOpen, setOpen] = useState(false)
  /** Ids of the questions asked so far, in order. */
  const [asked, setAsked] = useState<readonly string[]>([])
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const messages = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Also after a question: its button is gone, and Escape must keep working.
    if (isOpen) panel.current?.focus()
  }, [isOpen, asked])
  useEffect(() => {
    // The newest answer is at the bottom of the list.
    if (messages.current) messages.current.scrollTop = messages.current.scrollHeight
  }, [asked])

  const number = chat.number.trim() || footerNumber.trim()
  if (!chat.enabled || !number) return null

  const close = () => {
    setOpen(false)
    toggle.current?.focus()
  }
  const answered = asked.flatMap((id) => chat.replies.find((r) => r.id === id) ?? [])
  const unasked = chat.replies.filter((r) => !asked.includes(r.id))
  // The team sees what the learner was just reading about.
  const topic = answered.at(-1)?.question
  const message = topic ? `${chat.message}\n(${topic})` : chat.message

  return (
    <Box
      data-guest-ok
      sx={{
        position: 'fixed',
        right: { xs: 16, sm: 24 },
        bottom: { xs: 16, sm: 24 },
        zIndex: 'fab',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 1.5,
        displayPrint: 'none',
        // Only the button and the window take clicks, not the empty space around them.
        pointerEvents: 'none',
        '& > *': { pointerEvents: 'auto' },
      }}
    >
      {isOpen ? (
        <AppPaper
          ref={panel}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          elevation={8}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            width: 'min(360px, calc(100vw - 32px))',
            maxHeight: 'min(560px, calc(100dvh - 120px))',
            overflow: 'hidden',
            borderRadius: 3,
            outline: 'none',
          }}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              gap: 1,
              pl: 2,
              pr: 1,
              py: 1,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            <WhatsAppIcon aria-hidden />
            <AppText id={titleId} component="h2" variant="subtitle1" sx={{ flexGrow: 1 }} noWrap>
              {chat.title}
            </AppText>
            <AppIconButton aria-label="Close chat" color="inherit" onClick={close} hideTooltip>
              <CloseIcon />
            </AppIconButton>
          </Stack>
          <Stack
            ref={messages}
            spacing={1.25}
            aria-live="polite"
            sx={{ p: 2, overflowY: 'auto', flexGrow: 1 }}
          >
            {chat.greeting ? <Bubble from="site">{chat.greeting}</Bubble> : null}
            {answered.map((reply) => (
              <Stack key={reply.id} spacing={1.25}>
                <Bubble from="visitor">{reply.question}</Bubble>
                <Bubble from="site">{reply.answer}</Bubble>
              </Stack>
            ))}
            {unasked.map((reply) => (
              <AppButton
                key={reply.id}
                size="small"
                variant="outlined"
                onClick={() => setAsked((ids) => [...ids, reply.id])}
                sx={{ alignSelf: 'flex-start', borderRadius: 5, textAlign: 'left' }}
              >
                {reply.question}
              </AppButton>
            ))}
          </Stack>
          <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
            <AppButton
              fullWidth
              variant="contained"
              startIcon={<WhatsAppIcon />}
              to={whatsappUrl(number, message)}
            >
              Chat on WhatsApp
            </AppButton>
          </Box>
        </AppPaper>
      ) : null}
      <AppIconButton
        ref={toggle}
        aria-label={isOpen ? 'Hide chat' : 'Open WhatsApp chat'}
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close() : setOpen(true))}
        hideTooltip
        sx={{
          width: 56,
          height: 56,
          boxShadow: 6,
          bgcolor: socialColors.whatsapp,
          color: 'common.white',
          '&:hover': { bgcolor: socialColors.whatsapp, filter: 'brightness(0.92)' },
          '&:focus-visible': { outline: 3, outlineColor: 'primary.main', outlineOffset: 2 },
        }}
      >
        {isOpen ? <CloseIcon /> : <WhatsAppIcon fontSize="large" />}
      </AppIconButton>
    </Box>
  )
}
