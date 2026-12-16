import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { AppButton } from './AppButton'

describe('AppButton', () => {
  it('calls onClick when pressed', async () => {
    const onClick = vi.fn()
    render(<AppButton onClick={onClick}>Buy now</AppButton>)
    await userEvent.click(screen.getByRole('button', { name: 'Buy now' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is disabled and busy while loading', () => {
    render(<AppButton loading>Pay</AppButton>)
    const button = screen.getByRole('button', { name: /pay/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('renders as an in-app link when `to` is given', () => {
    render(
      <MemoryRouter>
        <AppButton to="/courses">Browse</AppButton>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Browse' })
    expect(link).toHaveAttribute('href', '/courses')
    expect(link).not.toHaveAttribute('target')
  })

  it('opens other websites in a new tab', () => {
    render(
      <MemoryRouter>
        <AppButton to="https://ssc.gov.in">Official site</AppButton>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Official site' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('passes MUI props through', () => {
    render(
      <AppButton variant="contained" data-testid="cta">
        Go
      </AppButton>,
    )
    expect(screen.getByTestId('cta')).toHaveClass('MuiButton-contained')
  })
})
