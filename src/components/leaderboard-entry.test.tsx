import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LeaderboardEntry, type LeaderboardEntryData } from './leaderboard-entry'

const entry = (over: Partial<LeaderboardEntryData> = {}): LeaderboardEntryData => ({
  id: 'u-lena',
  display_name: 'Lena',
  total_xp: 120,
  level: 3,
  rank: 4,
  is_current_user: false,
  ...over,
})

describe('LeaderboardEntry: Duell (PROJ-160)', () => {
  it('Knopf „Duell“ führt zur Fachwahl; „Überhol im Duell“ nur bei der Person vor mir', () => {
    const { rerender } = render(<LeaderboardEntry entry={entry({ can_challenge: true })} />)
    expect(screen.getByRole('link', { name: 'Lena zum Duell herausfordern' })).toHaveAttribute('href', '/duell/neu?gegner=u-lena')
    expect(screen.queryByText('Überhol im Duell')).not.toBeInTheDocument()
    rerender(<LeaderboardEntry entry={entry({ can_challenge: true, is_ahead: true })} />)
    expect(screen.getByText('Überhol im Duell')).toBeInTheDocument()
  })

  it('läuft schon ein Duell: „Wartet“, gesperrt', () => {
    render(<LeaderboardEntry entry={entry({ can_challenge: true, duel_waiting: true, is_ahead: true })} />)
    expect(screen.getByRole('button', { name: 'Wartet: Duell gegen Lena läuft schon' })).toBeDisabled()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByText('Überhol im Duell')).not.toBeInTheDocument()
  })

  it('ohne Erlaubnis und bei mir selbst gibt es keinen Knopf', () => {
    const { rerender } = render(<LeaderboardEntry entry={entry({ can_challenge: false })} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    rerender(<LeaderboardEntry entry={entry({ is_current_user: true, can_challenge: true })} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('LeaderboardEntry: Betrieb ansehen (PROJ-162)', () => {
  it('Knopf nur bei besuchbaren Personen, nie bei mir', () => {
    const { rerender } = render(<LeaderboardEntry entry={entry({ can_visit: true })} />)
    expect(screen.getByRole('link', { name: 'Betrieb von Lena ansehen' })).toHaveAttribute('href', '/betrieb/besuch/u-lena')
    rerender(<LeaderboardEntry entry={entry({ can_visit: false })} />)
    expect(screen.queryByRole('link', { name: /Betrieb von/ })).not.toBeInTheDocument()
    rerender(<LeaderboardEntry entry={entry({ can_visit: true, is_current_user: true })} />)
    expect(screen.queryByRole('link', { name: /Betrieb von/ })).not.toBeInTheDocument()
  })

  it('sagt im Tourismus „Resort von … ansehen“', () => {
    render(<LeaderboardEntry entry={entry({ can_visit: true })} hofName="Resort" />)
    expect(screen.getByRole('link', { name: 'Resort von Lena ansehen' })).toBeInTheDocument()
  })

  it('Duell- und Besuchsknopf stehen nebeneinander', () => {
    render(<LeaderboardEntry entry={entry({ can_visit: true, can_challenge: true })} />)
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })
})
