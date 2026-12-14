import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { DuellUebersicht } from './duell-uebersicht'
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
  ...over,
})

const overview = (over: Partial<DuelOverview> = {}): DuelOverview => ({
  open_challenges_count: 0,
  record: { wins: 12, losses: 5, draws: 1 },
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

describe('DuellUebersicht (PROJ-159)', () => {
  it('zeigt Bilanz und „Neues Duell“ als Hauptaktion', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview()))
    render(<DuellUebersicht darfHerausfordern />)
    expect(await screen.findByText('12 Siege · 5 Niederlagen · 1 Unentschieden')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Neues Duell' })).toHaveAttribute('href', '/duell/neu')
  })

  it('Leerzustand: ein Satz und weiterhin „Neues Duell“', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ record: { wins: 0, losses: 0, draws: 0 } })))
    render(<DuellUebersicht darfHerausfordern />)
    expect(await screen.findByTestId('duell-leer')).toHaveTextContent('Hier landen deine Duelle')
    expect(screen.getByText('Noch kein Duell gespielt')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Neues Duell' })).toHaveLength(1)
  })

  it('„Wartet auf dich“ zeigt Name, Fach, Restzeit und „Jetzt spielen“', async () => {
    api.loadDuelOverview.mockReturnValue(ok(overview({ waiting_for_me: [card('d1')] })))
    render(<DuellUebersicht darfHerausfordern />)
    const bereich = await screen.findByRole('region', { name: 'Wartet auf dich' })
    expect(within(bereich).getByText('Lena fordert dich heraus')).toBeInTheDocument()
    expect(within(bereich).getByText('STG')).toBeInTheDocument()
    expect(within(bereich).getByText(/noch 4 h/)).toBeInTheDocument()
    expect(within(bereich).getByRole('link', { name: 'Jetzt spielen' })).toHaveAttribute('href', '/duell/d1')
  })

  it('„Wartet auf Gegner“ bietet den Link zum Teilen, solange niemand angenommen hat', async () => {
    api.loadDuelOverview.mockReturnValue(
      ok(overview({ waiting_for_other: [card('d2', { role: 'challenger', other: { id: null, name: null }, my_points: 380, invite_code: 'abcdefghijklmnop1234' })] })),
    )
    render(<DuellUebersicht darfHerausfordern />)
    const bereich = await screen.findByRole('region', { name: 'Wartet auf Gegner' })
    expect(within(bereich).getByText('Wartet auf einen Gegner')).toBeInTheDocument()
    expect(within(bereich).getByText('Du: 380 Punkte')).toBeInTheDocument()
    expect(within(bereich).getByRole('button', { name: 'Link teilen' })).toBeInTheDocument()
  })

  it('„Zuletzt gespielt“: Bilanz „3 : 1“ und „Herausfordern“ – bei laufendem Duell gesperrt mit Namen', async () => {
    api.loadDuelOverview.mockReturnValue(
      ok(
        overview({
          recent: [
            { user_id: 'u-lena', name: 'Lena', wins: 3, losses: 1, draws: 0, last_played_at: '2026-12-13T10:00:00Z', open_duel_id: null, accepts_challenges: true },
            { user_id: 'u-tom', name: 'Tom', wins: 0, losses: 2, draws: 1, last_played_at: '2026-12-12T10:00:00Z', open_duel_id: 'd-open', accepts_challenges: true },
          ],
        }),
      ),
    )
    render(<DuellUebersicht darfHerausfordern />)
    const bereich = await screen.findByRole('region', { name: 'Zuletzt gespielt' })
    expect(within(bereich).getByText('Bilanz 3 : 1')).toBeInTheDocument()
    expect(within(bereich).getByRole('link', { name: 'Lena herausfordern' })).toHaveAttribute('href', '/duell/neu?gegner=u-lena')
    // Je Richtung nur ein offenes Duell: statt „Herausfordern“ steht „Wartet auf Tom“
    expect(within(bereich).getByRole('link', { name: 'Wartet auf Tom' })).toHaveAttribute('href', '/duell/d-open')
    expect(within(bereich).queryByRole('link', { name: 'Tom herausfordern' })).not.toBeInTheDocument()
  })

  it('Lehrkräfte in der Schüleransicht sehen alles, können aber nicht herausfordern', async () => {
    api.loadDuelOverview.mockReturnValue(
      ok(
        overview({
          waiting_for_me: [card('d1')],
          recent: [{ user_id: 'u-lena', name: 'Lena', wins: 1, losses: 0, draws: 0, last_played_at: '2026-12-13T10:00:00Z', open_duel_id: null, accepts_challenges: true }],
        }),
      ),
    )
    render(<DuellUebersicht darfHerausfordern={false} />)
    expect(await screen.findByText(/Herausfordern und spielen können nur Azubis/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Neues Duell' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Jetzt spielen' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Lena herausfordern' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ansehen' })).toBeInTheDocument()
  })

  it('bei einem Fehler: verständlicher Satz und „Erneut versuchen“', async () => {
    api.loadDuelOverview
      .mockReturnValueOnce(Promise.resolve({ ok: false, status: 500, message: 'Das hat nicht geklappt. Versuch es gleich noch einmal.' }))
      .mockReturnValueOnce(ok(overview()))
    render(<DuellUebersicht darfHerausfordern />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Das hat nicht geklappt')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByText('12 Siege · 5 Niederlagen · 1 Unentschieden')).toBeInTheDocument()
  })
})
