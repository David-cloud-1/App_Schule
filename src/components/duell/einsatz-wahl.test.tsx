import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DUEL_STAKE_OPTIONS, stakeChoice, type DuelStakeView } from '@/lib/duell'
import { einsatzErgebnisText, einsatzOptionen, ergebnisKartenText } from '@/lib/duell-text'
import { EinsatzBanner, EinsatzWahl } from './einsatz-wahl'

// Die Auswahl kommt aus derselben Funktion, die auch der Server benutzt (`stakeChoice`).
describe('einsatzOptionen', () => {
  it('sperrt zu teure Werte mit dem Grund vom Server', () => {
    const o = einsatzOptionen(DUEL_STAKE_OPTIONS, stakeChoice(30, 0))
    expect(o.map((x) => x.gesperrt)).toEqual([false, false, false, true])
    expect(o[3].grund).toBe('Dafür fehlen dir Münzen')
  })
  it('sperrt über der Grenze der festgehaltenen Münzen', () => {
    const o = einsatzOptionen(DUEL_STAKE_OPTIONS, stakeChoice(500, 80))
    expect(o.map((x) => x.gesperrt)).toEqual([false, false, true, true])
    expect(o[2].grund).toContain('höchstens 100')
  })
  it('lässt ohne Angaben nur 0 frei', () => {
    expect(einsatzOptionen([0, 10], undefined).map((x) => x.gesperrt)).toEqual([false, true])
  })
})

const stakeView = (result: DuelStakeView['result'], amount = 25): DuelStakeView => ({
  amount,
  pot: amount * 2,
  i_paid: true,
  needs_accept: false,
  can_decline: false,
  accept_blocked_reason: null,
  balance: null,
  result,
})

describe('Einsatz-Texte', () => {
  it('zeigt den Ausgang mit dem Betrag vom Server', () => {
    expect(einsatzErgebnisText(stakeView({ kind: 'won', coins: 50 }), 'Münzen')).toBe('+50 Münzen Einsatz gewonnen')
    expect(einsatzErgebnisText(stakeView({ kind: 'lost', coins: 25 }), 'Münzen')).toBe('−25 Münzen Einsatz verloren')
    expect(einsatzErgebnisText(stakeView({ kind: 'refunded', coins: 25 }), 'Münzen')).toBe('25 Münzen Einsatz zurück')
    expect(einsatzErgebnisText(stakeView(null), 'Münzen')).toBeNull()
    expect(einsatzErgebnisText(null, 'Münzen')).toBeNull()
  })
  it('sagt, wer abgelehnt hat', () => {
    expect(ergebnisKartenText({ role: 'challenger', other: { id: 'x', name: 'Lena' }, outcome: 'declined' })).toBe(
      'Lena hat abgelehnt – dein Einsatz ist zurück',
    )
  })
})

describe('EinsatzWahl', () => {
  it('wählt einen Wert und sperrt zu teure', () => {
    const onChange = vi.fn()
    render(<EinsatzWahl value={0} onChange={onChange} choice={stakeChoice(30, 0)} currencyWord="Münzen" />)
    expect(screen.getByRole('radio', { name: /^50 Münzen/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: /^25 Münzen/ }))
    expect(onChange).toHaveBeenCalledWith(25)
    expect(screen.getByText(/Du hast 30 Münzen/)).toBeInTheDocument()
  })
  it('zeigt den Gewinn und den Banner', () => {
    render(<EinsatzWahl value={25} onChange={() => {}} choice={stakeChoice(100, 0)} currencyWord="Münzen" />)
    expect(screen.getByText(/bekommt 50 Münzen/)).toBeInTheDocument()
    render(<EinsatzBanner stake={25} currencyWord="Münzen" />)
    expect(screen.getByTestId('duell-einsatz-banner')).toHaveTextContent('Einsatz: 25 Münzen – wer gewinnt, bekommt 50')
  })
})
