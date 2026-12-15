import { describe, expect, it } from 'vitest'
import {
  DUEL_ANSWER_GRACE_MS,
  DUEL_ANSWER_MS,
  DUEL_DEADLINE_MS,
  DUEL_PREPARING_MAX_AGE_MS,
  answerQuestion,
  buildDuelView,
  buildRecent,
  buildRecord,
  canPlay,
  completePlay,
  dueAction,
  isPushQuietHour,
  opponentCutoffMs,
  pointsFor,
  serveNext,
  speedPoints,
  type DuelAnswer,
  type DuelFrozenQuestion,
  type DuelPlayRow,
  type DuelPlayState,
  type DuelRow,
  rankRandomCandidates,
  matchesSearch,
  sortOpponentOptions,
  DuelCreateRequestSchema,
  DuelOpponentSearchSchema,
  DuelAllowRequestSchema,
} from './duell'
import { isRuleError } from './quiz-round-rules'

const T0 = Date.parse('2026-12-15T10:00:00.000Z')
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const X = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const opt = (q: number, o: number) => `00000000-0000-4000-8000-0000000000${q}${o}`

const QUESTIONS: DuelFrozenQuestion[] = Array.from({ length: 5 }, (_, q) => ({
  question_id: `q${q}`,
  question_text: `Frage ${q}`,
  difficulty: 'mittel',
  explanation: `Erklärung ${q}`,
  options: [0, 1, 2, 3].map((o) => ({ id: opt(q, o), option_text: `Antwort ${o}` })),
  correct_option_id: opt(q, 0),
}))

const fresh = (): DuelPlayState => ({
  answers: [],
  current_index: 0,
  served_at: null,
  started_at: null,
  finished_at: null,
  points: null,
})

function ok<T>(x: T): Exclude<T, { error: string }> {
  if (isRuleError(x)) throw new Error(`Regel-Fehler: ${(x as { message: string }).message}`)
  return x as Exclude<T, { error: string }>
}

/** Spielt eine ganze Runde: `correct[i]` bestimmt die Wahl, Antwort nach `ms` */
function playRound(correct: boolean[], ms = 1000): DuelPlayState {
  let play = fresh()
  let now = T0
  for (let i = 0; i < correct.length; i++) {
    play = ok(serveNext(play, QUESTIONS, now)).play
    now += ms
    play = ok(answerQuestion(play, QUESTIONS, { index: i, option_id: opt(i, correct[i] ? 0 : 1) }, now)).play
    now += 500
  }
  return ok(completePlay(play, QUESTIONS.length, now)).play
}

describe('Punkte', () => {
  it('richtig = 100 plus Tempo bis 50, linear über 20 s', () => {
    expect(speedPoints(0)).toBe(50)
    expect(speedPoints(10_000)).toBe(25)
    expect(speedPoints(20_000)).toBe(0)
    expect(speedPoints(25_000)).toBe(0)
    expect(speedPoints(-5)).toBe(50)
    expect(pointsFor(true, 0)).toBe(150)
    expect(pointsFor(true, 4_000)).toBe(140)
    expect(pointsFor(false, 0)).toBe(0)
  })
})

describe('Fragen ausliefern', () => {
  it('liefert die erste Frage ohne Lösung und startet die Uhr', () => {
    const out = ok(serveNext(fresh(), QUESTIONS, T0))
    expect(out.changed).toBe(true)
    expect(out.play.served_at).toBe(new Date(T0).toISOString())
    expect(out.play.started_at).toBe(new Date(T0).toISOString())
    if (out.response.done) throw new Error('nicht fertig erwartet')
    expect(out.response.index).toBe(0)
    expect(out.response.ms_left).toBe(DUEL_ANSWER_MS)
    expect(JSON.stringify(out.response)).not.toContain('correct_option_id')
    expect(JSON.stringify(out.response)).not.toContain('Erklärung')
  })

  it('Neuladen liefert dieselbe Frage mit Restzeit – die Uhr springt nicht zurück', () => {
    const first = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const again = ok(serveNext(first, QUESTIONS, T0 + 7_000))
    expect(again.changed).toBe(false)
    if (again.response.done) throw new Error('nicht fertig erwartet')
    expect(again.response.index).toBe(0)
    expect(again.response.ms_left).toBe(13_000)
  })

  it('eine abgelaufene Frage zählt als falsch, es geht mit der nächsten weiter', () => {
    const first = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const later = ok(serveNext(first, QUESTIONS, T0 + DUEL_ANSWER_MS + DUEL_ANSWER_GRACE_MS + 1))
    expect(later.play.answers).toHaveLength(1)
    expect(later.play.answers[0]).toMatchObject({ index: 0, timed_out: true, correct: false, points: 0 })
    if (later.response.done) throw new Error('nicht fertig erwartet')
    expect(later.response.index).toBe(1)
  })

  it('nach der letzten Frage: fertig mit Punktestand', () => {
    const played = playRound([true, true, true, true, true])
    const out = serveNext({ ...played, finished_at: null }, QUESTIONS, T0 + 60_000)
    expect(ok(out).response).toEqual({ done: true, points: played.points })
  })

  it('beendete Runde liefert keine Frage mehr', () => {
    const played = playRound([true, false, true, false, true])
    expect(isRuleError(serveNext(played, QUESTIONS, T0 + 60_000))).toBe(true)
  })
})

describe('Antworten', () => {
  it('wertet richtig/falsch mit Server-Zeit und zeigt danach die Lösung', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const right = ok(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0 + 4_000))
    expect(right.response).toMatchObject({ correct: true, points: 140, total_points: 140, correct_option_id: opt(0, 0), last: false })
    expect(right.play.current_index).toBe(1)
    expect(right.play.served_at).toBeNull()

    const wrong = ok(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(0, 2) }, T0 + 1_000))
    expect(wrong.response).toMatchObject({ correct: false, points: 0, explanation: 'Erklärung 0' })
  })

  it('ist wiederholbar: dieselbe Antwort zweimal → dieselbe Wertung, nichts ändert sich', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const once = ok(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0 + 2_000))
    const twice = ok(answerQuestion(once.play, QUESTIONS, { index: 0, option_id: opt(0, 3) }, T0 + 9_000))
    expect(twice.changed).toBe(false)
    expect(twice.response).toEqual(once.response)
  })

  it('lehnt Antworten ab, die nicht dran sind oder noch nicht geholt wurden', () => {
    expect(answerQuestion(fresh(), QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0)).toMatchObject({ error: 'conflict' })
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    expect(answerQuestion(served, QUESTIONS, { index: 2, option_id: opt(2, 0) }, T0 + 1)).toMatchObject({ error: 'conflict' })
  })

  it('lehnt eine Option ab, die nicht zur Frage gehört', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    expect(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(1, 0) }, T0 + 1)).toMatchObject({ error: 'bad_request' })
  })

  it('genau bei 20 s zählt noch richtig, ohne Tempo-Bonus', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const out = ok(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0 + DUEL_ANSWER_MS))
    expect(out.response).toMatchObject({ correct: true, points: 100, timed_out: false })
  })

  it('knapp nach 20 s (im Netz-Puffer) zählt als falsch: „zu spät“ (BUG-4)', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const out = ok(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0 + DUEL_ANSWER_MS + 1_000))
    expect(out.response).toMatchObject({ correct: false, points: 0, timed_out: true, correct_option_id: opt(0, 0) })
    expect(out.play.current_index).toBe(1)
    expect(out.play.answers[0]).toMatchObject({ option_id: null, timed_out: true })
  })

  it('nach Ablauf von Zeit und Puffer: „zu spät“, Frage zählt als falsch', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    const out = ok(answerQuestion(served, QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0 + DUEL_ANSWER_MS + DUEL_ANSWER_GRACE_MS + 5))
    expect(out.response).toMatchObject({ timed_out: true, correct: false, points: 0, correct_option_id: opt(0, 0) })
    expect(out.play.current_index).toBe(1)
  })
})

describe('Runde beenden', () => {
  it('summiert die Punkte', () => {
    const played = playRound([true, true, false, true, false], 4_000)
    expect(played.points).toBe(3 * 140)
    expect(played.finished_at).not.toBeNull()
    expect(played.answers).toHaveLength(5)
  })

  it('geht nicht, solange Fragen offen sind', () => {
    const served = ok(serveNext(fresh(), QUESTIONS, T0)).play
    expect(completePlay(served, 5, T0 + 1_000)).toMatchObject({ error: 'conflict' })
  })

  it('mit force (Frist vorbei) zählen alle offenen Fragen als abgelaufen', () => {
    let play = ok(serveNext(fresh(), QUESTIONS, T0)).play
    play = ok(answerQuestion(play, QUESTIONS, { index: 0, option_id: opt(0, 0) }, T0 + 1_000)).play
    const done = ok(completePlay(play, 5, T0 + 3_600_000, { force: true })).play
    expect(done.answers).toHaveLength(5)
    expect(done.answers.slice(1).every((a) => a.timed_out && a.points === 0)).toBe(true)
    expect(done.points).toBe(148) // 100 + round(50 × 0,95)
  })

  it('ist wiederholbar', () => {
    const played = playRound([true, true, true, true, true])
    expect(ok(completePlay(played, 5, T0 + 99_000)).changed).toBe(false)
  })
})

// ── Frist ───────────────────────────────────────────────────────────────────
const openDuel = (over: Partial<DuelRow> = {}): DuelRow => ({
  id: 'd1',
  match_kind: 'direct',
  department_id: 'dep',
  subject_id: 's1',
  challenger_id: A,
  opponent_id: B,
  invite_code: 'abcdefghijklmnop',
  questions: QUESTIONS,
  status: 'open',
  end_kind: null,
  winner_id: null,
  created_at: new Date(T0).toISOString(),
  open_at: new Date(T0).toISOString(),
  deadline_at: new Date(T0 + DUEL_DEADLINE_MS).toISOString(),
  accepted_at: null,
  finished_at: null,
  ...over,
})
const DEADLINE = T0 + DUEL_DEADLINE_MS

describe('Fällig?', () => {
  it('vor der Frist passiert nichts', () => {
    expect(dueAction(openDuel(), null, DEADLINE - 1)).toEqual({ kind: 'none' })
  })
  it('Gegner fertig → abrechnen als gespielt, auch vor der Frist', () => {
    expect(dueAction(openDuel(), { started_at: 'x', finished_at: 'y' }, T0 + 5)).toEqual({ kind: 'settle', end: 'played', forceOpponent: false })
  })
  it('niemand hat angenommen → unclaimed', () => {
    expect(dueAction(openDuel({ opponent_id: null }), null, DEADLINE + 1)).toMatchObject({ end: 'unclaimed' })
  })
  it('Gegner hat nicht begonnen → kampfloser Sieg', () => {
    expect(dueAction(openDuel(), { started_at: null, finished_at: null }, DEADLINE + 1)).toMatchObject({ end: 'walkover' })
    expect(dueAction(openDuel(), null, DEADLINE + 1)).toMatchObject({ end: 'walkover' })
  })
  it('Gegner hat vor Fristende begonnen → darf zu Ende spielen, danach wird zu Ende gewertet', () => {
    const play = { started_at: new Date(DEADLINE - 1_000).toISOString(), finished_at: null }
    expect(dueAction(openDuel(), play, DEADLINE + 30_000)).toEqual({ kind: 'none' })
    const cutoff = opponentCutoffMs(new Date(DEADLINE).toISOString())
    expect(dueAction(openDuel(), play, cutoff + 1)).toEqual({ kind: 'settle', end: 'played', forceOpponent: true })
  })
  it('Herausforderer nie fertig geworden → Duell verschwindet nach 24 h', () => {
    const preparing = openDuel({ status: 'preparing', deadline_at: null })
    expect(dueAction(preparing, null, T0 + 1_000)).toEqual({ kind: 'none' })
    expect(dueAction(preparing, null, T0 + DUEL_PREPARING_MAX_AGE_MS + 1)).toEqual({ kind: 'discard' })
  })
  it('beendet → nichts', () => {
    expect(dueAction(openDuel({ status: 'finished' }), null, DEADLINE * 2)).toEqual({ kind: 'none' })
  })
})

describe('Darf spielen?', () => {
  const notStarted = { started_at: null, finished_at: null }
  it('Herausforderer nur, solange das Duell vorbereitet wird', () => {
    expect(canPlay(openDuel({ status: 'preparing' }), 'challenger', notStarted, T0)).toBe(true)
    expect(canPlay(openDuel(), 'challenger', notStarted, T0)).toBe(false)
  })
  it('Gegner bis Fristende beginnen, danach nicht mehr', () => {
    expect(canPlay(openDuel(), 'opponent', notStarted, DEADLINE)).toBe(true)
    expect(canPlay(openDuel(), 'opponent', notStarted, DEADLINE + 1)).toBe(false)
  })
  it('Gegner, der vor Fristende begonnen hat, darf kurz darüber hinaus', () => {
    const started = { started_at: new Date(DEADLINE - 5).toISOString(), finished_at: null }
    expect(canPlay(openDuel(), 'opponent', started, DEADLINE + 30_000)).toBe(true)
  })
  it('fertige Runde oder ohne Runde: nein', () => {
    expect(canPlay(openDuel(), 'opponent', { started_at: 'x', finished_at: 'y' }, T0)).toBe(false)
    expect(canPlay(openDuel(), 'opponent', null, T0)).toBe(false)
  })
})

// ── Sichtbarkeit ────────────────────────────────────────────────────────────
function playRow(user: string, role: 'challenger' | 'opponent', state: DuelPlayState | null, over: Partial<DuelPlayRow> = {}): DuelPlayRow {
  const s = state ?? fresh()
  return {
    duel_id: 'd1',
    user_id: user,
    role,
    ...s,
    version: 1,
    outcome: null,
    reward_status: 'pending',
    reward_day: null,
    xp_awarded: 0,
    coins_awarded: 0,
    result_seen_at: null,
    ...over,
  }
}
const names = new Map([
  [A, 'Lena'],
  [B, 'Tom'],
])
const view = (duel: DuelRow, plays: DuelPlayRow[], viewer: string) =>
  buildDuelView({ duel, plays, viewerId: viewer, names, subject: { id: 's1', code: 'STG', name: 'Spedition' }, nowMs: T0 + 1_000 })

describe('Was wer sieht', () => {
  const challengerPlay = playRow(A, 'challenger', playRound([true, true, true, false, false]))

  it('Fremde sehen nichts', () => {
    expect(view(openDuel(), [challengerPlay], X)).toBeNull()
  })

  it('Gegner sieht vor seiner Runde weder Punkte noch Lösungen des Herausforderers', () => {
    const v = view(openDuel(), [challengerPlay, playRow(B, 'opponent', null)], B)!
    expect(v.role).toBe('opponent')
    expect(v.other).toEqual({ id: A, name: 'Lena', points: null, accepts_challenges: true })
    expect(v.comparison).toBeNull()
    expect(v.can_play).toBe(true)
    expect(JSON.stringify(v)).not.toContain('correct_option_id')
    expect(v.invite_code).toBeNull()
  })

  it('Herausforderer sieht seine Punkte und den Link, solange niemand angenommen hat', () => {
    const v = view(openDuel({ opponent_id: null }), [challengerPlay], A)!
    expect(v.me.points).toBe(challengerPlay.points)
    expect(v.invite_code).toBe('abcdefghijklmnop')
    expect(v.other).toEqual({ id: null, name: null, points: null, accepts_challenges: true })
    // Lösungen erst nach dem Ende des Duells
    expect(v.comparison).toBeNull()
  })

  it('nach dem Ende sehen beide Punkte, Vergleich Frage für Frage und Belohnung', () => {
    const opponentPlay = playRow(B, 'opponent', playRound([true, false, false, false, false]), {
      outcome: 'loss',
      reward_status: 'granted',
      xp_awarded: 15,
      coins_awarded: 4,
    })
    const duel = openDuel({ status: 'finished', end_kind: 'played', winner_id: A })
    const won = { ...challengerPlay, outcome: 'win' as const, reward_status: 'granted' as const, xp_awarded: 50, coins_awarded: 18 }
    const v = view(duel, [won, opponentPlay], B)!
    expect(v.outcome).toBe('loss')
    expect(v.other.points).toBe(won.points)
    expect(v.reward).toEqual({ status: 'granted', xp: 15, coins: 4 })
    expect(v.comparison).toHaveLength(5)
    expect(v.comparison![0]).toMatchObject({ correct_option_id: opt(0, 0), me: { correct: true }, other: { correct: true } })
    expect(v.can_play).toBe(false)
  })

  it('kampfloser Sieg: der Gegner, der nicht gespielt hat, sieht eine Niederlage und keine Lösungen', () => {
    const duel = openDuel({ status: 'finished', end_kind: 'walkover', winner_id: A })
    const v = view(duel, [challengerPlay, playRow(B, 'opponent', null)], B)!
    expect(v.outcome).toBe('loss')
    expect(v.comparison).toBeNull()
    expect(v.other.points).toBeNull()
  })
})

// ── Bilanz ──────────────────────────────────────────────────────────────────
describe('Bilanz und „Zuletzt gespielt“', () => {
  const day = (n: number) => new Date(T0 - n * 86_400_000).toISOString()
  const duels = [
    { challenger_id: A, opponent_id: B, end_kind: 'played' as const, winner_id: A, finished_at: day(1) },
    { challenger_id: B, opponent_id: A, end_kind: 'played' as const, winner_id: B, finished_at: day(2) },
    { challenger_id: A, opponent_id: B, end_kind: 'played' as const, winner_id: null, finished_at: day(3) },
    { challenger_id: A, opponent_id: X, end_kind: 'walkover' as const, winner_id: A, finished_at: day(40) },
    { challenger_id: A, opponent_id: null, end_kind: 'unclaimed' as const, winner_id: null, finished_at: day(1) },
  ]

  it('zählt Siege, Niederlagen, Unentschieden; „niemand hat angenommen“ zählt nicht', () => {
    expect(buildRecord(duels, A)).toEqual({ wins: 2, losses: 1, draws: 1 })
    expect(buildRecord(duels, X)).toEqual({ wins: 0, losses: 1, draws: 0 })
  })

  it('zeigt Personen der letzten 30 Tage mit Bilanz gegen sie, neueste zuerst', () => {
    const recent = buildRecent(duels, A, T0)
    expect(recent).toEqual([{ user_id: B, wins: 1, losses: 1, draws: 1, last_played_at: day(1) }])
  })
})

describe('Push-Ruhezeit', () => {
  it('kein Push zwischen 21 und 7 Uhr (Berlin)', () => {
    expect(isPushQuietHour(Date.parse('2026-12-15T19:59:00Z'))).toBe(false) // 20:59 Berlin
    expect(isPushQuietHour(Date.parse('2026-12-15T20:00:00Z'))).toBe(true) // 21:00
    expect(isPushQuietHour(Date.parse('2026-12-15T05:59:00Z'))).toBe(true) // 06:59
    expect(isPushQuietHour(Date.parse('2026-12-15T06:00:00Z'))).toBe(false) // 07:00
  })
})

// Typ-Hilfe für unbenutzte Importe
export type _Unused = DuelAnswer

// ── PROJ-160: Gegner finden ─────────────────────────────────────────────────
describe('rankRandomCandidates (PROJ-160)', () => {
  it('zuerst ± 3 Level, dann nach Abstand', () => {
    const order = rankRandomCandidates(
      [
        { id: 'weit', level: 20 },
        { id: 'nah-oben', level: 8 },
        { id: 'mittel', level: 12 },
        { id: 'nah-unten', level: 2 },
      ],
      5,
      () => 0.5,
    ).map((c) => c.id)
    expect(order.slice(0, 2).sort()).toEqual(['nah-oben', 'nah-unten'])
    expect(order.slice(2)).toEqual(['mittel', 'weit'])
  })

  it('unter gleich guten entscheidet der Zufall', () => {
    const seq = [0.9, 0.1]
    let i = 0
    const order = rankRandomCandidates([{ id: 'x', level: 5 }, { id: 'y', level: 6 }], 5, () => seq[i++]).map((c) => c.id)
    expect(order).toEqual(['y', 'x'])
  })

  it('leere Liste bleibt leer', () => {
    expect(rankRandomCandidates([], 1)).toEqual([])
  })
})

describe('Suche im angezeigten Namen (PROJ-160)', () => {
  it('ohne Groß-/Kleinschreibung und Akzente, leer passt immer', () => {
    expect(matchesSearch('Jörg Müller', 'jorg mu')).toBe(true)
    expect(matchesSearch('Lena', 'LEN')).toBe(true)
    expect(matchesSearch('Lena', '')).toBe(true)
    expect(matchesSearch('Lena', 'tom')).toBe(false)
  })

  it('zuletzt Aktive zuerst, dann alphabetisch', () => {
    const sorted = sortOpponentOptions([
      { name: 'Zoe', recently_active: true },
      { name: 'Anna', recently_active: false },
      { name: 'Ben', recently_active: true },
    ]).map((p) => p.name)
    expect(sorted).toEqual(['Ben', 'Zoe', 'Anna'])
  })
})

describe('DuelCreateRequestSchema (PROJ-160)', () => {
  const S = '50000000-0000-4000-8000-000000000001'
  it('Weg ohne Gegner ist erlaubt, Weg mit Gegner nicht, unbekannter Weg nicht', () => {
    expect(DuelCreateRequestSchema.safeParse({ subject_id: S, mode: 'random' }).success).toBe(true)
    expect(DuelCreateRequestSchema.safeParse({ subject_id: S, mode: 'open' }).success).toBe(true)
    expect(DuelCreateRequestSchema.safeParse({ subject_id: S, mode: 'random', opponent_id: S }).success).toBe(false)
    expect(DuelCreateRequestSchema.safeParse({ subject_id: S, mode: 'alle' }).success).toBe(false)
  })
})

describe('Grenzfälle Gegner finden (PROJ-160, QA)', () => {
  it('genau 3 Level Abstand zählt noch als gleich gut, 4 nicht', () => {
    const order = rankRandomCandidates(
      [
        { id: 'vier', level: 9 },
        { id: 'drei', level: 8 },
      ],
      5,
      () => 0.5,
    ).map((c) => c.id)
    expect(order).toEqual(['drei', 'vier'])
  })

  it('Suche: Text bis 50 Zeichen, Seite nicht negativ, Personen-ID nur als UUID', () => {
    expect(DuelOpponentSearchSchema.safeParse({ q: 'x'.repeat(50) }).success).toBe(true)
    expect(DuelOpponentSearchSchema.safeParse({ q: 'x'.repeat(51) }).success).toBe(false)
    expect(DuelOpponentSearchSchema.safeParse({ offset: '-1' }).success).toBe(false)
    expect(DuelOpponentSearchSchema.safeParse({ offset: '30' }).data?.offset).toBe(30)
    expect(DuelOpponentSearchSchema.safeParse({ id: 'abc' }).success).toBe(false)
    expect(DuelOpponentSearchSchema.parse({}).q).toBe('')
  })

  it('Suche nach Sonderzeichen wirft nicht und findet nichts Falsches', () => {
    expect(matchesSearch('Lena', '%')).toBe(false)
    expect(matchesSearch('Lena', '.*')).toBe(false)
    expect(matchesSearch('Lena', '  len  ')).toBe(true)
  })

  it('Schalter nimmt nur wahr oder falsch', () => {
    expect(DuelAllowRequestSchema.safeParse({ allowed: false }).success).toBe(true)
    expect(DuelAllowRequestSchema.safeParse({ allowed: 'nein' }).success).toBe(false)
    expect(DuelAllowRequestSchema.safeParse({}).success).toBe(false)
  })
})

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────
import { buildStakeView, needsAccept, stakeBlockedReason, stakeChoice } from './duell'

describe('PROJ-161: Einsatz-Regeln', () => {
  const base = {
    status: 'open' as const,
    deadline_at: new Date(Date.now() + 3_600_000).toISOString(),
    winner_id: null as string | null,
    challenger_id: 'c',
    opponent_id: 'o',
    stake: 25,
    challenger_paid: true,
    opponent_paid: false,
    stake_settled: false,
  }
  const now = Date.now()

  it('gesperrt mit Grund: zu wenige Münzen, dann Haltegrenze 100', () => {
    expect(stakeBlockedReason(0, 0, 0)).toBeNull()
    expect(stakeBlockedReason(25, 24, 0)).toBe('Dafür fehlen dir Münzen')
    expect(stakeBlockedReason(25, 500, 75)).toBeNull()
    expect(stakeBlockedReason(50, 500, 75)).toContain('höchstens 100')
    expect(stakeChoice(10, 0).options.map((o) => o.available)).toEqual([true, true, false, false])
  })

  it('QA BUG-2/4: Währung des Bereichs und Paar-Grenze im Sperrgrund', () => {
    expect(stakeBlockedReason(25, 5, 0, 'Taler')).toBe('Dafür fehlen dir Taler')
    expect(stakeBlockedReason(50, 500, 75, 'Taler')).toContain('75 Taler gesetzt')
    expect(stakeChoice(10, 0, 'Taler').options[2].reason).toBe('Dafür fehlen dir Taler')
    expect(stakeBlockedReason(10, 500, 0, 'Münzen', 1)).toBeNull()
    expect(stakeBlockedReason(10, 500, 0, 'Münzen', 2)).toContain('heute schon 2 Duelle mit Einsatz')
    // zu wenig Münzen geht vor
    expect(stakeBlockedReason(10, 5, 0, 'Münzen', 2)).toBe('Dafür fehlen dir Münzen')
  })

  it('QA BUG-5: Münzstand steht in der Einsatz-Ansicht', () => {
    expect(buildStakeView(base, 'opponent', null, now, null, 75)?.balance).toBe(75)
    expect(buildStakeView(base, 'opponent', null, now)?.balance).toBeNull()
  })

  it('nur der Gegner muss annehmen, und nur solange er nicht gezahlt hat', () => {
    expect(needsAccept(base, 'opponent')).toBe(true)
    expect(needsAccept(base, 'challenger')).toBe(false)
    expect(needsAccept({ ...base, opponent_paid: true }, 'opponent')).toBe(false)
    expect(needsAccept({ ...base, stake: 0 }, 'opponent')).toBe(false)
  })

  it('ohne Einsatz keine Einsatz-Ansicht', () => {
    expect(buildStakeView({ ...base, stake: 0 }, 'opponent', null, now)).toBeNull()
  })

  it('Gegner vor dem Annehmen: Annehmen/Ablehnen, Grund nur dann', () => {
    const play = { started_at: null, finished_at: null }
    expect(buildStakeView(base, 'opponent', play, now, 'Dafür fehlen dir Münzen')).toEqual({
      amount: 25,
      pot: 50,
      i_paid: false,
      needs_accept: true,
      can_decline: true,
      accept_blocked_reason: 'Dafür fehlen dir Münzen',
      result: null,
      balance: null,
    })
    // Frist vorbei → nichts mehr anzunehmen
    const late = { ...base, deadline_at: new Date(now - 1000).toISOString() }
    expect(buildStakeView(late, 'opponent', play, now, 'x')).toMatchObject({ needs_accept: false, accept_blocked_reason: null })
  })

  it('Ausgang: Sieger bekommt alles Eingezahlte, Verlierer verliert seins, sonst zurück', () => {
    const done = { ...base, status: 'finished' as const, stake_settled: true, opponent_paid: true }
    expect(buildStakeView({ ...done, winner_id: 'o' }, 'opponent', null, now)?.result).toEqual({ kind: 'won', coins: 50 })
    expect(buildStakeView({ ...done, winner_id: 'o' }, 'challenger', null, now)?.result).toEqual({ kind: 'lost', coins: 25 })
    expect(buildStakeView(done, 'challenger', null, now)?.result).toEqual({ kind: 'refunded', coins: 25 })
    // kampflos: nur der eigene Einsatz kommt zurück
    const walk = { ...base, status: 'finished' as const, stake_settled: true, winner_id: 'c' }
    expect(buildStakeView(walk, 'challenger', null, now)?.result).toEqual({ kind: 'refunded', coins: 25 })
    // nie gezahlt → kein Ausgang
    expect(buildStakeView(walk, 'opponent', null, now)?.result).toBeNull()
  })
})
