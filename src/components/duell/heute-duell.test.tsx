import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { HeuteDuell } from './heute-duell'
import type { DuelCard, DuelOverview } from '@/lib/duell'

const api = vi.hoisted(() => ({ loadDuelOverview: vi.fn() }))
vi.mock('@/lib/duell-api', () => api)

const card = (id: string, over: Partial<DuelCard> = {}): DuelCard => ({
  id,
  match_kind: 'link',
  role: 'opponent',
  other: { id: 'x', name: 'Lena' },
  subject_code: 'STG',
  subject_name: 'Speditionelle Prozesse',
  deadline_at: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  my_points: null,
  invite_code: null,
  outcome: null,
  stake: 0,
  needs_accept: false,
  ...over,
})
const overview = (over: Partial<DuelOverview> = {}): DuelOverview => ({
  open_challenges_count: 0,
  record: { wins: 0, losses: 0, draws: 0 },
  waiting_for_me: [],
  waiting_for_other: [],
  new_results: [],
  recent: [],
  ...over,
})
const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data })

beforeEach(() => {
  api.loadDuelOverview.mockReset()
})

describe('HeuteDuell (PROJ-159)', () => {
  it('der Einstieg steht sofort da, Karten erst nach dem Laden', async () => {
    api.loadDuelOverview.mockReturnValue(new Promise(() => {}))
    render(<HeuteDuell />)
    expect(screen.getByRole('link', { name: /Duell/ })).toHaveAttribute('href', '/duell')
    expect(screen.queryByTestId('heute-duell-karten')).not.toBeInTheDocument()
  })

  it('eine Karte je Duell: Name, Fach, Restzeit und „Jetzt spielen“', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ waiting_for_me: [card('d1'), card('d2', { other: { id: 'y', name: 'Tom' } })] })))
    render(<HeuteDuell />)
    expect(await screen.findByText('Lena fordert dich heraus')).toBeInTheDocument()
    expect(screen.getByText('Tom fordert dich heraus')).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: 'Jetzt spielen' })
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/duell/d1', '/duell/d2'])
    expect(screen.getAllByText(/noch 4 h/).length).toBeGreaterThan(0)
  })

  it('mehr als zwei werden zu „3 Duelle warten auf dich“', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ waiting_for_me: [card('1'), card('2'), card('3')] })))
    render(<HeuteDuell />)
    expect(await screen.findByText('3 Duelle warten auf dich')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Jetzt spielen' })).not.toBeInTheDocument()
  })

  it('Ergebnis für den Herausforderer: „Lena hat gespielt – sieh dir das Ergebnis an“', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ new_results: [card('d5', { role: 'challenger', outcome: 'win' })] })))
    render(<HeuteDuell />)
    expect(await screen.findByText('Lena hat gespielt – sieh dir das Ergebnis an')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ergebnis ansehen' })).toHaveAttribute('href', '/duell/d5')
  })

  it('zeigt die Bilanz im Einstieg, sobald es eine gibt', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ record: { wins: 2, losses: 1, draws: 0 } })))
    render(<HeuteDuell />)
    expect(await screen.findByText('2 Siege · 1 Niederlage · 0 Unentschieden')).toBeInTheDocument()
  })

  it('schlägt das Laden fehl, bleibt nur der Einstieg – keine Fehlermeldung auf „Heute“', async () => {
    api.loadDuelOverview.mockReturnValue(Promise.resolve({ ok: false, status: 500, message: 'x' }))
    render(<HeuteDuell />)
    await waitFor(() => expect(api.loadDuelOverview).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Duell/ })).toBeInTheDocument()
  })

  it('PROJ-160: ein Hinweis auf offene Herausforderungen, nicht für Lehrkräfte', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ open_challenges_count: 2 })))
    const { unmount } = render(<HeuteDuell />)
    expect(await screen.findByRole('link', { name: /2 offene Herausforderungen in deinem Bereich/ })).toHaveAttribute('href', '/duell')
    unmount()
    render(<HeuteDuell darfSpielen={false} />)
    await waitFor(() => expect(api.loadDuelOverview).toHaveBeenCalledTimes(2))
    expect(screen.queryByText(/offene Herausforderungen/)).not.toBeInTheDocument()
  })

  it('Lehrkräfte sehen die Karten, aber ohne „Jetzt spielen“', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ waiting_for_me: [card('d1')] })))
    render(<HeuteDuell darfSpielen={false} />)
    expect(await screen.findByText('Lena fordert dich heraus')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Jetzt spielen' })).not.toBeInTheDocument()
  })
})
