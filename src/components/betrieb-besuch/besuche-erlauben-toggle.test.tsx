import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BesucheErlaubenToggle } from './besuche-erlauben-toggle'

const api = vi.hoisted(() => ({ setzeBesucheErlaubt: vi.fn() }))
vi.mock('@/lib/betrieb-besuch-api', () => api)
const toastError = vi.hoisted(() => vi.fn())
vi.mock('sonner', () => ({ toast: { error: toastError } }))
const bereich = vi.hoisted(() => ({ hofShortName: 'Betrieb' }))
vi.mock('@/components/department-provider', () => ({ useDepartment: () => bereich }))

describe('BesucheErlaubenToggle (PROJ-162)', () => {
  it('speichert und schaltet erst nach der Antwort um; bei Fehler bleibt der alte Stand', async () => {
    api.setzeBesucheErlaubt.mockResolvedValueOnce({ ok: true, data: { erlaubt: false } }).mockResolvedValueOnce({ ok: false, art: 'sonst', meldung: 'x' })
    render(<BesucheErlaubenToggle initialAllowed />)
    const schalter = screen.getByRole('switch', { name: 'Andere dürfen meinen Betrieb ansehen' })
    expect(schalter).toBeChecked()
    fireEvent.click(schalter)
    await waitFor(() => expect(schalter).not.toBeChecked())
    expect(api.setzeBesucheErlaubt).toHaveBeenCalledWith(false)
    fireEvent.click(schalter)
    await waitFor(() => expect(toastError).toHaveBeenCalled())
    expect(schalter).not.toBeChecked()
  })

  it('sagt im Tourismus „Resort“ statt „Betrieb“', () => {
    bereich.hofShortName = 'Resort'
    render(<BesucheErlaubenToggle initialAllowed={false} />)
    expect(screen.getByRole('switch', { name: 'Andere dürfen mein Resort ansehen' })).toBeInTheDocument()
    expect(screen.getByText(/Niemand kann dein Resort ansehen/)).toBeInTheDocument()
    bereich.hofShortName = 'Betrieb'
  })
})
