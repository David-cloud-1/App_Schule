import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { besuchsText, HeuteBesuche } from './heute-besuche'

const api = vi.hoisted(() => ({ ladeBesuchsUebersicht: vi.fn() }))
vi.mock('@/lib/betrieb-besuch-api', () => api)
vi.mock('@/components/department-provider', () => ({ useDepartment: () => ({ hofShortName: 'Betrieb' }) }))

beforeEach(() => vi.clearAllMocks())

describe('HeuteBesuche (PROJ-162)', () => {
  it('Text: Besuche und Reaktionen', () => {
    expect(besuchsText({ besuche: 3, reaktionen: [{ reaktion: 'feuer', anzahl: 2 }, { reaktion: 'daumen', anzahl: 1 }], neu: false })).toBe('3 Besuche, 2× 🔥, 1× 👍')
    expect(besuchsText({ besuche: 1, reaktionen: [], neu: false })).toBe('1 Besuch')
  })

  it('zeigt bei Besuchen die Karte mit „Neu“ und Link zur Liste', async () => {
    api.ladeBesuchsUebersicht.mockResolvedValue({ ok: true, data: { besuche: 2, reaktionen: [{ reaktion: 'feuer', anzahl: 1 }], neu: true } })
    render(<HeuteBesuche />)
    const link = await screen.findByRole('link', { name: /Besuch in deinem Betrieb/ })
    expect(link).toHaveAttribute('href', '/betrieb/besucher')
    expect(screen.getByText('Neu')).toBeInTheDocument()
  })

  it('ohne Besuche oder bei Fehler: nichts', async () => {
    api.ladeBesuchsUebersicht.mockResolvedValueOnce({ ok: true, data: { besuche: 0, reaktionen: [], neu: false } })
    const { container, rerender } = render(<HeuteBesuche />)
    await waitFor(() => expect(api.ladeBesuchsUebersicht).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
    api.ladeBesuchsUebersicht.mockResolvedValueOnce({ ok: false, art: 'sonst', meldung: 'x' })
    rerender(<HeuteBesuche key="2" />)
    await waitFor(() => expect(api.ladeBesuchsUebersicht).toHaveBeenCalledTimes(2))
    expect(container).toBeEmptyDOMElement()
  })
})
