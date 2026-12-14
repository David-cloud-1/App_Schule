import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DuellNeu } from './duell-neu'
import type { DuelView } from '@/lib/duell'

const api = vi.hoisted(() => ({
  createDuel: vi.fn(),
  loadDuel: vi.fn(),
  loadDuelOverview: vi.fn(),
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

  it('Fach antippen legt das Duell an und öffnet es – bei Doppeltippen nur einmal', async () => {
    api.createDuel.mockReturnValue(ok({ duel_id: 'd-7' }))
    render(<DuellNeu />)
    const knopf = await screen.findByRole('button', { name: /Speditionelle Prozesse/ })
    fireEvent.click(knopf)
    fireEvent.click(knopf)
    await waitFor(() => expect(push).toHaveBeenCalledWith('/duell/d-7'))
    expect(api.createDuel).toHaveBeenCalledTimes(1)
    expect(api.createDuel).toHaveBeenCalledWith({ subject_id: 's-stg' })
  })

  it('aus „Zuletzt gespielt“: Gegner steht fest und wird mitgeschickt', async () => {
    api.loadDuelOverview.mockReturnValue(
      ok({
        record: { wins: 0, losses: 0, draws: 0 },
        waiting_for_me: [],
        waiting_for_other: [],
        new_results: [],
        recent: [{ user_id: 'u-lena', name: 'Lena', wins: 1, losses: 0, draws: 0, last_played_at: '2026-12-13T10:00:00Z', open_duel_id: null }],
      }),
    )
    api.createDuel.mockReturnValue(ok({ duel_id: 'd-8' }))
    render(<DuellNeu gegnerId="u-lena" />)
    expect(await screen.findByText('Duell gegen Lena')).toBeInTheDocument()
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
    expect(await screen.findByRole('alert')).toHaveTextContent('Gegen diese Person läuft schon ein Duell von dir')
    expect(screen.getByRole('link', { name: 'Zu den Duellen' })).toHaveAttribute('href', '/duell')
    fireEvent.click(screen.getByRole('button', { name: /Speditionelle Prozesse/ }))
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
