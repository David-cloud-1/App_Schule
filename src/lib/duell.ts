/**
 * PROJ-159: Duell – Vertrag zwischen Browser und Server und reine Regeln.
 *
 * Diese Datei hat keinen Datenbankzugriff. Sie enthält die Zahlen, die Zod-
 * Schemas für die Anfragen, die Antwort-Typen und alle Regeln, die man ohne
 * Datenbank testen kann (Punkte, Uhr, Frist, wer was sehen darf).
 *
 * API-Wege:
 *   GET  /api/duell                      → DuelOverview
 *   POST /api/duell                      DuelCreateRequest → { duel_id }
 *   GET  /api/duell/faecher              → DuelSubjectsResponse
 *   GET  /api/duell/offen                → { count }  (Zahl an der Navigation)
 *   GET  /api/duell/[id]                 → DuelView
 *   POST /api/duell/[id]/frage           → DuelServeResponse
 *   POST /api/duell/[id]/antwort         DuelAnswerRequest → DuelAnswerResponse
 *   POST /api/duell/[id]/abschluss       → DuelFinishResponse
 *   POST /api/duell/[id]/annehmen        → DuelView  (Einsatz zahlen, PROJ-161)
 *   POST /api/duell/[id]/ablehnen        → DuelView  (Duell mit Einsatz ablehnen, PROJ-161)
 *   GET  /api/duell/einladung/[code]     → DuelInvite
 *   POST /api/duell/einladung/[code]     → { duel_id }
 *   GET  /api/duell/herausforderungen    → DuelOpenChallengesResponse (PROJ-160)
 *   POST /api/duell/herausforderungen/[id] → { duel_id }  (offene Herausforderung annehmen)
 *   GET  /api/duell/gegner?q=&offset=&id= → DuelOpponentSearchResponse (PROJ-160)
 *   PATCH /api/profile/duelle            { allowed } → { allowed } (PROJ-160)
 *   GET  /api/cron/duell-abrechnen       (nächtlicher Lauf, CRON_SECRET)
 */
import { z } from 'zod'
import type { BadgeDisplay } from '@/lib/badges'
import type { RuleError } from '@/lib/quiz-round-rules'

// ── Zahlen ──────────────────────────────────────────────────────────────────
export const DUEL_QUESTION_COUNT = 5
export const DUEL_SECONDS = 20
export const DUEL_ANSWER_MS = DUEL_SECONDS * 1000
/**
 * Netz-Puffer: so lange nach Ablauf der 20 s bleibt die Frage noch „dran“, damit
 * eine verspätete Antwort als „zu spät“ (falsch) gewertet wird statt als Fehler.
 * Eine Antwort, die nach 20 s ankommt, zählt nie als richtig.
 */
export const DUEL_ANSWER_GRACE_MS = 2000
export const DUEL_DEADLINE_MS = 24 * 60 * 60 * 1000
/** Ein Duell, dessen Herausforderer nie fertig wird, verschwindet nach dieser Zeit */
export const DUEL_PREPARING_MAX_AGE_MS = 24 * 60 * 60 * 1000
export const DUEL_POINTS_CORRECT = 100
export const DUEL_POINTS_SPEED_MAX = 50
/** Fragen, die der Herausforderer so viele Tage zuvor gesehen hat, werden gemieden */
export const DUEL_SEEN_DAYS = 7
export const DUEL_RECENT_DAYS = 30
export const DUEL_RECENT_MAX = 10
/** Ergebnis-Karten auf „Heute“ höchstens so lange nach dem Ende */
export const DUEL_RESULT_CARD_DAYS = 7
/** So viele laufende Duelle darf eine Person gleichzeitig gestartet haben */
export const DUEL_MAX_RUNNING_AS_CHALLENGER = 10

// ── PROJ-160: Gegner finden ─────────────────────────────────────────────────
/** Zufallsgegner: in so vielen Tagen zuletzt gespielt */
export const DUEL_RANDOM_ACTIVE_DAYS = 14
/** Zufallsgegner: so viele Level Abstand gelten als „gleich gut“ */
export const DUEL_RANDOM_LEVEL_RANGE = 3
/** Je Azubi höchstens so viele laufende Zufalls-Duelle */
export const DUEL_MAX_RANDOM_RUNNING = 3
/** Zufallsgegner: gegen dieselbe Person höchstens so viele Duelle am Tag */
export const DUEL_RANDOM_PAIR_PER_DAY = 2
/** „Gegner suchen“: so viele Personen auf einmal */
export const DUEL_SEARCH_PAGE = 30
export const DUEL_SEARCH_MAX_QUERY = 50

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────
/** Wählbare Einsätze in Frachtmünzen (0 = ohne Einsatz, wie PROJ-159) */
export const DUEL_STAKE_OPTIONS = [0, 10, 25, 50] as const
export type DuelStakeAmount = (typeof DUEL_STAKE_OPTIONS)[number]
/** Höchstens so viele Münzen aus allen offenen Duellen zusammen festgehalten */
export const DUEL_STAKE_HOLD_MAX = 100
/** Gegen dieselbe Person höchstens so viele Duelle mit Einsatz am Tag */
export const DUEL_STAKE_PAIR_PER_DAY = 2

/**
 * Belohnung. Wird so an die Datenbank-Funktion `duel_settle` übergeben – eine
 * Quelle für alle Zahlen. Je richtige Antwort wie in der normalen Runde.
 */
export const DUEL_REWARD_RULES = {
  xp_per_correct: 10,
  coins_per_correct: 1,
  daily_limit: 5,
  pair_limit: 2,
  outcome: {
    win: { xp: 20, coins: 15 },
    draw: { xp: 10, coins: 8 },
    loss: { xp: 5, coins: 3 },
    walkover: { xp: 10, coins: 8 },
    unclaimed: { xp: 0, coins: 0 },
  },
} as const

/**
 * Abrechnung ohne Belohnung: Gegner wurde gesperrt, während das Duell auf ihn
 * wartete (Spec: kampfloser Sieg ohne Belohnung). Hohe Grenzen, damit der
 * Ausgang nicht als „Tagesgrenze erreicht“ erscheint.
 */
export const DUEL_NO_REWARD_RULES = {
  xp_per_correct: 0,
  coins_per_correct: 0,
  daily_limit: 1_000_000,
  pair_limit: 1_000_000,
  outcome: {
    win: { xp: 0, coins: 0 },
    draw: { xp: 0, coins: 0 },
    loss: { xp: 0, coins: 0 },
    walkover: { xp: 0, coins: 0 },
    unclaimed: { xp: 0, coins: 0 },
  },
} as const

// ── Gespeicherte Formen (Server) ────────────────────────────────────────────
export interface DuelFrozenQuestion {
  question_id: string
  question_text: string
  difficulty: string
  explanation: string | null
  /** Reihenfolge, die beide Spieler sehen */
  options: { id: string; option_text: string }[]
  correct_option_id: string
}

export interface DuelAnswer {
  index: number
  served_at: string
  answered_at: string | null
  option_id: string | null
  correct: boolean
  /** Antwortzeit laut Server; leer bei abgelaufener Frage */
  ms: number | null
  points: number
  timed_out: boolean
}

export type DuelRole = 'challenger' | 'opponent'
export type DuelStatus = 'preparing' | 'open' | 'finished'
/** declined = Gegner hat ein Duell mit Einsatz abgelehnt (PROJ-161) */
export type DuelEndKind = 'played' | 'walkover' | 'unclaimed' | 'declined'
export type DuelOutcome = 'win' | 'draw' | 'loss' | 'walkover' | 'unclaimed' | 'declined'
export type DuelRewardStatus = 'pending' | 'granted' | 'limited'
/** Wie der Gegner gefunden wurde (PROJ-160) */
export type DuelMatchKind = 'link' | 'direct' | 'random' | 'open'

export interface DuelRow {
  id: string
  department_id: string
  subject_id: string | null
  challenger_id: string
  opponent_id: string | null
  invite_code: string
  questions: DuelFrozenQuestion[]
  status: DuelStatus
  end_kind: DuelEndKind | null
  winner_id: string | null
  created_at: string
  open_at: string | null
  deadline_at: string | null
  accepted_at: string | null
  finished_at: string | null
  match_kind: DuelMatchKind
  /** PROJ-161: Einsatz je Spieler (0 = ohne); fehlt bei alten Zeilen */
  stake?: number
  challenger_paid?: boolean
  opponent_paid?: boolean
  /** alle Einsätze ausgezahlt oder erstattet */
  stake_settled?: boolean
}

export interface DuelPlayRow {
  duel_id: string
  user_id: string
  role: DuelRole
  answers: DuelAnswer[]
  current_index: number
  served_at: string | null
  started_at: string | null
  finished_at: string | null
  points: number | null
  version: number
  outcome: DuelOutcome | null
  reward_status: DuelRewardStatus
  reward_day: string | null
  xp_awarded: number
  coins_awarded: number
  result_seen_at: string | null
}

/** Der Teil einer Runde, den die Regeln ändern */
export type DuelPlayState = Pick<
  DuelPlayRow,
  'answers' | 'current_index' | 'served_at' | 'started_at' | 'finished_at' | 'points'
>

// ── Anfragen ────────────────────────────────────────────────────────────────
export const DuelIdSchema = z.string().uuid()
export const DuelInviteCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/)

export const DuelCreateRequestSchema = z
  .object({
    subject_id: z.string().uuid(),
    /** Revanche, „Zuletzt gespielt“, Rangliste, „Gegner suchen“: direkt gegen diese Person */
    opponent_id: z.string().uuid().optional(),
    /** Ohne Gegner: Link (Standard), offene Herausforderung oder Zufallsgegner (PROJ-160) */
    mode: z.enum(['link', 'open', 'random']).optional(),
    /** Einsatz in Frachtmünzen (PROJ-161), Standard 0 */
    stake: z
      .number()
      .int()
      .refine((n) => (DUEL_STAKE_OPTIONS as readonly number[]).includes(n), { message: 'Ungültiger Einsatz' })
      .default(0),
  })
  .refine((r) => !(r.opponent_id && r.mode), { message: 'Gegner und Weg schließen sich aus', path: ['mode'] })
/** Was der Browser schickt (`stake` darf fehlen = 0) */
export type DuelCreateRequest = z.input<typeof DuelCreateRequestSchema>

export interface DuelCreateResponse {
  duel_id: string
  match_kind: DuelMatchKind
  /** Zufallsgegner gesucht, aber niemand frei: daraus wurde eine offene Herausforderung */
  fell_back_to_open: boolean
  /** Name des Gegners (direkt oder Zufall), sonst leer */
  opponent_name: string | null
}

export const DuelOpponentSearchSchema = z.object({
  q: z.string().trim().max(DUEL_SEARCH_MAX_QUERY).default(''),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  /** Nur diese Person (Name für den vorgewählten Gegner, z. B. aus der Rangliste) */
  id: z.string().uuid().optional(),
})

export const DuelAllowRequestSchema = z.object({ allowed: z.boolean() })

export const DuelAnswerRequestSchema = z.object({
  index: z.number().int().min(0).max(DUEL_QUESTION_COUNT - 1),
  option_id: z.string().uuid(),
})
export type DuelAnswerRequest = z.infer<typeof DuelAnswerRequestSchema>

// ── Antworten des Servers ───────────────────────────────────────────────────
export interface DuelClientQuestion {
  index: number
  id: string
  question_text: string
  difficulty: string
  options: { id: string; option_text: string }[]
}

export type DuelServeResponse =
  | { done: true; points: number }
  | {
      done: false
      index: number
      total: number
      question: DuelClientQuestion
      /** Restzeit in ms laut Server (beim Neuladen kleiner als 20 s) */
      ms_left: number
      points: number
    }

export interface DuelAnswerResponse {
  index: number
  timed_out: boolean
  correct: boolean
  correct_option_id: string
  explanation: string | null
  points: number
  total_points: number
  /** true nach der letzten Frage: jetzt /abschluss aufrufen */
  last: boolean
}

export interface DuelSubjectOption {
  id: string
  code: string
  name: string
  /** false = zu wenige Fragen für ein Duell */
  available: boolean
}

export interface DuelStakeOption {
  amount: DuelStakeAmount
  available: boolean
  /** Grund, wenn gesperrt („Dafür fehlen dir Münzen“) */
  reason: string | null
}

/** Einsatz-Auswahl bei „Neues Duell“ (PROJ-161) */
export interface DuelStakeChoice {
  balance: number
  /** schon in offenen Duellen festgehalten */
  held: number
  options: DuelStakeOption[]
}

export interface DuelSubjectsResponse {
  subjects: DuelSubjectOption[]
  stake: DuelStakeChoice
}

export interface DuelPerson {
  id: string | null
  /** Pseudonym oder Klarname wie in der Rangliste; leer, solange niemand angenommen hat */
  name: string | null
}

export interface DuelCompareRow {
  index: number
  question_text: string
  options: { id: string; option_text: string }[]
  correct_option_id: string
  explanation: string | null
  me: Pick<DuelAnswer, 'option_id' | 'correct' | 'ms' | 'points' | 'timed_out'> | null
  other: Pick<DuelAnswer, 'correct' | 'ms' | 'points' | 'timed_out'> | null
}

export type DuelPlayPhase = 'not_started' | 'playing' | 'finished'

/** Ausgang des Einsatzes aus meiner Sicht; coins = Betrag für die Zeile im Ergebnis */
export interface DuelStakeResult {
  kind: 'won' | 'lost' | 'refunded'
  coins: number
}

/** Einsatz eines Duells aus meiner Sicht (PROJ-161); null = ohne Einsatz */
export interface DuelStakeView {
  amount: number
  /** wer gewinnt, bekommt so viel */
  pot: number
  i_paid: boolean
  /** Gegner muss erst annehmen (und zahlen), bevor er spielt */
  needs_accept: boolean
  /** „Ablehnen“ möglich */
  can_decline: boolean
  /** Grund, warum „Annehmen“ gesperrt ist (z. B. zu wenige Münzen) */
  accept_blocked_reason: string | null
  result: DuelStakeResult | null
  /** Mein Münzstand jetzt (nach Abzug bzw. Auszahlung), null = unbekannt (BUG-5) */
  balance: number | null
}

export interface DuelView {
  id: string
  match_kind: DuelMatchKind
  role: DuelRole
  status: DuelStatus
  end_kind: DuelEndKind | null
  subject: { id: string; code: string; name: string } | null
  deadline_at: string | null
  /** Nur für den Herausforderer, solange niemand angenommen hat */
  invite_code: string | null
  me: DuelPerson & { phase: DuelPlayPhase; points: number | null }
  /** `accepts_challenges` false = keine Revanche möglich */
  other: DuelPerson & { points: number | null; accepts_challenges?: boolean }
  /** Darf ich jetzt (weiter)spielen? */
  can_play: boolean
  outcome: DuelOutcome | null
  reward: { status: DuelRewardStatus; xp: number; coins: number } | null
  stake: DuelStakeView | null
  /** Frage für Frage, erst nach dem Ende und nur, wenn ich selbst gespielt habe */
  comparison: DuelCompareRow[] | null
}

export interface DuelFinishResponse {
  view: DuelView
  new_badge_details: BadgeDisplay[]
}

export interface DuelCard {
  id: string
  match_kind: DuelMatchKind
  /** challenger bei „wartet auf dich“ = eigene Runde noch nicht fertig (weiterspielen) */
  role: DuelRole
  other: DuelPerson
  subject_code: string | null
  subject_name: string | null
  deadline_at: string | null
  /** eigene Punkte (bei „wartet auf Gegner“) */
  my_points: number | null
  /** nur bei „wartet auf Gegner“ ohne Gegner: Link zum Teilen */
  invite_code: string | null
  outcome: DuelOutcome | null
  /** Einsatz je Spieler (0 = ohne, PROJ-161) */
  stake: number
  /** Ich muss erst annehmen (Duell mit Einsatz, noch nicht gezahlt) */
  needs_accept: boolean
}

export interface DuelRecentOpponent {
  user_id: string
  name: string
  wins: number
  losses: number
  draws: number
  last_played_at: string
  /** Läuft schon ein Duell von mir gegen diese Person? Dann ist „Herausfordern“ gesperrt. */
  open_duel_id: string | null
  /** false = „Nimmt gerade keine Duelle an“ (PROJ-160) */
  accepts_challenges: boolean
}

export interface DuelRecord {
  wins: number
  losses: number
  draws: number
}

export interface DuelOverview {
  record: DuelRecord
  waiting_for_me: DuelCard[]
  waiting_for_other: DuelCard[]
  /** Beendete Duelle, deren Ergebnis ich noch nicht angesehen habe */
  new_results: DuelCard[]
  recent: DuelRecentOpponent[]
  /** Offene Herausforderungen anderer in meinem Bereich, die ich annehmen kann (PROJ-160) */
  open_challenges_count: number
}

/** Eintrag der Liste „Offene Herausforderungen“ – bewusst ohne Punkte (PROJ-160) */
export interface DuelOpenChallenge {
  id: string
  challenger_name: string
  level: number
  subject_code: string | null
  subject_name: string | null
  deadline_at: string | null
  /** Einsatz je Spieler (0 = ohne, PROJ-161) */
  stake: number
  /** Grund, warum ich nicht annehmen kann (z. B. zu wenige Münzen), sonst leer (PROJ-161) */
  accept_blocked_reason: string | null
}

export interface DuelOpenChallengesResponse {
  challenges: DuelOpenChallenge[]
}

/** Eintrag in „Gegner suchen“ (PROJ-160) */
export interface DuelOpponentOption {
  user_id: string
  name: string
  level: number
  /** in den letzten 14 Tagen gespielt */
  recently_active: boolean
  /** Läuft schon ein Duell von mir gegen diese Person? Dann „Wartet“. */
  open_duel_id: string | null
}

export interface DuelOpponentSearchResponse {
  people: DuelOpponentOption[]
  has_more: boolean
}

export type DuelInviteState = 'available' | 'mine' | 'own' | 'taken' | 'expired' | 'other_department' | 'not_found'

export interface DuelInvite {
  state: DuelInviteState
  challenger_name: string | null
  subject: { code: string; name: string } | null
  deadline_at: string | null
  /** gesetzt bei 'mine' und 'own' */
  duel_id: string | null
  /** Name des Bereichs, für den das Duell gilt (bei 'other_department') */
  department_name: string | null
  /** Einsatz je Spieler (0 = ohne, PROJ-161) */
  stake: number
  /** Grund, warum „Annehmen“ gesperrt ist (bei 'available' mit Einsatz) */
  accept_blocked_reason: string | null
}

// ── Punkte ──────────────────────────────────────────────────────────────────
/** Tempo-Bonus: sofort = 50, nach 20 s = 0, linear */
export function speedPoints(ms: number): number {
  const clamped = Math.min(Math.max(ms, 0), DUEL_ANSWER_MS)
  return Math.round(DUEL_POINTS_SPEED_MAX * (1 - clamped / DUEL_ANSWER_MS))
}

export function pointsFor(correct: boolean, ms: number): number {
  return correct ? DUEL_POINTS_CORRECT + speedPoints(ms) : 0
}

export function sumPoints(answers: DuelAnswer[]): number {
  return answers.reduce((s, a) => s + a.points, 0)
}

// ── Uhr und Spielstand ──────────────────────────────────────────────────────
const conflict = (message: string): RuleError => ({ error: 'conflict', message })

function timeoutAnswer(index: number, servedAt: string): DuelAnswer {
  return { index, served_at: servedAt, answered_at: null, option_id: null, correct: false, ms: null, points: 0, timed_out: true }
}

/**
 * Ist die ausgelieferte Frage abgelaufen, zählt sie als falsch und es geht zur
 * nächsten. Noch nicht ausgelieferte Fragen laufen nicht ab (die Uhr startet
 * erst beim Ausliefern).
 */
export function expireServed(play: DuelPlayState, nowMs: number): { play: DuelPlayState; changed: boolean } {
  if (!play.served_at || play.finished_at) return { play, changed: false }
  if (nowMs - Date.parse(play.served_at) <= DUEL_ANSWER_MS + DUEL_ANSWER_GRACE_MS) return { play, changed: false }
  const answers = [...play.answers, timeoutAnswer(play.current_index, play.served_at)]
  return {
    play: { ...play, answers, current_index: play.current_index + 1, served_at: null },
    changed: true,
  }
}

export function toClientQuestion(q: DuelFrozenQuestion, index: number): DuelClientQuestion {
  return {
    index,
    id: q.question_id,
    question_text: q.question_text,
    difficulty: q.difficulty,
    options: q.options.map((o) => ({ id: o.id, option_text: o.option_text })),
  }
}

/** Nächste Frage ausliefern (oder dieselbe noch einmal, wenn sie läuft) */
export function serveNext(
  play: DuelPlayState,
  questions: DuelFrozenQuestion[],
  nowMs: number,
): { play: DuelPlayState; response: DuelServeResponse; changed: boolean } | RuleError {
  if (play.finished_at) return conflict('Deine Runde ist schon beendet')
  const expired = expireServed(play, nowMs)
  let next = expired.play
  let changed = expired.changed
  if (next.current_index >= questions.length) {
    return { play: next, changed, response: { done: true, points: sumPoints(next.answers) } }
  }
  if (!next.served_at) {
    const now = new Date(nowMs).toISOString()
    next = { ...next, served_at: now, started_at: next.started_at ?? now }
    changed = true
  }
  const elapsed = nowMs - Date.parse(next.served_at as string)
  return {
    play: next,
    changed,
    response: {
      done: false,
      index: next.current_index,
      total: questions.length,
      question: toClientQuestion(questions[next.current_index], next.current_index),
      ms_left: Math.max(0, DUEL_ANSWER_MS - elapsed),
      points: sumPoints(next.answers),
    },
  }
}

function answerResponse(a: DuelAnswer, q: DuelFrozenQuestion, answers: DuelAnswer[], total: number): DuelAnswerResponse {
  return {
    index: a.index,
    timed_out: a.timed_out,
    correct: a.correct,
    correct_option_id: q.correct_option_id,
    explanation: q.explanation,
    points: a.points,
    total_points: sumPoints(answers),
    last: a.index >= total - 1,
  }
}

/** Antwort werten. Wiederholbar: dieselbe Antwort zweimal liefert dieselbe Wertung. */
export function answerQuestion(
  play: DuelPlayState,
  questions: DuelFrozenQuestion[],
  req: DuelAnswerRequest,
  nowMs: number,
): { play: DuelPlayState; response: DuelAnswerResponse; changed: boolean } | RuleError {
  const q = questions[req.index]
  if (!q) return { error: 'bad_request', message: 'Unbekannte Frage' }

  const existing = play.answers.find((a) => a.index === req.index)
  if (existing) return { play, changed: false, response: answerResponse(existing, q, play.answers, questions.length) }
  if (play.finished_at) return conflict('Deine Runde ist schon beendet')

  const expired = expireServed(play, nowMs)
  if (expired.changed) {
    // Die Frage ist gerade abgelaufen – das gilt als Antwort „zu spät“
    const timedOut = expired.play.answers.find((a) => a.index === req.index)
    if (timedOut) {
      return {
        play: expired.play,
        changed: true,
        response: answerResponse(timedOut, q, expired.play.answers, questions.length),
      }
    }
    return { error: 'conflict', message: 'Diese Frage ist nicht dran' }
  }
  if (play.current_index !== req.index) return conflict('Diese Frage ist nicht dran')
  if (!play.served_at) return conflict('Diese Frage wurde noch nicht geholt')
  if (!q.options.some((o) => o.id === req.option_id)) return { error: 'bad_request', message: 'Unbekannte Antwort' }

  const ms = Math.max(0, nowMs - Date.parse(play.served_at))
  if (ms > DUEL_ANSWER_MS) {
    // Kam nach 20 s an: zählt als falsch (Spec), auch wenn der Puffer noch läuft
    const late = timeoutAnswer(req.index, play.served_at)
    const answers = [...play.answers, late]
    return {
      play: { ...play, answers, current_index: play.current_index + 1, served_at: null },
      changed: true,
      response: answerResponse(late, q, answers, questions.length),
    }
  }
  const correct = req.option_id === q.correct_option_id
  const answer: DuelAnswer = {
    index: req.index,
    served_at: play.served_at,
    answered_at: new Date(nowMs).toISOString(),
    option_id: req.option_id,
    correct,
    ms,
    points: pointsFor(correct, ms),
    timed_out: false,
  }
  const answers = [...play.answers, answer]
  return {
    play: { ...play, answers, current_index: play.current_index + 1, served_at: null },
    changed: true,
    response: answerResponse(answer, q, answers, questions.length),
  }
}

/**
 * Runde beenden. Normal nur, wenn alle Fragen beantwortet oder abgelaufen sind;
 * mit `force` (Frist vorbei) zählen alle offenen Fragen als abgelaufen.
 */
export function completePlay(
  play: DuelPlayState,
  total: number,
  nowMs: number,
  { force = false }: { force?: boolean } = {},
): { play: DuelPlayState; changed: boolean } | RuleError {
  if (play.finished_at) return { play, changed: false }
  let next = expireServed(play, nowMs).play
  if (next.current_index < total && !force) return conflict('Es sind noch Fragen offen')
  const answers = [...next.answers]
  const fallback = new Date(nowMs).toISOString()
  for (let i = next.current_index; i < total; i++) {
    answers.push(timeoutAnswer(i, i === next.current_index && next.served_at ? next.served_at : fallback))
  }
  const now = new Date(nowMs).toISOString()
  next = {
    ...next,
    answers,
    current_index: total,
    served_at: null,
    started_at: next.started_at ?? now,
    finished_at: now,
    points: sumPoints(answers),
  }
  return { play: next, changed: true }
}

// ── Frist ───────────────────────────────────────────────────────────────────
/** Wer vor Fristende begonnen hat, darf die Runde noch zu Ende spielen. */
export function opponentCutoffMs(deadlineAt: string): number {
  return Date.parse(deadlineAt) + DUEL_QUESTION_COUNT * (DUEL_ANSWER_MS + DUEL_ANSWER_GRACE_MS) + 60_000
}

export type DuelDueAction =
  | { kind: 'none' }
  | { kind: 'discard' }
  | { kind: 'settle'; end: DuelEndKind; forceOpponent: boolean }

/** Was mit einem Duell zu tun ist (beim Aufruf und im nächtlichen Lauf) */
export function dueAction(
  duel: Pick<DuelRow, 'status' | 'created_at' | 'deadline_at' | 'opponent_id'>,
  opponentPlay: Pick<DuelPlayRow, 'started_at' | 'finished_at'> | null,
  nowMs: number,
): DuelDueAction {
  if (duel.status === 'finished') return { kind: 'none' }
  if (duel.status === 'preparing') {
    return nowMs - Date.parse(duel.created_at) > DUEL_PREPARING_MAX_AGE_MS ? { kind: 'discard' } : { kind: 'none' }
  }
  if (opponentPlay?.finished_at) return { kind: 'settle', end: 'played', forceOpponent: false }
  if (!duel.deadline_at || nowMs <= Date.parse(duel.deadline_at)) return { kind: 'none' }
  if (!duel.opponent_id) return { kind: 'settle', end: 'unclaimed', forceOpponent: false }
  const started = opponentPlay?.started_at ? Date.parse(opponentPlay.started_at) : null
  if (started === null || started > Date.parse(duel.deadline_at)) {
    return { kind: 'settle', end: 'walkover', forceOpponent: false }
  }
  if (nowMs <= opponentCutoffMs(duel.deadline_at)) return { kind: 'none' }
  return { kind: 'settle', end: 'played', forceOpponent: true }
}

/** Darf diese Person jetzt (weiter)spielen? */
export function canPlay(
  duel: Pick<DuelRow, 'status' | 'deadline_at'>,
  role: DuelRole,
  play: Pick<DuelPlayRow, 'started_at' | 'finished_at'> | null,
  nowMs: number,
): boolean {
  if (!play || play.finished_at) return false
  if (role === 'challenger') return duel.status === 'preparing'
  if (duel.status !== 'open' || !duel.deadline_at) return false
  if (!play.started_at) return nowMs <= Date.parse(duel.deadline_at)
  return Date.parse(play.started_at) <= Date.parse(duel.deadline_at) && nowMs <= opponentCutoffMs(duel.deadline_at)
}

// ── Sichtbarkeit ────────────────────────────────────────────────────────────
function phaseOf(play: Pick<DuelPlayRow, 'started_at' | 'finished_at'> | null): DuelPlayPhase {
  if (!play?.started_at) return 'not_started'
  return play.finished_at ? 'finished' : 'playing'
}

/**
 * Was eine Person über ein Duell sehen darf. Die Punkte und Antworten des
 * anderen erst, wenn das Duell gespielt und beendet ist; Lösungen erst nach
 * der eigenen Runde.
 */
export function buildDuelView(input: {
  duel: DuelRow
  plays: DuelPlayRow[]
  viewerId: string
  names: Map<string, string>
  subject: { id: string; code: string; name: string } | null
  nowMs: number
  otherAccepts?: boolean
  /** Grund, warum ich nicht annehmen kann (nur nötig, wenn ich annehmen muss) */
  acceptBlockedReason?: string | null
  /** Mein Münzstand (nur für Duelle mit Einsatz angezeigt) */
  myBalance?: number | null
}): DuelView | null {
  const {
    duel,
    plays,
    viewerId,
    names,
    subject,
    nowMs,
    otherAccepts = true,
    acceptBlockedReason = null,
    myBalance = null,
  } = input
  const role: DuelRole | null =
    duel.challenger_id === viewerId ? 'challenger' : duel.opponent_id === viewerId ? 'opponent' : null
  if (!role) return null
  const mine = plays.find((p) => p.user_id === viewerId) ?? null
  const otherId = role === 'challenger' ? duel.opponent_id : duel.challenger_id
  const theirs = otherId ? plays.find((p) => p.user_id === otherId) ?? null : null

  const finished = duel.status === 'finished'
  const showOther = finished && duel.end_kind === 'played'
  const showSolutions = !!mine?.finished_at && finished

  const comparison: DuelCompareRow[] | null = showSolutions
    ? duel.questions.map((q, index) => {
        const a = mine?.answers.find((x) => x.index === index) ?? null
        const b = showOther ? theirs?.answers.find((x) => x.index === index) ?? null : null
        return {
          index,
          question_text: q.question_text,
          options: q.options,
          correct_option_id: q.correct_option_id,
          explanation: q.explanation,
          me: a ? { option_id: a.option_id, correct: a.correct, ms: a.ms, points: a.points, timed_out: a.timed_out } : null,
          other: b ? { correct: b.correct, ms: b.ms, points: b.points, timed_out: b.timed_out } : null,
        }
      })
    : null

  let outcome: DuelOutcome | null = mine?.outcome ?? null
  if (finished && !outcome) {
    // Wer nicht gespielt hat (kampfloser Sieg des anderen), hat verloren
    outcome = duel.winner_id && duel.winner_id !== viewerId ? 'loss' : null
  }

  return {
    id: duel.id,
    match_kind: duel.match_kind ?? 'link',
    role,
    status: duel.status,
    end_kind: duel.end_kind,
    subject,
    deadline_at: duel.deadline_at,
    invite_code: role === 'challenger' && !duel.opponent_id && duel.status !== 'finished' ? duel.invite_code : null,
    me: {
      id: viewerId,
      name: names.get(viewerId) ?? null,
      phase: phaseOf(mine),
      points: mine?.finished_at ? mine.points : mine ? sumPoints(mine.answers) : null,
    },
    other: {
      id: otherId,
      name: otherId ? names.get(otherId) ?? null : null,
      points: showOther ? theirs?.points ?? null : null,
      accepts_challenges: otherAccepts,
    },
    can_play: canPlay(duel, role, mine, nowMs) && !needsAccept(duel, role),
    outcome,
    reward:
      mine && mine.reward_status !== 'pending'
        ? { status: mine.reward_status, xp: mine.xp_awarded, coins: mine.coins_awarded }
        : null,
    stake: buildStakeView(duel, role, mine, nowMs, acceptBlockedReason, myBalance),
    comparison,
  }
}

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────
type StakeFields = Pick<DuelRow, 'stake' | 'challenger_paid' | 'opponent_paid'>

/** Muss diese Person erst annehmen und ihren Einsatz zahlen? */
export function needsAccept(duel: StakeFields, role: DuelRole): boolean {
  return role === 'opponent' && (duel.stake ?? 0) > 0 && !duel.opponent_paid
}

/**
 * Warum kann jemand diesen Einsatz nicht setzen? `null` = geht.
 * `word` = Währung des Bereichs („Münzen“ / „Taler“, PROJ-161 BUG-2).
 * `pairToday` = heutige Einsatz-Duelle mit derselben Person ohne dieses (BUG-4);
 * die Datenbank prüft beim Zahlen trotzdem noch einmal.
 */
export function stakeBlockedReason(
  stake: number,
  balance: number,
  held: number,
  word = 'Münzen',
  pairToday = 0,
): string | null {
  if (stake <= 0) return null
  if (balance < stake) return `Dafür fehlen dir ${word}`
  if (held + stake > DUEL_STAKE_HOLD_MAX) {
    return `In offenen Duellen sind schon ${held} ${word} gesetzt – zusammen höchstens ${DUEL_STAKE_HOLD_MAX}`
  }
  if (pairToday >= DUEL_STAKE_PAIR_PER_DAY) return STAKE_PAY_ERRORS.pair_limit.message
  return null
}

/** Auswahl „Einsatz: 0 · 10 · 25 · 50“ bei „Neues Duell“ */
export function stakeChoice(balance: number, held: number, word = 'Münzen'): DuelStakeChoice {
  return {
    balance,
    held,
    options: DUEL_STAKE_OPTIONS.map((amount) => {
      const reason = stakeBlockedReason(amount, balance, held, word)
      return { amount, available: reason === null, reason }
    }),
  }
}

/** Fehlertext zum Ergebnis der Datenbank-Funktion `duel_stake_pay` */
export const STAKE_PAY_ERRORS: Record<string, { status: 402 | 404 | 409 | 410 | 429; message: string }> = {
  too_poor: { status: 402, message: 'Dafür fehlen dir Münzen' },
  hold_limit: {
    status: 409,
    message: `In offenen Duellen sind schon zu viele Münzen gesetzt – zusammen höchstens ${DUEL_STAKE_HOLD_MAX}`,
  },
  pair_limit: {
    status: 429,
    message: `Gegen diese Person hattest du heute schon ${DUEL_STAKE_PAIR_PER_DAY} Duelle mit Einsatz`,
  },
  taken: { status: 409, message: 'Dieses Duell hat schon einen Gegner' },
  expired: { status: 410, message: 'Dieses Duell kann nicht mehr angenommen werden' },
  pair_conflict: { status: 409, message: 'Zwischen euch läuft schon ein Duell – spielt erst das' },
  not_allowed: { status: 409, message: 'Dieses Duell hat keinen Einsatz' },
  missing: { status: 404, message: 'Duell nicht gefunden' },
}

/**
 * Einsatz aus meiner Sicht. Ausgang: Sieger bekommt alles Eingezahlte, sonst
 * bekommt jeder seins zurück (wie `duel_stake_resolve` in der Datenbank).
 */
export function buildStakeView(
  duel: Pick<DuelRow, 'status' | 'deadline_at' | 'winner_id' | 'challenger_id' | 'opponent_id'> & StakeFields &
    Pick<DuelRow, 'stake_settled'>,
  role: DuelRole,
  mine: Pick<DuelPlayRow, 'started_at' | 'finished_at'> | null,
  nowMs: number,
  acceptBlockedReason: string | null = null,
  balance: number | null = null,
): DuelStakeView | null {
  const amount = duel.stake ?? 0
  if (amount <= 0) return null
  const iPaid = role === 'challenger' ? !!duel.challenger_paid : !!duel.opponent_paid
  const mustAccept = needsAccept(duel, role) && canPlay(duel, role, mine, nowMs)
  const paidCount = Number(!!duel.challenger_paid) + Number(!!duel.opponent_paid)

  let result: DuelStakeResult | null = null
  if (duel.status === 'finished' && duel.stake_settled && iPaid) {
    const me = role === 'challenger' ? duel.challenger_id : duel.opponent_id
    // Hat nur der Sieger gezahlt (kampflos, Gegner hat nie gesetzt), ist es eine Erstattung
    if (duel.winner_id && duel.winner_id === me) {
      result = paidCount > 1 ? { kind: 'won', coins: amount * paidCount } : { kind: 'refunded', coins: amount }
    }
    else if (duel.winner_id) result = { kind: 'lost', coins: amount }
    else result = { kind: 'refunded', coins: amount }
  }

  return {
    amount,
    pot: amount * 2,
    i_paid: iPaid,
    needs_accept: mustAccept,
    can_decline: mustAccept,
    accept_blocked_reason: mustAccept ? acceptBlockedReason : null,
    result,
    balance,
  }
}

// ── Bilanz ──────────────────────────────────────────────────────────────────
type FinishedDuel = Pick<DuelRow, 'challenger_id' | 'opponent_id' | 'end_kind' | 'winner_id' | 'finished_at'>

/** Ergebnis eines beendeten Duells aus Sicht einer Person; null = zählt nicht */
export function resultFor(d: FinishedDuel, userId: string): 'win' | 'loss' | 'draw' | null {
  if (d.challenger_id !== userId && d.opponent_id !== userId) return null
  if (d.end_kind === 'unclaimed' || !d.opponent_id) return null
  if (d.winner_id === userId) return 'win'
  if (d.winner_id) return 'loss'
  return d.end_kind === 'played' ? 'draw' : null
}

export function buildRecord(duels: FinishedDuel[], userId: string): DuelRecord {
  const r: DuelRecord = { wins: 0, losses: 0, draws: 0 }
  for (const d of duels) {
    const x = resultFor(d, userId)
    if (x === 'win') r.wins++
    else if (x === 'loss') r.losses++
    else if (x === 'draw') r.draws++
  }
  return r
}

/** „Zuletzt gespielt“: bis zu 10 Personen der letzten 30 Tage, neueste zuerst, mit Bilanz gegen sie */
export function buildRecent(
  duels: FinishedDuel[],
  userId: string,
  nowMs: number,
): Omit<DuelRecentOpponent, 'name' | 'open_duel_id' | 'accepts_challenges'>[] {
  const byOther = new Map<string, Omit<DuelRecentOpponent, 'name' | 'open_duel_id' | 'accepts_challenges'>>()
  const since = nowMs - DUEL_RECENT_DAYS * 86_400_000
  for (const d of duels) {
    const x = resultFor(d, userId)
    if (!x || !d.finished_at) continue
    const other = d.challenger_id === userId ? d.opponent_id : d.challenger_id
    if (!other) continue
    const entry = byOther.get(other) ?? { user_id: other, wins: 0, losses: 0, draws: 0, last_played_at: d.finished_at }
    if (x === 'win') entry.wins++
    else if (x === 'loss') entry.losses++
    else entry.draws++
    if (d.finished_at > entry.last_played_at) entry.last_played_at = d.finished_at
    byOther.set(other, entry)
  }
  return [...byOther.values()]
    .filter((e) => Date.parse(e.last_played_at) >= since)
    .sort((a, b) => b.last_played_at.localeCompare(a.last_played_at))
    .slice(0, DUEL_RECENT_MAX)
}

// ── PROJ-160: Gegner finden ─────────────────────────────────────────────────
export interface RandomCandidate {
  id: string
  level: number
}

/**
 * Reihenfolge für den Zufallsgegner: zuerst alle im Abstand von höchstens 3
 * Level (untereinander zufällig), danach die übrigen nach Abstand, bei gleichem
 * Abstand zufällig. Der Server nimmt den ersten, der nicht gesperrt ist.
 */
export function rankRandomCandidates(
  candidates: RandomCandidate[],
  myLevel: number,
  random: () => number = Math.random,
): RandomCandidate[] {
  const keyed = candidates.map((c) => {
    const distance = Math.abs(c.level - myLevel)
    return { c, bucket: distance <= DUEL_RANDOM_LEVEL_RANGE ? 0 : distance, tie: random() }
  })
  keyed.sort((a, b) => a.bucket - b.bucket || a.tie - b.tie)
  return keyed.map((k) => k.c)
}

/** Suche im angezeigten Namen: ohne Groß-/Kleinschreibung und Akzente */
export function normalizeSearch(text: string): string {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('de').trim()
}

export function matchesSearch(name: string, query: string): boolean {
  const q = normalizeSearch(query)
  return q === '' || normalizeSearch(name).includes(q)
}

/** „Gegner suchen“: zuletzt Aktive zuerst, dann alphabetisch */
export function sortOpponentOptions<T extends { name: string; recently_active: boolean }>(people: T[]): T[] {
  return [...people].sort(
    (a, b) => Number(b.recently_active) - Number(a.recently_active) || a.name.localeCompare(b.name, 'de'),
  )
}

// ── Push-Texte ──────────────────────────────────────────────────────────────
export function challengePushText(name: string, subjectCode: string | null): string {
  return subjectCode
    ? `${name} fordert dich in ${subjectCode} heraus – 24 h Zeit`
    : `${name} fordert dich zum Duell heraus – 24 h Zeit`
}

export function resultPushText(name: string): string {
  return `${name} hat gespielt – sieh dir das Ergebnis an`
}

/** PROJ-161: Gegner hat ein Duell mit Einsatz abgelehnt */
export function declinePushText(name: string): string {
  return `${name} hat abgelehnt – dein Einsatz ist zurück`
}

/** Push nur zwischen 7 und 21 Uhr (Berlin) */
export function isPushQuietHour(nowMs: number): boolean {
  const parts = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' }).formatToParts(
    new Date(nowMs),
  )
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? NaN)
  // Im Zweifel lieber still
  if (!Number.isFinite(hour)) return true
  return hour >= 21 || hour < 7
}
