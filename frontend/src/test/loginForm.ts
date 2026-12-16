import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ACCOUNTS } from './api'

/** Signs in through the login page that is on screen, as one of the test API's demo accounts. */
export async function logInWithForm(who: keyof typeof ACCOUNTS) {
  const { email, password } = ACCOUNTS[who]
  await userEvent.type(await screen.findByLabelText(/^Email/), email)
  await userEvent.type(screen.getByLabelText(/^Password/), password)
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}
