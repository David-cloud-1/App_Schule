import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DuellEinladung } from './duell-einladung'
import type { DuelInvite } from '@/lib/duell'

const api = vi.hoisted(() => ({ loadDuelInvite: vi.fn(), acceptDuelInvite: vi.fn() }))
vi.mock('@/lib/duell-api', () => api)
const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const invite = (over: Partial<DuelInvite> = {}): DuelInvite => ({
  state: 'available',
  challenger_name: 'Lena',
  subject: { code: 'STG', name: 'Speditionelle Prozesse' },
  deadline_at: new Date(Date.now() + 3_600_000 * 20).toISOString(),
  duel_id: null,
  department_name: null,
  stake: 0,
  accept_blocked_reason: null,
  ...over,
})
const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data })

beforeEach(() => {
  Object.values(api).forEach((m) => m.mockReset())
  push.mockReset()
})

describe('DuellEinladung (PROJ-159)', () => {
  it('zeigt, wer herausfordert und in welchem Fach, ohne Punkte', async () => {
    api.loadDuelInvite.mockReturnValue(ok(invite()))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByText('Lena fordert dich heraus')).toBeInTheDocument()
    expect(screen.getByText('STG')).toBeInTheDocument()
    expect(screen.getByText(/Punkte siehst du erst nach deiner Runde/)).toBeInTheDocument()
    expect(api.loadDuelInvite).toHaveBeenCalledWith('abcdefghijklmnop1234')
  })

  it('Annehmen legt das Duell an und führt hinein – auch bei Doppeltippen nur einmal', async () => {
    api.loadDuelInvite.mockReturnValue(ok(invite()))
    api.acceptDuelInvite.mockReturnValue(ok({ duel_id: 'd-9' }))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    const knopf = await screen.findByRole('button', { name: 'Duell annehmen' })
    fireEvent.click(knopf)
    fireEvent.click(knopf)
    await waitFor(() => expect(push).toHaveBeenCalledWith('/duell/d-9'))
    expect(api.acceptDuelInvite).toHaveBeenCalledTimes(1)
  })

  it('hat jemand schneller angenommen, zeigt die Seite den neuen Stand', async () => {
    api.loadDuelInvite.mockReturnValueOnce(ok(invite())).mockReturnValueOnce(ok(invite({ state: 'taken' })))
    api.acceptDuelInvite.mockReturnValue(Promise.resolve({ ok: false, status: 409, message: 'Dieses Duell hat schon einen Gegner' }))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    fireEvent.click(await screen.findByRole('button', { name: 'Duell annehmen' }))
    expect(await screen.findByText('Dieses Duell hat schon einen Gegner', { selector: 'h2' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Selbst herausfordern' })).toHaveAttribute('href', '/duell/neu')
  })

  it('anderer Bereich: Meldung mit Bereichsname, kein Annehmen', async () => {
    api.loadDuelInvite.mockReturnValue(
      ok(invite({ state: 'other_department', challenger_name: null, subject: null, department_name: 'Tourismus' })),
    )
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByText(/Dieses Duell ist für Azubis aus Tourismus\. Fordere jemanden aus deinem Bereich heraus\./)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Duell annehmen' })).not.toBeInTheDocument()
  })

  it('eigenes Duell: „Das ist dein eigenes Duell“ mit Weg zurück', async () => {
    api.loadDuelInvite.mockReturnValue(ok(invite({ state: 'own', duel_id: 'd-1' })))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByText('Das ist dein eigenes Duell')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zu meinem Duell' })).toHaveAttribute('href', '/duell/d-1')
  })

  it('schon angenommen: führt ins Duell', async () => {
    api.loadDuelInvite.mockReturnValue(ok(invite({ state: 'mine', duel_id: 'd-2' })))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByRole('link', { name: 'Zum Duell' })).toHaveAttribute('href', '/duell/d-2')
  })

  it('abgelaufen und unbekannt haben freundliche Texte', async () => {
    api.loadDuelInvite.mockReturnValueOnce(ok(invite({ state: 'expired' })))
    const { unmount } = render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByText('Diese Einladung ist abgelaufen')).toBeInTheDocument()
    unmount()
    api.loadDuelInvite.mockReturnValueOnce(ok(invite({ state: 'not_found' })))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByText('Diese Einladung finde ich nicht')).toBeInTheDocument()
  })

  it('Lehrkräfte in der Schüleransicht können nicht annehmen', async () => {
    api.loadDuelInvite.mockReturnValue(ok(invite()))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi={false} />)
    expect(await screen.findByText('Lena fordert dich heraus')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Duell annehmen' })).not.toBeInTheDocument()
  })

  it('ein Ladefehler zeigt einen Satz und „Erneut versuchen“', async () => {
    api.loadDuelInvite
      .mockReturnValueOnce(Promise.resolve({ ok: false, status: 0, message: 'Keine Verbindung. Prüfe dein Netz und versuch es noch einmal.' }))
      .mockReturnValueOnce(ok(invite()))
    render(<DuellEinladung code="abcdefghijklmnop1234" istAzubi />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Keine Verbindung')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByText('Lena fordert dich heraus')).toBeInTheDocument()
  })
})
