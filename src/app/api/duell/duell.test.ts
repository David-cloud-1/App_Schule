import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeClient, type FakeDb } from '@/lib/__fixtures__/fake-supabase'
import { DUEL_DEADLINE_MS, type DuelFrozenQuestion, type DuelView } from '@/lib/duell'

vi.mock('@/lib/supabase-server', () => ({ createClient: vi.fn(), createServiceClient: vi.fn() }))
vi.mock('@/lib/badges', () => ({ checkAndAwardBadges: vi.fn(async () => []), toBadgeDisplay: vi.fn() }))
vi.mock('@/lib/duell-push', () => ({ pushDuelEvent: vi.fn(async () => undefined) }))
vi.mock('@/lib/departments-server', () => ({
  getDepartmentOfUser: vi.fn(),
  getDepartmentSubjectIds: vi.fn(async (dep: string) => (dep === SPED ? [STG, LOP] : [TOUR_SUBJ])),
}))
vi.mock('@/lib/departments', () => ({ getDepartmentById: vi.fn(async () => ({ name: 'Tourismus' })) }))
vi.mock('@/lib/duell-server', async (orig) => {
  const real = await orig<typeof import('@/lib/duell-server')>()
  return { ...real, pickDuelQuestions: vi.fn(async () => QUESTIONS) }
})

import { createClient, createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { pushDuelEvent } from '@/lib/duell-push'
import { pickDuelQuestions } from '@/lib/duell-server'
import { GET as overviewGET, POST as createPOST } from './route'
import { GET as viewGET } from './[id]/route'
import { POST as servePOST } from './[id]/frage/route'
import { POST as answerPOST } from './[id]/antwort/route'
import { POST as finishPOST } from './[id]/abschluss/route'
import { GET as inviteGET, POST as invitePOST } from './einladung/[code]/route'

const SPED = 'dep-sped'
const TOUR = 'dep-tour'
const STG = '50000000-0000-4000-8000-000000000001'
const LOP = '50000000-0000-4000-8000-000000000002'
const TOUR_SUBJ = '50000000-0000-4000-8000-000000000009'
const A = 'a0000000-0000-4000-8000-000000000001'
const B = 'a0000000-0000-4000-8000-000000000002'
const C = 'a0000000-0000-4000-8000-000000000003'
const T = 'a0000000-0000-4000-8000-000000000004' // Tourismus
const TEACHER = 'a0000000-0000-4000-8000-000000000005'
const opt = (q: number, o: number) => `00000000-0000-4000-8000-0000000000${q}${o}`

const QUESTIONS: DuelFrozenQuestion[] = Array.from({ length: 5 }, (_, q) => ({
  question_id: `90000000-0000-4000-8000-00000000000${q}`,
  question_text: `Frage ${q}`,
  difficulty: 'mittel',
  explanation: `Erklärung ${q}`,
  options: [0, 1, 2, 3].map((o) => ({ id: opt(q, o), option_text: `Antwort ${o}` })),
  correct_option_id: opt(q, 0),
}))

let db: FakeDb
let settleCalls: { p_duel_id: string; p_end_kind: string }[]

function profile(id: string, department: string, role = 'student', pseudonym = `Nutzer-${id.slice(-1)}`) {
  return {
    id,
    department_id: department,
    display_name: `Klarname ${id.slice(-1)}`,
    pseudonym,
    show_real_name: false,
    role,
    total_xp: 0,
    current_streak: 0,
    longest_streak: 0,
    last_session_date: null,
  }
}

/** Abrechnung wie in der Datenbank-Funktion, vereinfacht (Belohnung ohne Grenzen) */
function fakeSettle(args: Record<string, unknown>) {
  const id = args.p_duel_id as string
  const end = args.p_end_kind as string
  settleCalls.push({ p_duel_id: id, p_end_kind: end })
  const d = db.tables.duels.find((x) => x.id === id)
  if (!d) return { data: 'missing', error: null }
  if (d.status === 'finished') return { data: 'already', error: null }
  const plays = db.tables.duel_plays.filter((p) => p.duel_id === id)
  const c = plays.find((p) => p.role === 'challenger')!
  const o = plays.find((p) => p.role === 'opponent')
  let winner: string | null = null
  if (end === 'played') {
    const cp = c.points as number
    const op = o!.points as number
    winner = cp > op ? (d.challenger_id as string) : op > cp ? (d.opponent_id as string) : null
  } else if (end === 'walkover') winner = d.challenger_id as string
  Object.assign(d, { status: 'finished', end_kind: end, winner_id: winner, finished_at: new Date().toISOString() })
  for (const p of plays.filter((x) => x.finished_at)) {
    const outcome = end !== 'played' ? end : winner === null ? 'draw' : winner === p.user_id ? 'win' : 'loss'
    Object.assign(p, { outcome, reward_status: 'granted', xp_awarded: 42, coins_awarded: 7 })
  }
  return { data: 'settled', error: null }
}

function signIn(userId: string | null) {
  const profiles = db.tables.profiles
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: vi.fn(async () => ({ data: { user: userId ? { id: userId } : null } })) },
    from: (table: string) => createFakeClient(db).from(table),
  } as never)
  vi.mocked(getDepartmentOfUser).mockImplementation(async (_c, uid: string) => {
    const p = profiles.find((x) => x.id === uid)
    return p ? ({ id: p.department_id } as never) : null
  })
}

const json = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) })
const idParams = (id: string) => ({ params: Promise.resolve({ id }) })
const codeParams = (code: string) => ({ params: Promise.resolve({ code }) })

async function create(by: string, body: Record<string, unknown>) {
  signIn(by)
  return createPOST(json(body))
}

/** Ganze Runde spielen: richtig, wenn `right[i]` */
async function playAll(user: string, duelId: string, right: boolean[]) {
  signIn(user)
  for (let i = 0; i < right.length; i++) {
    const served = await (await servePOST(new Request('http://x', { method: 'POST' }), idParams(duelId))).json()
    expect(served.index).toBe(i)
    expect(JSON.stringify(served)).not.toContain('correct_option_id')
    const res = await answerPOST(json({ index: i, option_id: opt(i, right[i] ? 0 : 1) }), idParams(duelId))
    expect(res.status).toBe(200)
  }
  return finishPOST(new Request('http://x', { method: 'POST' }), idParams(duelId))
}

async function viewAs(user: string, duelId: string) {
  signIn(user)
  const res = await viewGET(new Request('http://x'), idParams(duelId))
  return { status: res.status, body: (await res.json()) as DuelView }
}

beforeEach(() => {
  vi.clearAllMocks()
  settleCalls = []
  db = {
    tables: {
      profiles: [profile(A, SPED), profile(B, SPED), profile(C, SPED), profile(T, TOUR), profile(TEACHER, SPED, 'teacher')],
      subjects: [
        { id: STG, code: 'STG', name: 'Spedition' },
        { id: LOP, code: 'LOP', name: 'Logistik' },
      ],
      duels: [],
      duel_plays: [],
      push_subscriptions: [],
    },
    unique: {
      duels: [
        (r) => (r.invite_code as string) ?? null,
        (r) => (['preparing', 'open'].includes(r.status as string) && r.opponent_id ? `${r.challenger_id}>${r.opponent_id}` : null),
      ],
      duel_plays: [(r) => `${r.duel_id}/${r.user_id}`, (r) => `${r.duel_id}:${r.role}`],
    },
    rpc: (name, args) => (name === 'duel_settle' ? fakeSettle(args) : { data: null, error: { message: 'unknown rpc' } }),
  }
  vi.mocked(createServiceClient).mockImplementation(() => createFakeClient(db) as never)
})

describe('Anmeldung und Rolle', () => {
  it('ohne Anmeldung 401', async () => {
    signIn(null)
    expect((await overviewGET()).status).toBe(401)
    expect((await createPOST(json({ subject_id: STG }))).status).toBe(401)
  })

  it('Lehrkräfte dürfen nicht herausfordern oder spielen', async () => {
    const res = await create(TEACHER, { subject_id: STG })
    expect(res.status).toBe(403)
    signIn(TEACHER)
    expect((await servePOST(new Request('http://x', { method: 'POST' }), idParams(A))).status).toBe(403)
  })
})

describe('Duell anlegen', () => {
  it('prüft die Eingabe', async () => {
    expect((await create(A, { subject_id: 'kein-uuid' })).status).toBe(400)
  })

  it('nur Fächer des eigenen Bereichs', async () => {
    expect((await create(A, { subject_id: TOUR_SUBJ })).status).toBe(400)
  })

  it('nicht gegen sich selbst, nicht gegen andere Bereiche, nicht gegen Lehrkräfte', async () => {
    expect((await create(A, { subject_id: STG, opponent_id: A })).status).toBe(400)
    expect((await create(A, { subject_id: STG, opponent_id: T })).status).toBe(403)
    expect((await create(A, { subject_id: STG, opponent_id: TEACHER })).status).toBe(404)
  })

  it('zu wenige Fragen → 409', async () => {
    vi.mocked(pickDuelQuestions).mockResolvedValueOnce(null)
    expect((await create(A, { subject_id: STG })).status).toBe(409)
  })

  it('legt Duell und Runden an; zweites laufendes Duell gegen dieselbe Person → 409', async () => {
    const res = await create(A, { subject_id: STG, opponent_id: B })
    expect(res.status).toBe(201)
    const { duel_id } = await res.json()
    expect(db.tables.duels).toHaveLength(1)
    expect(db.tables.duels[0]).toMatchObject({ id: duel_id, status: 'preparing', challenger_id: A, opponent_id: B })
    expect(db.tables.duel_plays.map((p) => p.role).sort()).toEqual(['challenger', 'opponent'])

    expect((await create(A, { subject_id: LOP, opponent_id: B })).status).toBe(409)
    // Gegenrichtung ist erlaubt
    expect((await create(B, { subject_id: STG, opponent_id: A })).status).toBe(201)
  })
})

describe('Ein ganzes Duell', () => {
  it('Herausforderer spielt, Gegner sieht vorher nichts, danach sehen beide das Ergebnis', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()

    // B kann noch nicht spielen, solange A nicht fertig ist
    signIn(B)
    expect((await servePOST(new Request('http://x', { method: 'POST' }), idParams(duel_id))).status).toBe(410)

    const finishA = await playAll(A, duel_id, [true, true, true, true, false])
    expect(finishA.status).toBe(200)
    const duel = db.tables.duels[0]
    expect(duel.status).toBe('open')
    expect(Date.parse(duel.deadline_at as string) - Date.parse(duel.open_at as string)).toBe(DUEL_DEADLINE_MS)
    await vi.waitFor(() => expect(pushDuelEvent).toHaveBeenCalledWith(expect.anything(), B, expect.stringContaining('STG'), `/duell/${duel_id}`))

    // A spielt nicht noch einmal
    signIn(A)
    const again = await (await servePOST(new Request('http://x', { method: 'POST' }), idParams(duel_id))).json()
    expect(again.done).toBe(true)

    // B sieht vor dem Spielen weder Punkte noch Lösungen von A; Name ist das Pseudonym
    const before = await viewAs(B, duel_id)
    expect(before.body.other).toEqual({ id: A, name: 'Nutzer-1', points: null })
    expect(before.body.comparison).toBeNull()
    expect(before.body.can_play).toBe(true)
    expect(JSON.stringify(before.body)).not.toContain('Klarname')

    const finishB = await playAll(B, duel_id, [true, false, false, false, false])
    expect(finishB.status).toBe(200)
    expect(settleCalls).toEqual([{ p_duel_id: duel_id, p_end_kind: 'played' }])
    await vi.waitFor(() => expect(pushDuelEvent).toHaveBeenCalledWith(expect.anything(), A, expect.stringContaining('Nutzer-2'), `/duell/${duel_id}`))

    const resultB = (await finishB.json()).view as DuelView
    expect(resultB.outcome).toBe('loss')
    expect(resultB.other.points).toBeGreaterThan(resultB.me.points ?? 0)
    expect(resultB.comparison).toHaveLength(5)

    const resultA = await viewAs(A, duel_id)
    expect(resultA.body.outcome).toBe('win')
    expect(resultA.body.reward).toEqual({ status: 'granted', xp: 42, coins: 7 })
    // Ansehen markiert das Ergebnis als gesehen
    expect(db.tables.duel_plays.find((p) => p.user_id === A)!.result_seen_at).not.toBeNull()
  })

  it('Fremde bekommen 404, auch für Antworten', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    expect((await viewAs(C, duel_id)).status).toBe(404)
    signIn(C)
    expect((await answerPOST(json({ index: 0, option_id: opt(0, 0) }), idParams(duel_id))).status).toBe(404)
  })

  it('Antwort auf eine Frage, die nicht dran ist → 409; Runde beenden mit offenen Fragen → 409', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG })).json()
    signIn(A)
    await servePOST(new Request('http://x', { method: 'POST' }), idParams(duel_id))
    expect((await answerPOST(json({ index: 3, option_id: opt(3, 0) }), idParams(duel_id))).status).toBe(409)
    expect((await finishPOST(new Request('http://x', { method: 'POST' }), idParams(duel_id))).status).toBe(409)
  })

  it('Frist abgelaufen, Gegner hat nicht begonnen → beim Öffnen kampfloser Sieg', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    db.tables.duels[0].deadline_at = new Date(Date.now() - 1000).toISOString()

    const seen = await viewAs(A, duel_id)
    expect(settleCalls).toEqual([{ p_duel_id: duel_id, p_end_kind: 'walkover' }])
    expect(seen.body.outcome).toBe('walkover')

    const forB = await viewAs(B, duel_id)
    expect(forB.body.outcome).toBe('loss')
    expect(forB.body.can_play).toBe(false)
  })
})

describe('Einladungslink', () => {
  async function openInvite() {
    const { duel_id } = await (await create(A, { subject_id: STG })).json()
    await playAll(A, duel_id, [true, false, true, false, true])
    return { duel_id, code: db.tables.duels[0].invite_code as string }
  }

  it('Herausforderer sieht den Link in seiner Ansicht', async () => {
    const { duel_id, code } = await openInvite()
    expect((await viewAs(A, duel_id)).body.invite_code).toBe(code)
  })

  it('erste Person nimmt an, zweite sieht „schon vergeben“, Annehmen ist wiederholbar', async () => {
    const { duel_id, code } = await openInvite()

    signIn(B)
    const info = await (await inviteGET(new Request('http://x'), codeParams(code))).json()
    expect(info).toMatchObject({ state: 'available', challenger_name: 'Nutzer-1', subject: { code: 'STG' } })

    const accepted = await invitePOST(new Request('http://x', { method: 'POST' }), codeParams(code))
    expect(await accepted.json()).toEqual({ duel_id })
    expect(db.tables.duels[0].opponent_id).toBe(B)
    expect(db.tables.duel_plays.some((p) => p.user_id === B && p.role === 'opponent')).toBe(true)
    // nochmal → gleiche Antwort
    expect(await (await invitePOST(new Request('http://x', { method: 'POST' }), codeParams(code))).json()).toEqual({ duel_id })

    signIn(C)
    expect((await invitePOST(new Request('http://x', { method: 'POST' }), codeParams(code))).status).toBe(409)
    expect((await (await inviteGET(new Request('http://x'), codeParams(code))).json()).state).toBe('taken')
  })

  it('eigener Link, anderer Bereich, unbekannter Code', async () => {
    const { code } = await openInvite()
    signIn(A)
    expect((await (await inviteGET(new Request('http://x'), codeParams(code))).json()).state).toBe('own')
    expect((await invitePOST(new Request('http://x', { method: 'POST' }), codeParams(code))).status).toBe(409)

    signIn(T)
    const other = await (await inviteGET(new Request('http://x'), codeParams(code))).json()
    expect(other).toMatchObject({ state: 'other_department', challenger_name: null, department_name: 'Tourismus' })
    expect((await invitePOST(new Request('http://x', { method: 'POST' }), codeParams(code))).status).toBe(403)

    signIn(B)
    expect((await (await inviteGET(new Request('http://x'), codeParams('x'.repeat(20)))).json()).state).toBe('not_found')
  })

  it('niemand nimmt an → nach Ablauf „abgelaufen“, Herausforderer wird abgerechnet', async () => {
    const { code } = await openInvite()
    db.tables.duels[0].deadline_at = new Date(Date.now() - 1000).toISOString()
    signIn(B)
    expect((await (await inviteGET(new Request('http://x'), codeParams(code))).json()).state).toBe('expired')
    expect(settleCalls.map((c) => c.p_end_kind)).toEqual(['unclaimed'])
  })
})

describe('Übersicht', () => {
  it('ordnet Duelle richtig ein und zählt die Bilanz', async () => {
    const first = (await (await create(A, { subject_id: STG, opponent_id: B })).json()).duel_id
    await playAll(A, first, [true, true, true, true, true])
    await playAll(B, first, [false, false, false, false, false])
    const second = (await (await create(C, { subject_id: STG, opponent_id: A })).json()).duel_id
    await playAll(C, second, [true, false, false, false, false])
    const third = (await (await create(A, { subject_id: LOP })).json()).duel_id
    await playAll(A, third, [true, true, false, false, false])

    signIn(A)
    const o = await (await overviewGET()).json()
    expect(o.record).toEqual({ wins: 1, losses: 0, draws: 0 })
    expect(o.waiting_for_me.map((c: { id: string }) => c.id)).toEqual([second])
    expect(o.waiting_for_other.map((c: { id: string }) => c.id)).toEqual([third])
    expect(o.waiting_for_other[0].invite_code).toBeTruthy()
    expect(o.new_results.map((c: { id: string }) => c.id)).toEqual([first])
    expect(o.recent).toEqual([expect.objectContaining({ user_id: B, name: 'Nutzer-2', wins: 1, losses: 0, open_duel_id: null })])
  })
})
