import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StreakResultCard } from './streak-result-card'

describe('StreakResultCard', () => {
  it('zeigt Serie und Bonus mit Grund', () => {
    render(<StreakResultCard streak={3} bonusXp={4} />)
    expect(screen.getByText('3 Tage 🔥')).toBeInTheDocument()
    expect(screen.getByText('+4 XP Serien-Bonus · 3 Tage in Folge')).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('zeigt die Rettung durch einen Freeze', () => {
    render(<StreakResultCard streak={5} freezeRescued={1} />)
    expect(screen.getByRole('status')).toHaveTextContent('Dein Freeze hat deine Serie gerettet')
  })

  it('nennt die Zahl bei mehreren Freezes', () => {
    render(<StreakResultCard streak={5} freezeRescued={2} />)
    expect(screen.getByRole('status')).toHaveTextContent('2 Freezes')
  })

  it('zeigt ohne Serie den Hinweis und keinen Bonus', () => {
    render(<StreakResultCard streak={0} bonusXp={2} />)
    expect(screen.getByText('Morgen wieder einloggen!')).toBeInTheDocument()
    expect(screen.queryByText(/Serien-Bonus/)).toBeNull()
  })
})
