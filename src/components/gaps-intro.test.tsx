import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { GapsIntro } from './gaps-intro'

describe('GapsIntro (PROJ-147, B94)', () => {
  it('erklärt Lücken und zeigt die Runde erst nach „Los geht’s“', () => {
    render(
      <GapsIntro count={3} backHref="/">
        <p>Runde läuft</p>
      </GapsIntro>,
    )
    expect(screen.getByText(/Fragen, die du zuletzt falsch beantwortet hast/)).toBeInTheDocument()
    expect(screen.getByText('Du hast gerade 3 Lücken.')).toBeInTheDocument()
    expect(screen.queryByText('Runde läuft')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Los geht’s' }))
    expect(screen.getByText('Runde läuft')).toBeInTheDocument()
  })

  it('beugt „1 Lücke“', () => {
    render(<GapsIntro count={1} backHref="/">x</GapsIntro>)
    expect(screen.getByText('Du hast gerade 1 Lücke.')).toBeInTheDocument()
  })
})
