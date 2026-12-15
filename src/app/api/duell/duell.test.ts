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
vi.mock('@/lib/answer-key', () => ({ getLockedQuestionIds: vi.fn(async () => new Set<string>()) }))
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
import { GET as subjectsGET } from './faecher/route'
import { GET as challengesGET } from './herausforderungen/route'
import { POST as challengeAcceptPOST } from './herausforderungen/[id]/route'
import { GET as searchGET } from './gegner/route'
import { PATCH as allowPATCH } from '../profile/duelle/route'
import { getXpForLevel } from '@/lib/xp-utils'
import { getBerlinDateStr } from '@/lib/quiz-round-rules'
import { getLockedQuestionIds } from '@/lib/answer-key'
import { DUEL_NO_REWARD_RULES, DUEL_REWARD_RULES } from '@/lib/duell'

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
let settleRules: unknown[]
let stakePayCalls: Record<string, unknown>[]
/** Gesperrte Konten (Supabase-Auth `banned_until`) */
let banned: Set<string>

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
  settleRules.push(args.p_rules)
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
  else if (end === 'declined' && (!d.opponent_id || !d.stake || d.opponent_paid)) {
    return { data: null, error: { message: 'CANNOT_DECLINE' } }
  }
  Object.assign(d, { status: 'finished', end_kind: end, winner_id: winner, finished_at: new Date().toISOString() })
  // Einsätze wie duel_stake_resolve: Sieger nimmt alles, sonst jeder seins zurück
  const stake = (d.stake as number) ?? 0
  if (stake > 0 && !d.stake_settled) {
    const paid = [d.challenger_paid && d.challenger_id, d.opponent_paid && d.opponent_id].filter(Boolean) as string[]
    if (winner) coins(winner, stake * paid.length)
    else for (const u of paid) coins(u, stake)
    d.stake_settled = true
  }
  for (const p of plays.filter((x) => x.finished_at)) {
    const outcome = end !== 'played' ? end : winner === null ? 'draw' : winner === p.user_id ? 'win' : 'loss'
    // Lernsitzung entsteht bei der Abrechnung (Zeitpunkt „jetzt“), wie in duel_settle
    const session = { id: `5e550000-0000-4000-8000-${String((db.tables.quiz_sessions ??= []).length).padStart(12, '0')}`, completed_at: new Date().toISOString() }
    db.tables.quiz_sessions.push(session)
    Object.assign(p, { outcome, reward_status: 'granted', xp_awarded: 42, coins_awarded: 7, session_id: session.id })
  }
  return { data: 'settled', error: null }
}

function coins(userId: string, delta: number) {
  const p = db.tables.profiles.find((x) => x.id === userId)
  if (p) p.coin_balance = ((p.coin_balance as number) ?? 0) + delta
}
function balance(userId: string): number {
  return (db.tables.profiles.find((x) => x.id === userId)?.coin_balance as number) ?? 0
}

/** Lerntag speichern wie apply_learning_day (PROJ-158), ohne Vergleich */
function fakeLearningDay(args: Record<string, unknown>) {
  const p = db.tables.profiles.find((x) => x.id === args.p_user_id)
  if (!p) return { data: false, error: null }
  Object.assign(p, {
    current_streak: args.p_streak,
    longest_streak: Math.max((p.longest_streak as number) ?? 0, args.p_longest as number),
    last_session_date: args.p_day,
    streak_freezes: args.p_freezes,
    freeze_credit_week: args.p_week,
  })
  return { data: true, error: null }
}

/** Einzahlen wie duel_stake_pay, vereinfacht (Münzstand, Haltegrenze, Annehmen ohne Gegner) */
function fakeStakePay(args: Record<string, unknown>) {
  stakePayCalls.push(args)
  const d = db.tables.duels.find((x) => x.id === args.p_duel_id)
  const user = args.p_user_id as string
  if (!d) return { data: 'missing', error: null }
  const stake = (d.stake as number) ?? 0
  if (!stake) return { data: 'not_allowed', error: null }
  let role: 'challenger' | 'opponent'
  if (d.challenger_id === user) {
    if (d.challenger_paid) return { data: 'already', error: null }
    role = 'challenger'
  } else if (d.opponent_id === user) {
    if (d.opponent_paid) return { data: 'already', error: null }
    if (d.status !== 'open') return { data: 'expired', error: null }
    role = 'opponent'
  } else if (!d.opponent_id) {
    if (args.p_only_open && d.match_kind !== 'open') return { data: 'missing', error: null }
    if (d.status !== 'open') return { data: 'expired', error: null }
    role = 'opponent'
  } else return { data: 'taken', error: null }
  const held = db.tables.duels
    .filter((x) => !x.stake_settled && ((x.challenger_id === user && x.challenger_paid) || (x.opponent_id === user && x.opponent_paid)))
    .reduce((s, x) => s + ((x.stake as number) ?? 0), 0)
  if (held + stake > (args.p_hold_max as number)) return { data: 'hold_limit', error: null }
  if (balance(user) < stake) return { data: 'too_poor', error: null }
  coins(user, -stake)
  if (role === 'challenger') d.challenger_paid = true
  else {
    if (!d.opponent_id) {
      Object.assign(d, { opponent_id: user, accepted_at: new Date().toISOString() })
      db.tables.duel_plays.push({
        duel_id: d.id, user_id: user, role: 'opponent', answers: [], current_index: 0, served_at: null, started_at: null,
        finished_at: null, points: null, version: 0, outcome: null, reward_status: 'pending', reward_day: null,
        xp_awarded: 0, coins_awarded: 0, result_seen_at: null,
      })
    }
    d.opponent_paid = true
  }
  return { data: 'paid', error: null }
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

/** In den letzten Tagen gespielt (für den Zufallsgegner) */
function active(userId: string, xp?: number) {
  const p = db.tables.profiles.find((x) => x.id === userId)!
  p.last_session_date = getBerlinDateStr(0)
  if (xp !== undefined) p.total_xp = xp
}
function setXp(userId: string, xp: number) {
  db.tables.profiles.find((x) => x.id === userId)!.total_xp = xp
}
function setAllowed(userId: string, allowed: boolean) {
  db.tables.profiles.find((x) => x.id === userId)!.duel_challenges_allowed = allowed
}

const json = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) })
const idParams = (id: string) => ({ params: Promise.resolve({ id }) })
const codeParams = (code: string) => ({ params: Promise.resolve({ code }) })

/**
 * Früheres, beendetes Duell (Unentschieden vor 2 Tagen): Grundlage dafür, dass
 * die beiden sich direkt herausfordern dürfen (Revanche, „Zuletzt gespielt“).
 */
function pastDuel(challenger: string, opponent: string, daysAgo = 2) {
  const at = new Date(Date.now() - daysAgo * 86_400_000).toISOString()
  const id = `d0000000-0000-4000-8000-${String(db.tables.duels.length).padStart(12, '0')}`
  db.tables.duels.push({
    id, department_id: SPED, subject_id: STG, challenger_id: challenger, opponent_id: opponent,
    invite_code: `past${id.slice(-12)}xxxxxxxx`, questions: QUESTIONS, status: 'finished', end_kind: 'played',
    winner_id: null, created_at: at, open_at: at, deadline_at: at, accepted_at: at, finished_at: at,
  })
  for (const [user, role] of [[challenger, 'challenger'], [opponent, 'opponent']] as const) {
    db.tables.duel_plays.push({
      duel_id: id, user_id: user, role, answers: [], current_index: 5, served_at: null, started_at: at,
      finished_at: at, points: 100, version: 1, outcome: 'draw', reward_status: 'granted', reward_day: at.slice(0, 10),
      xp_awarded: 0, coins_awarded: 0, result_seen_at: at, session_id: null,
    })
  }
  return id
}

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
  settleRules = []
  stakePayCalls = []
  banned = new Set()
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
        // PROJ-160: höchstens eine offene Herausforderung je Azubi
        (r) =>
          r.match_kind === 'open' && ['preparing', 'open'].includes(r.status as string) && !r.opponent_id
            ? `open:${r.challenger_id}`
            : null,
      ],
      duel_plays: [(r) => `${r.duel_id}/${r.user_id}`, (r) => `${r.duel_id}:${r.role}`],
    },
    rpc: (name, args) =>
      name === 'duel_settle'
        ? fakeSettle(args)
        : name === 'duel_stake_pay'
          ? fakeStakePay(args)
          : name === 'apply_learning_day'
            ? fakeLearningDay(args)
            : { data: null, error: { message: 'unknown rpc' } },
  }
  vi.mocked(createServiceClient).mockImplementation(
    () =>
      ({
        ...createFakeClient(db),
        auth: {
          admin: {
            getUserById: async (id: string) => ({
              data: { user: { id, banned_until: banned.has(id) ? new Date(Date.now() + 86_400_000).toISOString() : null } },
              error: null,
            }),
          },
        },
      }) as never,
  )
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
    pastDuel(B, A)
    const res = await create(A, { subject_id: STG, opponent_id: B })
    expect(res.status).toBe(201)
    const { duel_id } = await res.json()
    expect(db.tables.duels).toHaveLength(2)
    expect(db.tables.duels.find((d) => d.id === duel_id)).toMatchObject({ status: 'preparing', challenger_id: A, opponent_id: B })
    expect(db.tables.duel_plays.filter((p) => p.duel_id === duel_id).map((p) => p.role).sort()).toEqual(['challenger', 'opponent'])

    expect((await create(A, { subject_id: LOP, opponent_id: B })).status).toBe(409)
    // Gegenrichtung ist erlaubt
    expect((await create(B, { subject_id: STG, opponent_id: A })).status).toBe(201)
  })
})

describe('Ein ganzes Duell', () => {
  it('Herausforderer spielt, Gegner sieht vorher nichts, danach sehen beide das Ergebnis', async () => {
    pastDuel(B, A)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()

    // B kann noch nicht spielen, solange A nicht fertig ist
    signIn(B)
    expect((await servePOST(new Request('http://x', { method: 'POST' }), idParams(duel_id))).status).toBe(410)

    const finishA = await playAll(A, duel_id, [true, true, true, true, false])
    expect(finishA.status).toBe(200)
    const duel = db.tables.duels.find((d) => d.id === duel_id)!
    expect(duel.status).toBe('open')
    expect(Date.parse(duel.deadline_at as string) - Date.parse(duel.open_at as string)).toBe(DUEL_DEADLINE_MS)
    await vi.waitFor(() => expect(pushDuelEvent).toHaveBeenCalledWith(expect.anything(), B, expect.stringContaining('STG'), `/duell/${duel_id}`))

    // A spielt nicht noch einmal
    signIn(A)
    const again = await (await servePOST(new Request('http://x', { method: 'POST' }), idParams(duel_id))).json()
    expect(again.done).toBe(true)

    // B sieht vor dem Spielen weder Punkte noch Lösungen von A; Name ist das Pseudonym
    const before = await viewAs(B, duel_id)
    expect(before.body.other).toEqual({ id: A, name: 'Nutzer-1', points: null, accepts_challenges: true })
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
    pastDuel(A, B)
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
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    db.tables.duels.find((d) => d.id === duel_id)!.deadline_at = new Date(Date.now() - 1000).toISOString()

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
    pastDuel(A, B) // früheres Unentschieden gegen B
    pastDuel(C, A, 3) // früheres Unentschieden gegen C
    const first = (await (await create(A, { subject_id: STG, opponent_id: B })).json()).duel_id
    await playAll(A, first, [true, true, true, true, true])
    await playAll(B, first, [false, false, false, false, false])
    const second = (await (await create(C, { subject_id: STG, opponent_id: A })).json()).duel_id
    await playAll(C, second, [true, false, false, false, false])
    const third = (await (await create(A, { subject_id: LOP })).json()).duel_id
    await playAll(A, third, [true, true, false, false, false])

    signIn(A)
    const o = await (await overviewGET()).json()
    expect(o.record).toEqual({ wins: 1, losses: 0, draws: 2 })
    expect(o.waiting_for_me.map((c: { id: string }) => c.id)).toEqual([second])
    expect(o.waiting_for_other.map((c: { id: string }) => c.id)).toEqual([third])
    expect(o.waiting_for_other[0].invite_code).toBeTruthy()
    expect(o.new_results.map((c: { id: string }) => c.id)).toEqual([first])
    expect(o.recent).toEqual([
      expect.objectContaining({ user_id: B, name: 'Nutzer-2', wins: 1, losses: 0, draws: 1, open_duel_id: null }),
      expect.objectContaining({ user_id: C, wins: 0, losses: 0, draws: 1, open_duel_id: null }),
    ])
  })
})

// ── Befunde aus der QA (2026-12-14) ─────────────────────────────────────────

describe('PROJ-160: jeden im eigenen Bereich direkt herausfordern', () => {
  it('ohne früheres Duell erlaubt (löst BUG-1 ab), Weg „direkt“ mit Namen', async () => {
    const res = await create(A, { subject_id: STG, opponent_id: B })
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body).toMatchObject({ match_kind: 'direct', fell_back_to_open: false, opponent_name: 'Nutzer-2' })
    expect(db.tables.duels[0]).toMatchObject({ match_kind: 'direct', opponent_id: B })
  })

  it('wer Duelle ausgeschaltet hat, kann nicht direkt herausgefordert werden (auch nicht als Revanche)', async () => {
    pastDuel(B, A)
    setAllowed(B, false)
    const res = await create(A, { subject_id: STG, opponent_id: B })
    expect(res.status).toBe(403)
    expect((await res.json()).error).toContain('keine Duelle')
    expect(db.tables.duels).toHaveLength(1)
  })

  it('Gegner und Weg zugleich → 400', async () => {
    expect((await create(A, { subject_id: STG, opponent_id: B, mode: 'random' })).status).toBe(400)
  })

  it('ohne Angabe bleibt es beim Einladungslink', async () => {
    const res = await create(A, { subject_id: STG })
    expect((await res.json()).match_kind).toBe('link')
  })
})

describe('PROJ-160: Zufallsgegner', () => {
  it('wählt eine aktive Person aus dem eigenen Bereich, nahe am eigenen Level', async () => {
    active(B, getXpForLevel(2))
    active(C, getXpForLevel(30))
    active(T)
    setXp(A, getXpForLevel(1))
    const res = await create(A, { subject_id: STG, mode: 'random' })
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({ match_kind: 'random', fell_back_to_open: false, opponent_name: 'Nutzer-2' })
    expect(db.tables.duels[0]).toMatchObject({ opponent_id: B, match_kind: 'random' })
    expect(db.tables.duel_plays.map((p) => p.user_id).sort()).toEqual([A, B].sort())
  })

  it('ist niemand nah dran, nimmt er den Nächstbesten', async () => {
    active(C, getXpForLevel(30))
    const res = await create(A, { subject_id: STG, mode: 'random' })
    expect(db.tables.duels[0].opponent_id).toBe(C)
    expect((await res.json()).fell_back_to_open).toBe(false)
  })

  it('nicht gewählt: inaktiv (> 14 Tage), Duelle aus, Lehrkraft, gesperrt, laufendes Duell von mir, heute schon 2 Duelle', async () => {
    const extra = ['a0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000008']
    db.tables.profiles.push(...extra.map((id) => profile(id, SPED)))
    db.tables.profiles.find((p) => p.id === B)!.last_session_date = getBerlinDateStr(-20)
    active(C)
    setAllowed(C, false)
    active(TEACHER)
    active(extra[0])
    banned.add(extra[0])
    active(extra[1])
    expect((await create(A, { subject_id: STG, opponent_id: extra[1] })).status).toBe(201)
    active(extra[2])
    // zwei Duelle heute mit extra[2] (beide in Gegenrichtung, beendet)
    pastDuel(extra[2], A, 0)
    pastDuel(extra[2], A, 0)

    const res = await create(A, { subject_id: STG, mode: 'random' })
    const body = await res.json()
    expect(body).toMatchObject({ match_kind: 'open', fell_back_to_open: true, opponent_name: null })
    const created = db.tables.duels.find((d) => d.id === body.duel_id)!
    expect(created).toMatchObject({ opponent_id: null, match_kind: 'open' })
  })

  it('niemand frei → offene Herausforderung; hat man schon eine, gibt es 409', async () => {
    const first = await (await create(A, { subject_id: STG, mode: 'random' })).json()
    expect(first.fell_back_to_open).toBe(true)
    const second = await create(A, { subject_id: LOP, mode: 'random' })
    expect(second.status).toBe(409)
    expect((await second.json()).error).toContain('offene Herausforderung')
  })

  it('höchstens 3 laufende Zufalls-Duelle', async () => {
    const people = ['a0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000019']
    db.tables.profiles.push(...people.map((id) => ({ ...profile(id, SPED), last_session_date: getBerlinDateStr(0) })))
    for (let i = 0; i < 3; i++) expect((await create(A, { subject_id: STG, mode: 'random' })).status).toBe(201)
    const res = await create(A, { subject_id: STG, mode: 'random' })
    expect(res.status).toBe(429)
    expect(new Set(db.tables.duels.map((d) => d.opponent_id)).size).toBe(3)
  })
})

describe('PROJ-160: offene Herausforderung', () => {
  async function openChallenge(by = A) {
    const { duel_id } = await (await create(by, { subject_id: STG, mode: 'open' })).json()
    await playAll(by, duel_id, [true, true, true, true, true])
    return duel_id as string
  }

  it('erscheint erst nach der eigenen Runde, ohne Punkte, nicht für mich selbst, nicht für andere Bereiche', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG, mode: 'open' })).json()
    signIn(B)
    expect((await (await challengesGET()).json()).challenges).toEqual([])

    await playAll(A, duel_id, [true, true, true, true, true])
    signIn(B)
    const list = await (await challengesGET()).json()
    expect(list.challenges).toEqual([
      expect.objectContaining({ id: duel_id, challenger_name: 'Nutzer-1', level: 1, subject_code: 'STG', subject_name: 'Spedition' }),
    ])
    expect(JSON.stringify(list)).not.toMatch(/points|correct|Klarname/)

    signIn(A)
    expect((await (await challengesGET()).json()).challenges).toEqual([])
    signIn(T)
    expect((await (await challengesGET()).json()).challenges).toEqual([])
  })

  it('je Azubi höchstens eine offene Herausforderung', async () => {
    expect((await create(A, { subject_id: STG, mode: 'open' })).status).toBe(201)
    const res = await create(A, { subject_id: LOP, mode: 'open' })
    expect(res.status).toBe(409)
  })

  it('erste Annahme gilt, die zweite sieht „Schon vergeben“, danach verschwindet der Eintrag', async () => {
    const id = await openChallenge()
    signIn(B)
    const ok = await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))
    expect(ok.status).toBe(200)
    expect(db.tables.duels.find((d) => d.id === id)!.opponent_id).toBe(B)
    // wiederholbar für B
    expect((await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))).status).toBe(200)

    signIn(C)
    const late = await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))
    expect(late.status).toBe(409)
    expect((await late.json()).error).toContain('Schon vergeben')
    expect((await (await challengesGET()).json()).challenges).toEqual([])
    // nach der Annahme darf A eine neue offene Herausforderung stellen
    expect((await create(A, { subject_id: LOP, mode: 'open' })).status).toBe(201)
  })

  it('eigene, fremder Bereich, Lehrkraft, andere Duell-Art, abgelaufen', async () => {
    const id = await openChallenge()
    signIn(A)
    expect((await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))).status).toBe(409)
    signIn(T)
    expect((await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))).status).toBe(404)
    signIn(TEACHER)
    expect((await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))).status).toBe(403)

    const link = await (await create(C, { subject_id: STG })).json()
    await playAll(C, link.duel_id, [true, true, true, true, true])
    signIn(B)
    expect((await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(link.duel_id))).status).toBe(404)

    Object.assign(db.tables.duels.find((d) => d.id === id)!, { deadline_at: new Date(Date.now() - 1000).toISOString() })
    expect((await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))).status).toBe(410)
  })

  it('läuft schon ein Duell vom Herausforderer gegen mich, gibt es 409 statt eines zweiten', async () => {
    const id = await openChallenge()
    expect((await create(A, { subject_id: LOP, opponent_id: B })).status).toBe(201)
    signIn(B)
    const res = await challengeAcceptPOST(new Request('http://x', { method: 'POST' }), idParams(id))
    expect(res.status).toBe(409)
    expect(db.tables.duels.find((d) => d.id === id)!.opponent_id).toBeNull()
  })

  it('niemand nimmt an → nach 24 h „unclaimed“ wie ein Link', async () => {
    const id = await openChallenge()
    Object.assign(db.tables.duels.find((d) => d.id === id)!, { deadline_at: new Date(Date.now() - 1000).toISOString() })
    signIn(A)
    await overviewGET()
    expect(settleCalls).toEqual([{ p_duel_id: id, p_end_kind: 'unclaimed' }])
  })

  it('die Übersicht zählt offene Herausforderungen anderer', async () => {
    await openChallenge(A)
    await openChallenge(C)
    signIn(B)
    expect((await (await overviewGET()).json()).open_challenges_count).toBe(2)
    signIn(A)
    expect((await (await overviewGET()).json()).open_challenges_count).toBe(1)
  })
})

describe('PROJ-160: Fehler aus der QA', () => {
  async function openChallenge(by: string) {
    const { duel_id } = await (await create(by, { subject_id: STG, mode: 'open' })).json()
    await playAll(by, duel_id, [true, true, true, true, true])
    return duel_id as string
  }
  async function listAndCount(user: string) {
    signIn(user)
    const list = (await (await challengesGET()).json()).challenges as { id: string }[]
    const count = (await (await overviewGET()).json()).open_challenges_count as number
    return { ids: list.map((c) => c.id), count }
  }

  it('BUG-1: Zufall ohne freie Person bei schon offener Herausforderung erklärt sich', async () => {
    await openChallenge(A)
    const res = await create(A, { subject_id: LOP, mode: 'random' })
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('Gerade ist niemand frei. Deine offene Herausforderung steht schon für alle.')
  })

  it('BUG-2: das Ergebnis sagt, ob der Gegner noch Duelle annimmt', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    expect((await viewAs(A, duel_id)).body.other.accepts_challenges).toBe(true)
    setAllowed(B, false)
    expect((await viewAs(A, duel_id)).body.other.accepts_challenges).toBe(false)
  })

  it('BUG-4: Liste und Zahl auf „Heute“ lassen dieselben Einträge weg', async () => {
    await openChallenge(A)
    db.tables.profiles.find((p) => p.id === A)!.role = 'teacher'
    expect(await listAndCount(B)).toEqual({ ids: [], count: 0 })
  })

  it('BUG-5: gesperrte Herausforderer und schon laufende Paare fehlen', async () => {
    const vonA = await openChallenge(A)
    await openChallenge(C)
    banned.add(C)
    expect(await listAndCount(B)).toEqual({ ids: [vonA], count: 1 })
    expect((await create(A, { subject_id: LOP, opponent_id: B })).status).toBe(201)
    expect(await listAndCount(B)).toEqual({ ids: [], count: 0 })
  })

  it('BUG-6: gleichzeitige Anfragen überschreiten die Grenze der Zufalls-Duelle nicht', async () => {
    active(B)
    for (let i = 0; i < 2; i++) expect((await create(A, { subject_id: STG, mode: 'random' })).status).toBe(201)
    // Weitere freie Gegner, damit nicht die Sperre je Paar greift
    for (let i = 6; i <= 9; i++) {
      const id = `a0000000-0000-4000-8000-00000000000${i}`
      db.tables.profiles.push(profile(id, SPED))
      active(id)
    }
    signIn(A)
    await Promise.all(
      Array.from({ length: 4 }, () => createPOST(json({ subject_id: STG, mode: 'random' }))),
    )
    expect(db.tables.duels.filter((d) => d.match_kind === 'random').length).toBeLessThanOrEqual(3)
  })
})

describe('PROJ-160: Gegner suchen', () => {
  const search = async (user: string, q = '', offset = 0) => {
    signIn(user)
    const res = await searchGET(new Request(`http://x/api/duell/gegner?q=${encodeURIComponent(q)}&offset=${offset}`))
    return { status: res.status, body: await res.json() }
  }

  it('zeigt Azubis des Bereichs ohne mich, Lehrkräfte, andere Bereiche, „Duelle aus“ und Gesperrte', async () => {
    const extra = 'a0000000-0000-4000-8000-000000000006'
    db.tables.profiles.push(profile(extra, SPED))
    setAllowed(C, false)
    banned.add(extra)
    const { body } = await search(A)
    expect(body.people.map((p: { user_id: string }) => p.user_id)).toEqual([B])
    expect(body.has_more).toBe(false)
  })

  it('zuletzt Aktive zuerst, mit Level und „Wartet“', async () => {
    active(C, getXpForLevel(4))
    expect((await create(A, { subject_id: STG, opponent_id: C })).status).toBe(201)
    const { body } = await search(A)
    expect(body.people).toEqual([
      expect.objectContaining({ user_id: C, name: 'Nutzer-3', level: 4, recently_active: true, open_duel_id: db.tables.duels[0].id }),
      expect.objectContaining({ user_id: B, recently_active: false, open_duel_id: null }),
    ])
  })

  it('mit `id` nur diese eine Person – und niemanden, der keine Duelle annimmt', async () => {
    const byId = async () => {
      signIn(A)
      const res = await searchGET(new Request(`http://x/api/duell/gegner?id=${B}`))
      return (await res.json()).people.map((p: { user_id: string }) => p.user_id)
    }
    expect(await byId()).toEqual([B])
    setAllowed(B, false)
    expect(await byId()).toEqual([])
  })

  it('sucht nur im angezeigten Namen: verborgener Klarname ist nicht suchbar', async () => {
    expect((await search(A, 'nutzer-2')).body.people.map((p: { user_id: string }) => p.user_id)).toEqual([B])
    expect((await search(A, 'Klarname')).body.people).toEqual([])
    db.tables.profiles.find((p) => p.id === B)!.show_real_name = true
    expect((await search(A, 'klarname 2')).body.people.map((p: { user_id: string }) => p.user_id)).toEqual([B])
    // Opt-out zeigt immer das Pseudonym – dann ist auch der Klarname nicht suchbar
    db.tables.profiles.find((p) => p.id === B)!.leaderboard_opt_out = true
    expect((await search(A, 'klarname')).body.people).toEqual([])
  })

  it('seitenweise je 30, zu lange Suche → 400, ohne Anmeldung 401', async () => {
    db.tables.profiles.push(
      ...Array.from({ length: 35 }, (_, i) => profile(`b0000000-0000-4000-8000-${String(i).padStart(12, '0')}`, SPED)),
    )
    const first = await search(A)
    expect(first.body.people).toHaveLength(30)
    expect(first.body.has_more).toBe(true)
    const second = await search(A, '', 30)
    expect(second.body.people).toHaveLength(7)
    expect(second.body.has_more).toBe(false)
    expect((await search(A, 'x'.repeat(51))).status).toBe(400)
    signIn(null)
    expect((await searchGET(new Request('http://x/api/duell/gegner'))).status).toBe(401)
  })
})

describe('PROJ-160: Schalter „Andere dürfen mich herausfordern“', () => {
  const patch = (body: unknown) => allowPATCH(new Request('http://x', { method: 'PATCH', body: JSON.stringify(body) }))

  it('schreibt nur das eigene Profil, prüft die Eingabe, verlangt Anmeldung', async () => {
    signIn(A)
    expect((await patch({ allowed: 'nein' })).status).toBe(400)
    const res = await patch({ allowed: false })
    expect(res.status).toBe(200)
    expect(db.tables.profiles.find((p) => p.id === A)!.duel_challenges_allowed).toBe(false)
    expect(db.tables.profiles.find((p) => p.id === B)!.duel_challenges_allowed).toBeUndefined()
    signIn(null)
    expect((await patch({ allowed: true })).status).toBe(401)
  })

  it('„Zuletzt gespielt“ zeigt, wer gerade keine Duelle annimmt; offene Duelle bleiben bestehen', async () => {
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    await playAll(B, duel_id, [true, false, false, false, false])
    const running = await (await create(B, { subject_id: LOP, opponent_id: A })).json()
    signIn(A)
    await patch({ allowed: false })
    signIn(B)
    expect((await (await overviewGET()).json()).recent[0]).toMatchObject({ user_id: A, accepts_challenges: false })
    expect(db.tables.duels.find((d) => d.id === running.duel_id)!.status).toBe('preparing')
  })
})

describe('BUG-2: gesperrte Konten', () => {
  it('gesperrter Gegner: Duell endet sofort kampflos und ohne Belohnung', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    banned.add(B)

    const seen = await viewAs(A, duel_id)
    expect(settleCalls).toEqual([{ p_duel_id: duel_id, p_end_kind: 'walkover' }])
    expect(settleRules).toEqual([DUEL_NO_REWARD_RULES])
    expect(seen.body.status).toBe('finished')
    expect(seen.body.outcome).toBe('walkover')
  })

  it('ungesperrter Gegner: Duell läuft weiter bis zur Frist', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    expect((await viewAs(A, duel_id)).body.status).toBe('open')
    expect(settleCalls).toEqual([])
  })

  it('Gegner, der schon fertig gespielt hat, wird normal abgerechnet, auch wenn er danach gesperrt wird', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    await playAll(B, duel_id, [true, true, false, false, false])
    banned.add(B)
    expect(settleCalls).toEqual([{ p_duel_id: duel_id, p_end_kind: 'played' }])
    expect(settleRules).toEqual([DUEL_REWARD_RULES])
  })

  it('gesperrte Konten fehlen in „Zuletzt gespielt“ und können nicht direkt herausgefordert werden', async () => {
    pastDuel(A, B)
    pastDuel(A, C)
    banned.add(B)
    signIn(A)
    const o = await (await overviewGET()).json()
    expect(o.recent.map((r: { user_id: string }) => r.user_id)).toEqual([C])
    expect((await create(A, { subject_id: STG, opponent_id: B })).status).toBe(404)
  })

  it('die Übersicht rechnet ein Duell mit gesperrtem Gegner ebenfalls ab', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    banned.add(B)
    signIn(A)
    await overviewGET()
    expect(settleCalls).toEqual([{ p_duel_id: duel_id, p_end_kind: 'walkover' }])
    expect(settleRules).toEqual([DUEL_NO_REWARD_RULES])
  })
})

describe('BUG-3: Deadlock bei gleichzeitiger Abrechnung wird wiederholt', () => {
  it('erster Versuch scheitert mit 40P01, der zweite rechnet ab', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    const real = db.rpc
    let failures = 1
    db.rpc = (name, args) => {
      if (name === 'duel_settle' && failures > 0) {
        failures--
        return { data: null, error: { code: '40P01', message: 'deadlock detected' } }
      }
      return real(name, args)
    }
    const finishB = await playAll(B, duel_id, [false, false, false, false, false])
    const view = (await finishB.json()).view as DuelView
    expect(view.status).toBe('finished')
    expect(view.outcome).toBe('loss')
    expect(settleCalls).toEqual([{ p_duel_id: duel_id, p_end_kind: 'played' }])
  })

  it('andere Fehler werden nicht wiederholt', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    let calls = 0
    const real = db.rpc
    db.rpc = (name, args) =>
      name === 'duel_settle' ? (calls++, { data: null, error: { code: '55000', message: 'DUEL_NOT_OPEN' } }) : real(name, args)
    const finishB = await playAll(B, duel_id, [false, false, false, false, false])
    expect(finishB.status).toBe(200)
    expect(calls).toBe(1)
  })
})

describe('BUG-5: Fächerauswahl zählt nur Fragen, die ein Duell auch nehmen kann', () => {
  function questions(subject: string, n: number, prefix: string) {
    return Array.from({ length: n }, (_, i) => ({
      id: `${prefix}${i}`,
      is_active: true,
      'question_subjects.subject_id': subject,
    }))
  }

  it('gesperrte Fragen (laufender Nachweis, nur für Nachweise) zählen nicht mit', async () => {
    db.tables.questions = [...questions(STG, 5, 'stg-'), ...questions(LOP, 6, 'lop-')]
    vi.mocked(getLockedQuestionIds).mockResolvedValue(new Set(['stg-0']))
    signIn(A)
    const body = await (await subjectsGET()).json()
    expect(body.subjects).toEqual([
      expect.objectContaining({ code: 'LOP', available: true }),
      expect.objectContaining({ code: 'STG', available: false }),
    ])
    // Sperrliste nur einmal laden, nicht je Fach
    expect(getLockedQuestionIds).toHaveBeenCalledTimes(1)
  })
})

describe('BUG-6: Ranglisten-Opt-out erscheint im Duell als Pseudonym', () => {
  it('Klarname erlaubt, aber aus der Rangliste ausgetragen → Pseudonym', async () => {
    Object.assign(db.tables.profiles.find((p) => p.id === A)!, { show_real_name: true, leaderboard_opt_out: true })
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    const forB = await viewAs(B, duel_id)
    expect(forB.body.other.name).toBe('Nutzer-1')
    expect(JSON.stringify(forB.body)).not.toContain('Klarname')
  })

  it('ohne Opt-out mit erlaubtem Klarnamen bleibt es beim Klarnamen', async () => {
    Object.assign(db.tables.profiles.find((p) => p.id === A)!, { show_real_name: true })
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    expect((await viewAs(B, duel_id)).body.other.name).toBe('Klarname 1')
  })
})

describe('BUG-7: Lernsitzung zählt zum Zeitpunkt des Spielens', () => {
  it('nach der Abrechnung trägt jede Lernsitzung das Ende der eigenen Runde', async () => {
    pastDuel(A, B)
    const { duel_id } = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, duel_id, [true, true, true, true, true])
    // A hat vor zwei Tagen gespielt
    const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString()
    Object.assign(db.tables.duel_plays.find((p) => p.duel_id === duel_id && p.user_id === A)!, { finished_at: twoDaysAgo })
    await playAll(B, duel_id, [true, false, false, false, false])

    const plays = db.tables.duel_plays.filter((p) => p.duel_id === duel_id)
    for (const p of plays) {
      const session = db.tables.quiz_sessions.find((s) => s.id === p.session_id)!
      expect(session.completed_at).toBe(p.finished_at)
    }
    expect(db.tables.quiz_sessions.find((s) => s.id === plays.find((p) => p.user_id === A)!.session_id)!.completed_at).toBe(twoDaysAgo)
  })
})

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────
import { POST as acceptPOST } from './[id]/annehmen/route'
import { POST as declinePOST } from './[id]/ablehnen/route'

describe('PROJ-161: Duell mit Einsatz', () => {
  const post = () => new Request('http://x', { method: 'POST' })
  const setCoins = (userId: string, n: number) => {
    db.tables.profiles.find((x) => x.id === userId)!.coin_balance = n
  }
  /** A fordert B direkt mit Einsatz heraus und spielt seine Runde */
  async function stakeDuel(stake: number, right = [true, true, true, false, false]) {
    pastDuel(A, B)
    const res = await create(A, { subject_id: STG, opponent_id: B, stake })
    expect(res.status).toBe(201)
    const { duel_id } = await res.json()
    expect((await playAll(A, duel_id, right)).status).toBe(200)
    return duel_id as string
  }

  beforeEach(() => {
    setCoins(A, 100)
    setCoins(B, 100)
    setCoins(C, 5)
  })

  it('nur 0, 10, 25 oder 50 Münzen; ohne Angabe 0 wie bisher', async () => {
    expect((await create(A, { subject_id: STG, stake: 30 })).status).toBe(400)
    expect((await create(A, { subject_id: STG, stake: -10 })).status).toBe(400)
    const res = await create(A, { subject_id: STG })
    expect(res.status).toBe(201)
    const { duel_id } = await res.json()
    expect(db.tables.duels.find((d) => d.id === duel_id)!.stake).toBe(0)
    expect(stakePayCalls).toHaveLength(0)
    expect(balance(A)).toBe(100)
  })

  it('beim Anlegen wird der Einsatz sofort abgezogen und festgehalten', async () => {
    const res = await create(A, { subject_id: STG, opponent_id: B, stake: 25 })
    expect(res.status).toBe(201)
    const { duel_id } = await res.json()
    expect(balance(A)).toBe(75)
    expect(db.tables.duels.find((d) => d.id === duel_id)).toMatchObject({ stake: 25, challenger_paid: true })
  })

  it('zu wenige Münzen → 402 mit Grund, kein Duell bleibt zurück', async () => {
    const res = await create(C, { subject_id: STG, stake: 10 })
    expect(res.status).toBe(402)
    expect((await res.json()).error).toBe('Dafür fehlen dir Münzen')
    expect(db.tables.duels).toHaveLength(0)
    expect(balance(C)).toBe(5)
  })

  it('höchstens 100 Münzen in offenen Duellen zusammen', async () => {
    setCoins(A, 500)
    expect((await create(A, { subject_id: STG, stake: 50 })).status).toBe(201)
    expect((await create(A, { subject_id: STG, opponent_id: B, stake: 50 })).status).toBe(201)
    const res = await create(A, { subject_id: STG, opponent_id: C, stake: 10 })
    expect(res.status).toBe(409)
    expect((await res.json()).error).toContain('höchstens 100')
    expect(balance(A)).toBe(400)
  })

  it('lehnt die Datenbank beim Zahlen ab (z. B. Paar-Grenze), wird das Duell zurückgenommen', async () => {
    const real = db.rpc
    db.rpc = (name, args) => (name === 'duel_stake_pay' ? { data: 'pair_limit', error: null } : real(name, args))
    const res = await create(A, { subject_id: STG, opponent_id: B, stake: 10 })
    expect(res.status).toBe(429)
    expect((await res.json()).error).toContain('heute schon 2 Duelle mit Einsatz')
    expect(db.tables.duels).toHaveLength(0)
  })

  it('Gegner sieht den Einsatz, muss erst annehmen; vorher keine Frage', async () => {
    const duelId = await stakeDuel(25)
    const { body } = await viewAs(B, duelId)
    expect(body.stake).toMatchObject({ amount: 25, pot: 50, i_paid: false, needs_accept: true, can_decline: true, accept_blocked_reason: null })
    expect(body.can_play).toBe(false)
    signIn(B)
    expect((await servePOST(post(), idParams(duelId))).status).toBe(409)
    // Übersicht: wartet auf mich, mit Einsatz und „erst annehmen“
    const overview = await (await overviewGET()).json()
    expect(overview.waiting_for_me[0]).toMatchObject({ id: duelId, stake: 25, needs_accept: true })
  })

  it('zu wenige Münzen: Annehmen gesperrt mit Grund, nur Ablehnen', async () => {
    const duelId = await stakeDuel(25)
    setCoins(B, 10)
    const { body } = await viewAs(B, duelId)
    expect(body.stake).toMatchObject({ needs_accept: true, can_decline: true, accept_blocked_reason: 'Dafür fehlen dir Münzen' })
    signIn(B)
    const res = await acceptPOST(post(), idParams(duelId))
    expect(res.status).toBe(402)
    expect(balance(B)).toBe(10)
  })

  it('Annehmen und spielen: Sieger nimmt beide Einsätze; Annehmen ist wiederholbar', async () => {
    const duelId = await stakeDuel(25, [false, false, false, false, false])
    signIn(B)
    const accepted = await acceptPOST(post(), idParams(duelId))
    expect(accepted.status).toBe(200)
    expect(((await accepted.json()) as DuelView).can_play).toBe(true)
    expect(balance(B)).toBe(75)
    expect((await acceptPOST(post(), idParams(duelId))).status).toBe(200)
    expect(balance(B)).toBe(75)

    expect((await playAll(B, duelId, [true, true, true, true, true])).status).toBe(200)
    expect(balance(B)).toBe(125)
    expect(balance(A)).toBe(75)
    expect((await viewAs(B, duelId)).body.stake).toMatchObject({ result: { kind: 'won', coins: 50 } })
    expect((await viewAs(A, duelId)).body.stake).toMatchObject({ result: { kind: 'lost', coins: 25 } })
  })

  it('Unentschieden: jeder bekommt seinen Einsatz zurück', async () => {
    const right = [true, false, true, false, true]
    const duelId = await stakeDuel(10, right)
    signIn(B)
    await acceptPOST(post(), idParams(duelId))
    // Gleiche Antworten im gleichen Tempo (Uhr steht) → gleiche Punkte
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      expect((await playAll(B, duelId, right)).status).toBe(200)
    } finally {
      vi.useRealTimers()
    }
    expect(db.tables.duels.find((x) => x.id === duelId)!.winner_id).toBeNull()
    expect(balance(A)).toBe(100)
    expect(balance(B)).toBe(100)
    expect((await viewAs(A, duelId)).body.stake).toMatchObject({ result: { kind: 'refunded', coins: 10 } })
  })

  it('Ablehnen: kein Sieger, Herausforderer bekommt seinen Einsatz zurück und wird benachrichtigt', async () => {
    const duelId = await stakeDuel(25)
    expect(balance(A)).toBe(75)
    signIn(B)
    const res = await declinePOST(post(), idParams(duelId))
    expect(res.status).toBe(200)
    expect(settleCalls.at(-1)).toEqual({ p_duel_id: duelId, p_end_kind: 'declined' })
    expect(balance(A)).toBe(100)
    expect(balance(B)).toBe(100)
    const a = await viewAs(A, duelId)
    expect(a.body).toMatchObject({ status: 'finished', end_kind: 'declined', outcome: 'declined' })
    expect(a.body.stake).toMatchObject({ result: { kind: 'refunded', coins: 25 } })
    await vi.waitFor(() => expect(pushDuelEvent).toHaveBeenCalledWith(expect.anything(), A, expect.stringContaining('hat abgelehnt – dein Einsatz ist zurück'), `/duell/${duelId}`))
    // zählt nicht in der Bilanz
    signIn(A)
    expect((await (await overviewGET()).json()).record).toEqual({ wins: 0, losses: 0, draws: 1 })
    // wiederholbar
    signIn(B)
    expect((await declinePOST(post(), idParams(duelId))).status).toBe(200)
  })

  it('Ablehnen geht nicht ohne Einsatz, nicht nach dem Annehmen, nicht für den Herausforderer', async () => {
    pastDuel(A, B)
    const free = await (await create(A, { subject_id: STG, opponent_id: B })).json()
    await playAll(A, free.duel_id, [true, true, true, true, true])
    signIn(B)
    expect((await declinePOST(post(), idParams(free.duel_id))).status).toBe(409)
    expect((await viewAs(B, free.duel_id)).body.stake).toBeNull()

    const duelId = await (async () => {
      const r = await create(A, { subject_id: LOP, opponent_id: C, stake: 10 })
      const { duel_id } = await r.json()
      await playAll(A, duel_id, [true, true, true, true, true])
      return duel_id as string
    })()
    signIn(A)
    expect((await declinePOST(post(), idParams(duelId))).status).toBe(409)
    setCoins(C, 50)
    signIn(C)
    await acceptPOST(post(), idParams(duelId))
    expect((await declinePOST(post(), idParams(duelId))).status).toBe(409)
  })

  it('Frist abgelaufen ohne Annahme: Herausforderer bekommt nur seinen Einsatz zurück, vom Gegner wird nichts abgezogen', async () => {
    const duelId = await stakeDuel(50)
    expect(balance(A)).toBe(50)
    db.tables.duels.find((d) => d.id === duelId)!.deadline_at = new Date(Date.now() - 1000).toISOString()
    const { body } = await viewAs(A, duelId)
    expect(body).toMatchObject({ end_kind: 'walkover' })
    expect(body.stake).toMatchObject({ result: { kind: 'refunded', coins: 50 } })
    expect(balance(A)).toBe(100)
    expect(balance(B)).toBe(100)
  })

  it('Einladungslink mit Einsatz: Ansicht zeigt ihn, Annehmen zahlt zugleich', async () => {
    const res = await create(A, { subject_id: STG, stake: 10 })
    const { duel_id } = await res.json()
    await playAll(A, duel_id, [true, true, true, true, true])
    const code = db.tables.duels.find((d) => d.id === duel_id)!.invite_code as string

    signIn(C)
    const poor = await (await inviteGET(new Request('http://x'), codeParams(code))).json()
    expect(poor).toMatchObject({ state: 'available', stake: 10, accept_blocked_reason: 'Dafür fehlen dir Münzen' })
    expect((await invitePOST(post(), codeParams(code))).status).toBe(402)

    signIn(B)
    expect(await (await inviteGET(new Request('http://x'), codeParams(code))).json()).toMatchObject({ stake: 10, accept_blocked_reason: null })
    const accepted = await invitePOST(post(), codeParams(code))
    expect(accepted.status).toBe(200)
    expect(balance(B)).toBe(90)
    expect(db.tables.duels.find((d) => d.id === duel_id)).toMatchObject({ opponent_id: B, opponent_paid: true })
    expect((await viewAs(B, duel_id)).body.can_play).toBe(true)
  })

  it('offene Herausforderung mit Einsatz: Liste zeigt ihn, Annehmen zahlt zugleich', async () => {
    const res = await create(A, { subject_id: STG, mode: 'open', stake: 25 })
    const { duel_id } = await res.json()
    await playAll(A, duel_id, [true, true, true, true, true])
    signIn(B)
    const list = await (await challengesGET()).json()
    expect(list.challenges[0]).toMatchObject({ id: duel_id, stake: 25, accept_blocked_reason: null })

    // Zu wenige Münzen: die Liste nennt den Grund (die Oberfläche sperrt „Annehmen“)
    const before = balance(B)
    setCoins(B, 10)
    const poor = await (await challengesGET()).json()
    expect(poor.challenges[0].accept_blocked_reason).toBe('Dafür fehlen dir Münzen')
    setCoins(B, before)

    expect((await challengeAcceptPOST(post(), idParams(duel_id))).status).toBe(200)
    expect(balance(B)).toBe(75)
    expect(stakePayCalls.at(-1)).toMatchObject({ p_only_open: true, p_user_id: B })
  })

  it('Zufallsgegner mit Einsatz nur unter Personen, die ihn zahlen können', async () => {
    active(B)
    active(C)
    setCoins(B, 5)
    setCoins(C, 60)
    const res = await create(A, { subject_id: STG, mode: 'random', stake: 50 })
    expect(res.status).toBe(201)
    expect((await res.json()).opponent_name).toBe('Nutzer-3')

    setCoins(C, 5)
    const again = await create(A, { subject_id: LOP, mode: 'random', stake: 10 })
    expect((await again.json()).fell_back_to_open).toBe(true)
  })

  it('Fächerauswahl liefert die Einsatz-Auswahl mit Sperrgrund', async () => {
    setCoins(A, 30)
    signIn(A)
    const body = await (await subjectsGET()).json()
    expect(body.stake).toEqual({
      balance: 30,
      held: 0,
      options: [
        { amount: 0, available: true, reason: null },
        { amount: 10, available: true, reason: null },
        { amount: 25, available: true, reason: null },
        { amount: 50, available: false, reason: 'Dafür fehlen dir Münzen' },
      ],
    })
  })

  /** Heutiges, schon beendetes Einsatz-Duell zwischen zwei Personen (Paar-Grenze, Haltegrenze) */
  function todayStakeDuel(challenger: string, opponent: string | null, stake: number, settled = true) {
    const id = pastDuel(challenger, opponent ?? B, 0)
    Object.assign(db.tables.duels.find((d) => d.id === id)!, {
      opponent_id: opponent,
      stake,
      challenger_paid: true,
      opponent_paid: !!opponent,
      stake_settled: settled,
      created_at: new Date().toISOString(),
    })
    return id
  }

  it('QA BUG-4: offene Liste nennt die Paar-Grenze schon vor dem Annehmen', async () => {
    todayStakeDuel(A, B, 10)
    todayStakeDuel(B, A, 10)
    const res = await create(A, { subject_id: STG, mode: 'open', stake: 10 })
    const { duel_id } = await res.json()
    await playAll(A, duel_id, [true, true, true, true, true])
    signIn(B)
    const list = await (await challengesGET()).json()
    expect(list.challenges[0].accept_blocked_reason).toContain('heute schon 2 Duelle mit Einsatz')
    // C ist nicht betroffen
    setCoins(C, 50)
    signIn(C)
    expect((await (await challengesGET()).json()).challenges[0].accept_blocked_reason).toBeNull()
  })

  it('QA BUG-4: Zufallsgegner mit Einsatz nicht, wenn er schon 100 festhält', async () => {
    active(B)
    active(C)
    setCoins(B, 5)
    setCoins(C, 500)
    todayStakeDuel(C, null, 50, false)
    todayStakeDuel(C, null, 50, false)
    const res = await create(A, { subject_id: STG, mode: 'random', stake: 10 })
    expect(res.status).toBe(201)
    expect((await res.json()).fell_back_to_open).toBe(true)
  })

  it('QA BUG-2: Tourismus liest „Taler“ im Sperrgrund', async () => {
    // signIn setzt den Bereich neu; danach mit Währung überschreiben
    const withCurrency = () =>
      vi.mocked(getDepartmentOfUser).mockImplementation(async (_c, uid: string) => {
        const p = db.tables.profiles.find((x) => x.id === uid)
        if (!p) return null
        return { id: p.department_id, currencyName: p.department_id === TOUR ? 'Reisetaler' : 'Frachtmünzen' } as never
      })
    setCoins(T, 30)
    signIn(T)
    withCurrency()
    const body = await (await subjectsGET()).json()
    expect(body.stake.options[3].reason).toBe('Dafür fehlen dir Taler')
    setCoins(A, 30)
    signIn(A)
    withCurrency()
    expect((await (await subjectsGET()).json()).stake.options[3].reason).toBe('Dafür fehlen dir Münzen')
  })

  it('QA BUG-3: gleichzeitig angenommen, dann Ablehnen → klare Meldung statt 500', async () => {
    const duelId = await stakeDuel(25)
    const real = db.rpc
    db.rpc = (name, args) => {
      if (name === 'duel_settle' && (args as { p_end_kind?: string }).p_end_kind === 'declined') {
        // der andere Tab hat eben gezahlt
        db.tables.duels.find((d) => d.id === duelId)!.opponent_paid = true
        return { data: null, error: { code: 'P0001', message: 'CANNOT_DECLINE' } }
      }
      return real(name, args)
    }
    signIn(B)
    const res = await declinePOST(post(), idParams(duelId))
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('Du hast dieses Duell schon angenommen')
  })

  it('QA BUG-5: Ansicht mit Einsatz zeigt meinen Münzstand nach dem Annehmen', async () => {
    const duelId = await stakeDuel(25)
    expect((await viewAs(B, duelId)).body.stake?.balance).toBe(100)
    signIn(B)
    const accepted = (await (await acceptPOST(post(), idParams(duelId))).json()) as DuelView
    expect(accepted.stake?.balance).toBe(75)
  })

  it('ohne Anmeldung 401, Lehrkräfte 403, Fremde 404', async () => {
    const duelId = await stakeDuel(10)
    signIn(null)
    expect((await acceptPOST(post(), idParams(duelId))).status).toBe(401)
    expect((await declinePOST(post(), idParams(duelId))).status).toBe(401)
    signIn(TEACHER)
    expect((await acceptPOST(post(), idParams(duelId))).status).toBe(403)
    signIn(C)
    expect((await acceptPOST(post(), idParams(duelId))).status).toBe(404)
    expect((await declinePOST(post(), idParams(duelId))).status).toBe(404)
  })
})
