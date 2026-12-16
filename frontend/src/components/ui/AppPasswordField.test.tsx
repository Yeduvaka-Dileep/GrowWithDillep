import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { AppPasswordField } from './AppPasswordField'

it('starts hidden; the eye button shows and hides the password', async () => {
  render(<AppPasswordField label="Password" />)
  const field = screen.getByLabelText('Password')
  await userEvent.type(field, 'Secret@1')
  expect(field).toHaveAttribute('type', 'password')
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
  expect(field).toHaveAttribute('type', 'text')
  expect(field).toHaveValue('Secret@1')
  await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
  expect(field).toHaveAttribute('type', 'password')
})
