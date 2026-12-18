import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ReaktionsLeiste } from './reaktions-leiste'

describe('ReaktionsLeiste (PROJ-162)', () => {
  it('zeigt genau vier Reaktionen mit Text für Screenreader, ohne Freitext', () => {
    render(<ReaktionsLeiste gewaehlt={null} onWaehle={() => {}} />)
    const knoepfe = screen.getAllByRole('button')
    expect(knoepfe.map((b) => b.getAttribute('aria-label'))).toEqual(['Daumen hoch', 'Feuer', 'Wow', 'Lkw'])
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('markiert die eigene Wahl auch ohne Farbe (aria-pressed) und meldet den Tipp', () => {
    const onWaehle = vi.fn()
    render(<ReaktionsLeiste gewaehlt="feuer" onWaehle={onWaehle} />)
    expect(screen.getByRole('button', { name: 'Feuer' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Wow' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Wow' }))
    expect(onWaehle).toHaveBeenCalledWith('wow')
  })
})
