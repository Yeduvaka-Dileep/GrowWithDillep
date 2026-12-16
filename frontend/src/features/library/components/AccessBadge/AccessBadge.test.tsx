import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AccessBadge } from './AccessBadge'

describe('AccessBadge', () => {
  it('shows the expiry date for owned content', () => {
    render(
      <AccessBadge
        access={{ state: 'owned', canView: true, expiresAt: '2027-03-01T10:00:00Z', daysLeft: 89 }}
      />,
    )
    expect(screen.getByText('Owned · until 1 Mar 2027')).toBeInTheDocument()
  })

  it('counts down the days when access is expiring', () => {
    render(<AccessBadge access={{ state: 'expiring', canView: true, daysLeft: 4 }} />)
    expect(screen.getByText('Expires in 4 days')).toBeInTheDocument()
  })

  it('says "Last day of access" on the last day', () => {
    render(<AccessBadge access={{ state: 'expiring', canView: true, daysLeft: 1 }} />)
    expect(screen.getByText('Last day of access')).toBeInTheDocument()
  })

  it('marks expired and paid content', () => {
    const { rerender } = render(<AccessBadge access={{ state: 'expired', canView: false }} />)
    expect(screen.getByText('Expired')).toBeInTheDocument()
    rerender(<AccessBadge access={{ state: 'locked', canView: false }} />)
    expect(screen.getByText('Paid')).toBeInTheDocument()
  })

  it('renders nothing while access is unknown', () => {
    const { container } = render(<AccessBadge access={undefined} />)
    expect(container).toBeEmptyDOMElement()
  })
})
