import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { einsatzErgebnisText, einsatzOptionen, ergebnisKartenText } from '@/lib/duell-text'
import { EinsatzBanner, EinsatzWahl } from './einsatz-wahl'

describe('einsatzOptionen', () => {
  it('sperrt zu teure Werte mit Grund', () => {
    const o = einsatzOptionen([0, 10, 25, 50], { coins: 30, hold_free: 100 }, 'Münzen')
    expect(o.map((x) => x.gesperrt)).toEqual([false, false, false, true])
    expect(o[3].grund).toBe('Dafür fehlen dir Münzen')
  })
  it('sperrt über der Grenze der zurückgehaltenen Münzen', () => {
    const o = einsatzOptionen([0, 10, 25, 50], { coins: 500, hold_free: 20 }, 'Münzen')
    expect(o.map((x) => x.gesperrt)).toEqual([false, false, true, true])
    expect(o[2].grund).toContain('zurück')
  })
  it('lässt ohne Angaben nur 0 frei', () => {
    expect(einsatzOptionen([0, 10], undefined, 'Münzen').map((x) => x.gesperrt)).toEqual([false, true])
  })
})

describe('Einsatz-Texte', () => {
  it('zeigt den Ausgang', () => {
    expect(einsatzErgebnisText({ amount: 25, paid: true, result: 'won' }, 'Münzen')).toBe('+50 Münzen Einsatz gewonnen')
    expect(einsatzErgebnisText({ amount: 25, paid: true, result: 'lost' }, 'Münzen')).toBe('−25 Münzen Einsatz verloren')
    expect(einsatzErgebnisText({ amount: 0, paid: false, result: null }, 'Münzen')).toBeNull()
  })
  it('sagt, wer abgelehnt hat', () => {
    expect(ergebnisKartenText({ role: 'challenger', other: { id: 'x', name: 'Lena' }, end_kind: 'declined' })).toBe(
      'Lena hat abgelehnt – dein Einsatz ist zurück',
    )
  })
})

describe('EinsatzWahl', () => {
  it('wählt einen Wert und sperrt zu teure', () => {
    const onChange = vi.fn()
    render(<EinsatzWahl value={0} onChange={onChange} budget={{ coins: 30, hold_free: 100 }} currencyWord="Münzen" />)
    expect(screen.getByRole('radio', { name: /^50 Münzen/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: /^25 Münzen/ }))
    expect(onChange).toHaveBeenCalledWith(25)
  })
  it('zeigt den Gewinn und den Banner', () => {
    render(<EinsatzWahl value={25} onChange={() => {}} budget={{ coins: 100, hold_free: 100 }} currencyWord="Münzen" />)
    expect(screen.getByText(/bekommt 50 Münzen/)).toBeInTheDocument()
    render(<EinsatzBanner stake={25} currencyWord="Münzen" />)
    expect(screen.getByTestId('duell-einsatz-banner')).toHaveTextContent('Einsatz: 25 Münzen – wer gewinnt, bekommt 50')
  })
})
