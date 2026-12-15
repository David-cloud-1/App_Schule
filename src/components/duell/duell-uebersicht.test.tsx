import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { DuellUebersicht } from './duell-uebersicht'
import type { DuelCard, DuelOverview } from '@/lib/duell'

const api = vi.hoisted(() => ({
  loadDuelOverview: vi.fn(),
  loadOpenChallenges: vi.fn(),
  acceptOpenChallenge: vi.fn(),
  searchDuelOpponents: vi.fn(),
}))
const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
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
  record: { wins: 12, losses: 5, draws: 1 },
  waiting_for_me: [],
  waiting_for_other: [],
  new_results: [],
  recent: [],
  ...over,
})
const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data })

beforeEach(() => {
  Object.values(api).forEach((m) => m.mockReset())
  push.mockReset()
  api.loadOpenChallenges.mockReturnValue(ok({ challenges: [] }))
  api.searchDuelOpponents.mockReturnValue(ok({ people: [], has_more: false }))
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

const challenge = { id: 'd-offen', challenger_name: 'Mia', level: 4, subject_code: 'STG', subject_name: 'Speditionelle Prozesse', deadline_at: new Date(Date.now() + 5 * 3_600_000).toISOString() }
const person = (user_id: string, name: string, open_duel_id: string | null = null) => ({ user_id, name, level: 3, recently_active: true, open_duel_id })

describe('DuellUebersicht: Gegner finden (PROJ-160)', () => {
  beforeEach(() => {
    api.loadDuelOverview.mockReturnValue(ok(overview()))
  })

  it('offene Herausforderung: Name, Level, Fach, Restzeit ohne Punkte; „Annehmen“ öffnet das Duell', async () => {
    api.loadOpenChallenges.mockReturnValue(ok({ challenges: [challenge] }))
    api.acceptOpenChallenge.mockReturnValue(ok({ duel_id: 'd-offen' }))
    render(<DuellUebersicht darfHerausfordern />)
    const bereich = await screen.findByRole('region', { name: 'Offene Herausforderungen' })
    expect(await within(bereich).findByText('Mia')).toBeInTheDocument()
    expect(within(bereich).getByText('Level 4')).toBeInTheDocument()
    expect(within(bereich).queryByText(/Punkte/)).not.toBeInTheDocument()
    fireEvent.click(within(bereich).getByRole('button', { name: 'Herausforderung von Mia annehmen' }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/duell/d-offen'))
  })

  it('„Schon vergeben“: Satz des Servers und neu geladene Liste', async () => {
    api.loadOpenChallenges.mockReturnValueOnce(ok({ challenges: [challenge] })).mockReturnValue(ok({ challenges: [] }))
    api.acceptOpenChallenge.mockReturnValue(Promise.resolve({ ok: false, status: 409, message: 'Schon vergeben – jemand anderes war schneller' }))
    render(<DuellUebersicht darfHerausfordern />)
    fireEvent.click(await screen.findByRole('button', { name: 'Herausforderung von Mia annehmen' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Schon vergeben')
    expect(await screen.findByText('Gerade steht keine Herausforderung offen.')).toBeInTheDocument()
  })

  it('„Gegner suchen“: herausfordern, „Wartet“ gesperrt, „Mehr zeigen“ hängt an', async () => {
    api.searchDuelOpponents
      .mockReturnValueOnce(ok({ people: [person('u1', 'Lena'), person('u2', 'Tom', 'd-1')], has_more: true }))
      .mockReturnValueOnce(ok({ people: [person('u3', 'Zoe')], has_more: false }))
    render(<DuellUebersicht darfHerausfordern />)
    expect(await screen.findByRole('link', { name: 'Lena herausfordern' })).toHaveAttribute('href', '/duell/neu?gegner=u1')
    expect(screen.getByRole('button', { name: 'Wartet: Duell gegen Tom läuft schon' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Mehr zeigen' }))
    expect(await screen.findByRole('link', { name: 'Zoe herausfordern' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Lena herausfordern' })).toBeInTheDocument()
    expect(api.searchDuelOpponents).toHaveBeenLastCalledWith({ q: '', offset: 30 })
  })

  it('Suche ohne Treffer: „Niemand gefunden“ mit Hinweis auf die anderen Wege', async () => {
    render(<DuellUebersicht darfHerausfordern />)
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Nach Namen suchen' }), { target: { value: ' xy ' } })
    await waitFor(() => expect(api.searchDuelOpponents).toHaveBeenLastCalledWith({ q: 'xy', offset: 0 }))
    expect(await screen.findByText(/Niemand gefunden/)).toHaveTextContent('Zufallsgegner und offene Herausforderung')
  })

  it('wer keine Duelle annimmt, hat in „Zuletzt gespielt“ keinen Knopf', async () => {
    api.loadDuelOverview.mockReturnValue(
      ok(overview({ recent: [{ user_id: 'u-lena', name: 'Lena', wins: 1, losses: 0, draws: 0, last_played_at: '2026-12-13T10:00:00Z', open_duel_id: null, accepts_challenges: false }] })),
    )
    render(<DuellUebersicht darfHerausfordern />)
    expect(await screen.findByText('Nimmt gerade keine Duelle an')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Lena herausfordern' })).not.toBeInTheDocument()
  })

  it('eigene offene Herausforderung in „Wartet auf Gegner“ ohne Link zum Teilen', async () => {
    api.loadDuelOverview.mockReturnValue(
      ok(overview({ waiting_for_other: [card('d2', { match_kind: 'open', role: 'challenger', other: { id: null, name: null }, invite_code: 'abcdefghijklmnop1234' })] })),
    )
    render(<DuellUebersicht darfHerausfordern />)
    expect(await screen.findByText('Steht für alle offen')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Link teilen' })).not.toBeInTheDocument()
  })
})
