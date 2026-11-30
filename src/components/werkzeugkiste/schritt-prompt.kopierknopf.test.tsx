import { describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { KopierKnopf } from './schritt-prompt'

const gruen = () => screen.getByRole('button').className.split(' ').includes('bg-ws-green')

describe('KopierKnopf: Farbe (PROJ-135, BUG-1)', () => {
  it('bleibt nach erledigtem Schritt Umriss, auch wenn „Kopiert“ verschwunden ist', async () => {
    vi.useFakeTimers()
    Object.assign(navigator, { clipboard: { writeText: async () => {} } })
    const knopf = (erledigt: boolean) => <KopierKnopf text="a" label="Auftrag kopieren" erledigt={erledigt} />
    const { rerender } = render(knopf(false))
    expect(gruen()).toBe(true)
    await act(async () => { fireEvent.click(screen.getByRole('button')) })
    rerender(knopf(true))
    act(() => { vi.advanceTimersByTime(3000) })
    expect(screen.getByRole('button')).toHaveTextContent('Auftrag kopieren')
    expect(gruen()).toBe(false)
    vi.useRealTimers()
  })
})
