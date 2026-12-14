import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DuellNeu } from './duell-neu'
import type { DuelView } from '@/lib/duell'

const api = vi.hoisted(() => ({
  createDuel: vi.fn(),
  loadDuel: vi.fn(),
  searchDuelOpponents: vi.fn(),
  loadDuelSubjects: vi.fn(),
}))
vi.mock('@/lib/duell-api', () => api)
const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data })
const subjects = {
  subjects: [
    { id: 's-stg', code: 'STG', name: 'Speditionelle Prozesse', available: true },
    { id: 's-lop', code: 'LOP', name: 'Logistische Leistungsprozesse', available: false },
  ],
}

beforeEach(() => {
  Object.values(api).forEach((m) => m.mockReset())
  push.mockReset()
  api.loadDuelSubjects.mockReturnValue(ok(subjects))
})

describe('DuellNeu (PROJ-159)', () => {
  it('fragt nur nach dem Fach; Fächer mit zu wenigen Fragen sind gesperrt und sagen warum', async () => {
    render(<DuellNeu />)
    expect(await screen.findByRole('button', { name: /Speditionelle Prozesse/ })).toBeEnabled()
    const gesperrt = screen.getByRole('button', { name: /Logistische Leistungsprozesse/ })
    expect(gesperrt).toBeDisabled()
    expect(screen.getByText('Zu wenige Fragen für ein Duell')).toBeInTheDocument()
  })

  it('nach dem Fach drei Wege; Zufallsgegner legt bei Doppeltippen nur ein Duell an', async () => {
    api.createDuel.mockReturnValue(ok({ duel_id: 'd-7', fell_back_to_open: false }))
    render(<DuellNeu />)
    fireEvent.click(await screen.findByRole('button', { name: /Speditionelle Prozesse/ }))
    expect(screen.getByRole('button', { name: /Offene Herausforderung/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Link teilen/ })).toBeInTheDocument()
    expect(api.createDuel).not.toHaveBeenCalled()
    const zufall = screen.getByRole('button', { name: /Zufallsgegner/ })
    fireEvent.click(zufall)
    fireEvent.click(zufall)
    await waitFor(() => expect(push).toHaveBeenCalledWith('/duell/d-7'))
    expect(api.createDuel).toHaveBeenCalledTimes(1)
    expect(api.createDuel).toHaveBeenCalledWith({ subject_id: 's-stg', mode: 'random' })
  })

  it('niemand frei: Satz zeigen, die Runde beginnt erst per Knopf', async () => {
    api.createDuel.mockReturnValue(ok({ duel_id: 'd-o', match_kind: 'open', fell_back_to_open: true }))
    render(<DuellNeu />)
    fireEvent.click(await screen.findByRole('button', { name: /Speditionelle Prozesse/ }))
    fireEvent.click(screen.getByRole('button', { name: /Zufallsgegner/ }))
    expect(await screen.findByRole('status')).toHaveTextContent('Gerade ist niemand frei – deine Herausforderung steht jetzt für alle offen.')
    expect(screen.getByRole('link', { name: 'Deine Runde spielen' })).toHaveAttribute('href', '/duell/d-o')
    expect(push).not.toHaveBeenCalled()
  })

  it('aus „Zuletzt gespielt“: Gegner steht fest und wird mitgeschickt', async () => {
    api.searchDuelOpponents.mockReturnValue(
      ok({ people: [{ user_id: 'u-lena', name: 'Lena', level: 2, recently_active: true, open_duel_id: null }], has_more: false }),
    )
    api.createDuel.mockReturnValue(ok({ duel_id: 'd-8' }))
    render(<DuellNeu gegnerId="u-lena" />)
    expect(await screen.findByText('Duell gegen Lena')).toBeInTheDocument()
    expect(api.searchDuelOpponents).toHaveBeenCalledWith({ id: 'u-lena' })
    fireEvent.click(screen.getByRole('button', { name: /Speditionelle Prozesse/ }))
    await waitFor(() => expect(api.createDuel).toHaveBeenCalledWith({ subject_id: 's-stg', opponent_id: 'u-lena' }))
  })

  it('Revanche übernimmt Gegner und Fach des letzten Duells, das Fach bleibt änderbar', async () => {
    const view = {
      id: 'd-alt',
      subject: { id: 's-stg', code: 'STG', name: 'Speditionelle Prozesse' },
      other: { id: 'u-lena', name: 'Lena', points: 200 },
    } as unknown as DuelView
    api.loadDuel.mockReturnValue(ok(view))
    api.createDuel.mockReturnValue(ok({ duel_id: 'd-neu' }))
    render(<DuellNeu revancheId="d-alt" />)
    expect(await screen.findByText('Duell gegen Lena')).toBeInTheDocument()
    expect(screen.getByText('Wie im letzten Duell')).toBeInTheDocument()
    expect(api.loadDuel).toHaveBeenCalledWith('d-alt')
    fireEvent.click(screen.getByRole('button', { name: /Speditionelle Prozesse/ }))
    await waitFor(() => expect(api.createDuel).toHaveBeenCalledWith({ subject_id: 's-stg', opponent_id: 'u-lena' }))
  })

  it('läuft schon ein Duell gegen diese Person, steht der Satz des Servers da und man kann es erneut versuchen', async () => {
    api.createDuel
      .mockReturnValueOnce(Promise.resolve({ ok: false, status: 409, message: 'Gegen diese Person läuft schon ein Duell von dir' }))
      .mockReturnValueOnce(ok({ duel_id: 'd-9' }))
    render(<DuellNeu />)
    fireEvent.click(await screen.findByRole('button', { name: /Speditionelle Prozesse/ }))
    fireEvent.click(screen.getByRole('button', { name: /Link teilen/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Gegen diese Person läuft schon ein Duell von dir')
    expect(screen.getByRole('link', { name: 'Zu den Duellen' })).toHaveAttribute('href', '/duell')
    fireEvent.click(screen.getByRole('button', { name: /Link teilen/ }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/duell/d-9'))
  })

  it('Ladefehler: Satz und „Erneut versuchen“', async () => {
    api.loadDuelSubjects
      .mockReset()
      .mockReturnValueOnce(Promise.resolve({ ok: false, status: 0, message: 'Keine Verbindung. Prüfe dein Netz und versuch es noch einmal.' }))
      .mockReturnValueOnce(ok(subjects))
    render(<DuellNeu />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Keine Verbindung')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByRole('button', { name: /Speditionelle Prozesse/ })).toBeInTheDocument()
  })
})
