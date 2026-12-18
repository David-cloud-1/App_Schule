import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BesuchClient } from './besuch-client'

const api = vi.hoisted(() => ({ ladeBesuch: vi.fn(), setzeReaktion: vi.fn() }))
vi.mock('@/lib/betrieb-besuch-api', () => api)
const toastApi = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('sonner', () => ({ toast: toastApi }))
vi.mock('@/components/department-provider', () => ({ useDepartment: () => ({ hofShortName: 'Betrieb', code: 'SPED' }) }))
vi.mock('./betrieb-ansicht', () => ({ BetriebAnsicht: ({ ariaLabel }: { ariaLabel: string }) => <div role="img" aria-label={ariaLabel} /> }))

const antwort = { besitzer: { id: 'o1', name: 'Lena', level: 4 }, welt: { seite: 4, items: [], bis_naechstes_land: null }, reaktion: null }

beforeEach(() => vi.clearAllMocks())

describe('BesuchClient (PROJ-162)', () => {
  it('zeigt Name, Level und die Welt zum Ansehen', async () => {
    api.ladeBesuch.mockResolvedValue({ ok: true, data: antwort })
    render(<BesuchClient besitzerId="o1" />)
    expect(await screen.findByRole('heading', { name: 'Lena' })).toBeInTheDocument()
    expect(screen.getByText('Lv.4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zurück zur Rangliste' })).toHaveAttribute('href', '/leaderboard')
    expect(screen.queryByText(/Lager|Shop/)).not.toBeInTheDocument()
  })

  it('nicht besuchbar: immer derselbe Satz und der Rückweg, keine Welt', async () => {
    api.ladeBesuch.mockResolvedValue({ ok: false, art: 'nicht-besuchbar', meldung: 'Dieser Betrieb ist gerade nicht zu besuchen.' })
    render(<BesuchClient besitzerId="o1" />)
    expect(await screen.findByText('Dieser Betrieb ist gerade nicht zu besuchen.')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Zurück zur Rangliste' })).toHaveLength(2)
    expect(screen.queryByRole('group', { name: 'Reagieren' })).not.toBeInTheDocument()
  })

  it('Reaktion setzen, ersetzen und mit demselben Tipp zurücknehmen', async () => {
    api.ladeBesuch.mockResolvedValue({ ok: true, data: antwort })
    api.setzeReaktion.mockImplementation(async (_id: string, r: string | null) => ({ ok: true, data: { reaktion: r } }))
    render(<BesuchClient besitzerId="o1" />)
    const feuer = await screen.findByRole('button', { name: 'Feuer' })
    fireEvent.click(feuer)
    await waitFor(() => expect(feuer).toHaveAttribute('aria-pressed', 'true'))
    expect(api.setzeReaktion).toHaveBeenLastCalledWith('o1', 'feuer')
    expect(toastApi.success).toHaveBeenCalledWith('Reaktion geschickt')

    fireEvent.click(screen.getByRole('button', { name: 'Wow' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Wow' })).toHaveAttribute('aria-pressed', 'true'))
    expect(feuer).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Wow' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Wow' })).toHaveAttribute('aria-pressed', 'false'))
    expect(api.setzeReaktion).toHaveBeenLastCalledWith('o1', null)
  })

  it('Netzfehler bei der Reaktion: alter Stand bleibt, Hinweis erscheint', async () => {
    api.ladeBesuch.mockResolvedValue({ ok: true, data: antwort })
    api.setzeReaktion.mockResolvedValue({ ok: false, art: 'netz', meldung: 'Gerade nicht möglich – prüf deine Verbindung.' })
    render(<BesuchClient besitzerId="o1" />)
    const daumen = await screen.findByRole('button', { name: 'Daumen hoch' })
    fireEvent.click(daumen)
    await waitFor(() => expect(toastApi.error).toHaveBeenCalledWith('Gerade nicht möglich – prüf deine Verbindung.'))
    expect(daumen).toHaveAttribute('aria-pressed', 'false')
  })
})
