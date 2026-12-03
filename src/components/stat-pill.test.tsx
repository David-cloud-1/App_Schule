import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Flame } from 'lucide-react'
import { InfoHint, StatPill } from './stat-pill'

describe('StatPill (PROJ-147, B96)', () => {
  const pill = (
    <StatPill
      icon={<Flame />}
      value="12"
      word="Tage"
      ariaLabel="12 Tage Streak"
      title="Deine Serie"
      text="Du lernst seit 12 Tage in Folge."
      goal="Lern heute, dann sind es 13 Tage in Folge."
    />
  )

  it('zeigt Zahl und Wort sichtbar und liest beides vor', () => {
    render(pill)
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('Tage')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /12 Tage Streak/ })).toBeInTheDocument()
  })

  it('öffnet beim Antippen ein Fenster mit Erklärung und Ziel, „×“ schließt', () => {
    render(pill)
    fireEvent.click(screen.getByRole('button', { name: /12 Tage Streak/ }))
    expect(screen.getByText('Deine Serie')).toBeInTheDocument()
    expect(screen.getByText('Lern heute, dann sind es 13 Tage in Folge.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Schließen' }))
    expect(screen.queryByText('Deine Serie')).not.toBeInTheDocument()
  })

  it('schließt mit Esc', () => {
    render(pill)
    fireEvent.click(screen.getByRole('button', { name: /12 Tage Streak/ }))
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(screen.queryByText('Deine Serie')).not.toBeInTheDocument()
  })

  it('InfoHint erklärt den Fach-Fortschritt', () => {
    render(<InfoHint label="Was zählt?" title="Was heißt „gelernt“?" text="Anteil der Fragen." />)
    fireEvent.click(screen.getByRole('button', { name: /Was zählt\?/ }))
    expect(screen.getByText('Anteil der Fragen.')).toBeInTheDocument()
  })
})
