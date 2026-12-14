import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DuellErlaubenToggle } from './duell-erlauben-toggle'

const api = vi.hoisted(() => ({ setDuelChallengesAllowed: vi.fn() }))
vi.mock('@/lib/duell-api', () => api)
const toastError = vi.hoisted(() => vi.fn())
vi.mock('sonner', () => ({ toast: { error: toastError } }))

describe('DuellErlaubenToggle (PROJ-160)', () => {
  it('speichert und schaltet erst nach der Antwort um; bei Fehler bleibt der alte Stand', async () => {
    api.setDuelChallengesAllowed
      .mockResolvedValueOnce({ ok: true, data: { allowed: false } })
      .mockResolvedValueOnce({ ok: false, status: 500, message: 'x' })
    render(<DuellErlaubenToggle initialAllowed />)
    const schalter = screen.getByRole('switch', { name: 'Andere dürfen mich herausfordern' })
    expect(schalter).toBeChecked()
    fireEvent.click(schalter)
    await waitFor(() => expect(schalter).not.toBeChecked())
    expect(api.setDuelChallengesAllowed).toHaveBeenCalledWith(false)
    fireEvent.click(schalter)
    await waitFor(() => expect(toastError).toHaveBeenCalled())
    expect(schalter).not.toBeChecked()
  })
})
