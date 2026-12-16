import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { whatsappUrl } from '../../whatsapp'
import { WhatsAppChat } from './WhatsAppChat'

const chat = {
  enabled: true,
  number: '',
  title: 'Chat with us',
  greeting: 'Hi!',
  message: 'I have a question.',
  replies: [{ id: 'r1', question: 'How do I pay?', answer: 'Online, by UPI or card.' }],
}

describe('whatsappUrl', () => {
  it('adds the country code only when it is missing', () => {
    expect(whatsappUrl('98765 43210')).toBe('https://wa.me/919876543210')
    expect(whatsappUrl('+91 98765-43210')).toBe('https://wa.me/919876543210')
    expect(whatsappUrl('+1 202 555 0100', 'a & b')).toBe(
      'https://wa.me/12025550100?text=a%20%26%20b',
    )
  })
})

describe('WhatsAppChat', () => {
  it('answers a quick question, hands over to WhatsApp and closes with Escape', async () => {
    renderWithProviders(<WhatsAppChat chat={chat} footerNumber="9845000000" />)
    await userEvent.click(screen.getByRole('button', { name: 'Open WhatsApp chat' }))
    await userEvent.click(screen.getByRole('button', { name: 'How do I pay?' }))
    expect(screen.getByText('Online, by UPI or card.')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Chat on WhatsApp' })
    expect(link.getAttribute('href')).toContain('https://wa.me/919845000000?text=')
    expect(link).toHaveAttribute('target', '_blank')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Open WhatsApp chat' })).toHaveFocus()
  })

  it('is not shown when switched off or without any number', () => {
    renderWithProviders(
      <>
        <WhatsAppChat chat={{ ...chat, enabled: false }} footerNumber="9845000000" />
        <WhatsAppChat chat={chat} footerNumber="" />
      </>,
    )
    expect(screen.queryByRole('button')).toBeNull()
  })
})
