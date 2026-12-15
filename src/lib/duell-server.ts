/**
 * PROJ-159: Duell – Datenbank-Seite (nur Server).
 *
 * `duels` und `duel_plays` sind nur mit dem Service-Schlüssel erreichbar (RLS
 * ohne Richtlinie). Jede Schnittstelle prüft vorher selbst, ob die angemeldete
 * Person an einem Duell teilnimmt, und gibt über `buildDuelView` nur das
 * Erlaubte heraus.
 *
 * Spielstände ändern sich nur über `mutatePlay` (Versionsprüfung wie beim
 * Rundenzettel), Abrechnungen nur über die Datenbank-Funktion `duel_settle`.
 */
import { randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getLockedQuestionIds } from '@/lib/answer-key'
import { duelName, type NameFields } from '@/lib/display-name'
import { fetchAllRows } from '@/lib/fetch-all-rows'
import { getBerlinDateStr, isRuleError, shuffle, type RuleError } from '@/lib/quiz-round-rules'
import { getLevelFromXp } from '@/lib/xp-utils'
import { toSlipSources, type PoolQuestion } from '@/lib/quiz-round-server'
import {
  DUEL_NO_REWARD_RULES,
  DUEL_QUESTION_COUNT,
  DUEL_RANDOM_ACTIVE_DAYS,
  DUEL_RANDOM_PAIR_PER_DAY,
  DUEL_REWARD_RULES,
  DUEL_STAKE_HOLD_MAX,
  DUEL_STAKE_PAIR_PER_DAY,
  STAKE_PAY_ERRORS,
  type DuelEndKind,
  DUEL_SEEN_DAYS,
  completePlay,
  dueAction,
  rankRandomCandidates,
  type DuelFrozenQuestion,
  type DuelPlayRow,
  type DuelPlayState,
  type DuelRow,
} from '@/lib/duell'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any>

export const DUEL_COLS =
  'id, department_id, subject_id, challenger_id, opponent_id, invite_code, questions, status, end_kind, winner_id, created_at, open_at, deadline_at, accepted_at, finished_at, match_kind, stake, challenger_paid, opponent_paid, stake_settled'
export const PLAY_COLS =
  'duel_id, user_id, role, answers, current_index, served_at, started_at, finished_at, points, version, outcome, reward_status, reward_day, xp_awarded, coins_awarded, result_seen_at'

export type DuelLoadError = { status: 400 | 402 | 403 | 404 | 409 | 410 | 429 | 500; message: string }

export function isDuelLoadError(x: unknown): x is DuelLoadError {
  return typeof x === 'object' && x !== null && 'status' in x && 'message' in x
}

// ── Laden ───────────────────────────────────────────────────────────────────
export async function loadDuel(service: AnyClient, duelId: string): Promise<DuelRow | null | DuelLoadError> {
  const { data, error } = await service.from('duels').select(DUEL_COLS).eq('id', duelId).maybeSingle()
  if (error) {
    console.error('[duell] load:', error)
    return { status: 500, message: 'Duell konnte nicht geladen werden' }
  }
  return (data as DuelRow | null) ?? null
}

export async function loadPlays(service: AnyClient, duelIds: string[]): Promise<DuelPlayRow[] | DuelLoadError> {
  if (duelIds.length === 0) return []
  const { data, error } = await service.from('duel_plays').select(PLAY_COLS).in('duel_id', duelIds).limit(2 * duelIds.length)
  if (error) {
    console.error('[duell] load plays:', error)
    return { status: 500, message: 'Duell konnte nicht geladen werden' }
  }
  return (data ?? []) as DuelPlayRow[]
}

/** Duell + beide Runden, nur für Teilnehmer (sonst 404, damit fremde IDs nichts verraten) */
export async function loadParticipation(
  service: AnyClient,
  duelId: string,
  userId: string,
): Promise<{ duel: DuelRow; plays: DuelPlayRow[] } | DuelLoadError> {
  const duel = await loadDuel(service, duelId)
  if (isDuelLoadError(duel)) return duel
  if (!duel || (duel.challenger_id !== userId && duel.opponent_id !== userId)) {
    return { status: 404, message: 'Duell nicht gefunden' }
  }
  const plays = await loadPlays(service, [duel.id])
  if (isDuelLoadError(plays)) return plays
  return { duel, plays }
}

// ── Spieler ─────────────────────────────────────────────────────────────────
export interface PlayerProfile extends NameFields {
  id: string
  department_id: string | null
  leaderboard_opt_out?: boolean | null
  total_xp?: number | null
  last_session_date?: string | null
  /** PROJ-160: „Andere dürfen mich herausfordern“ (fehlt = an) */
  duel_challenges_allowed?: boolean | null
  /** PROJ-161: nur für Prüfungen auf dem Server, nie an den Browser */
  coin_balance?: number | null
}

export const PLAYER_COLS =
  'id, department_id, display_name, pseudonym, show_real_name, role, leaderboard_opt_out, total_xp, last_session_date, duel_challenges_allowed, coin_balance'

/** Darf man diese Person herausfordern? (Standard an) */
export function acceptsChallenges(p: Pick<PlayerProfile, 'duel_challenges_allowed'> | undefined | null): boolean {
  return !!p && p.duel_challenges_allowed !== false
}

export async function loadProfiles(service: AnyClient, ids: string[]): Promise<Map<string, PlayerProfile>> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (unique.length === 0) return new Map()
  const { data, error } = await service
    .from('profiles')
    .select(PLAYER_COLS)
    .in('id', unique)
    .limit(unique.length)
  if (error) console.error('[duell] profiles:', error)
  return new Map(((data ?? []) as PlayerProfile[]).map((p) => [p.id, p]))
}

/** Namen wie in der Rangliste; Ranglisten-Opt-out immer als Pseudonym */
export async function loadNames(service: AnyClient, ids: string[]): Promise<Map<string, string>> {
  const profiles = await loadProfiles(service, ids)
  const names = new Map<string, string>()
  for (const [id, p] of profiles) names.set(id, duelName(p))
  return names
}

/**
 * Gesperrte Konten (Supabase-Auth `banned_until` in der Zukunft). Fehler beim
 * Nachsehen gelten als „nicht gesperrt“, damit ein Ausfall kein Duell beendet.
 */
export async function loadBannedIds(service: AnyClient, ids: string[], nowMs: number = Date.now()): Promise<Set<string>> {
  const unique = [...new Set(ids.filter(Boolean))]
  const banned = new Set<string>()
  const admin = (service as { auth?: { admin?: { getUserById?: (id: string) => Promise<unknown> } } }).auth?.admin
  if (unique.length === 0 || typeof admin?.getUserById !== 'function') return banned
  await Promise.all(
    unique.map(async (id) => {
      try {
        const res = (await admin.getUserById!(id)) as { data?: { user?: { banned_until?: string | null } | null } }
        const until = res?.data?.user?.banned_until
        if (until && Date.parse(until) > nowMs) banned.add(id)
      } catch (err) {
        console.error('[duell] banned lookup:', err)
      }
    }),
  )
  return banned
}

export interface SubjectInfo {
  id: string
  code: string
  name: string
}

export async function loadSubjects(service: AnyClient, ids: (string | null)[]): Promise<Map<string, SubjectInfo>> {
  const unique = [...new Set(ids.filter((x): x is string => !!x))]
  if (unique.length === 0) return new Map()
  const { data, error } = await service.from('subjects').select('id, code, name').in('id', unique).limit(unique.length)
  if (error) console.error('[duell] subjects:', error)
  return new Map(((data ?? []) as SubjectInfo[]).map((s) => [s.id, s]))
}

// ── Spielstand ändern ───────────────────────────────────────────────────────
type PlayMutation<R> = (play: DuelPlayRow) => { play: DuelPlayState; response: R; changed: boolean } | RuleError

/**
 * Regel auf die Runde anwenden und nur speichern, wenn die Version noch stimmt.
 * Doppelt gesendete oder gleichzeitige Anfragen bleiben so harmlos.
 */
export async function mutatePlay<R>(
  service: AnyClient,
  duelId: string,
  userId: string,
  fn: PlayMutation<R>,
): Promise<{ response: R; play: DuelPlayState } | RuleError | DuelLoadError> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await service
      .from('duel_plays')
      .select(PLAY_COLS)
      .eq('duel_id', duelId)
      .eq('user_id', userId)
      .maybeSingle()
    if (error) {
      console.error('[duell] load play:', error)
      return { status: 500, message: 'Runde konnte nicht geladen werden' }
    }
    if (!data) return { status: 404, message: 'Runde nicht gefunden' }
    const row = data as DuelPlayRow
    const out = fn(row)
    if (isRuleError(out)) return out
    if (!out.changed) return { response: out.response, play: out.play }
    const { data: saved, error: saveError } = await service
      .from('duel_plays')
      .update({
        answers: out.play.answers,
        current_index: out.play.current_index,
        served_at: out.play.served_at,
        started_at: out.play.started_at,
        finished_at: out.play.finished_at,
        points: out.play.points,
        version: row.version + 1,
      })
      .eq('duel_id', duelId)
      .eq('user_id', userId)
      .eq('version', row.version)
      .select('duel_id')
    if (saveError) {
      console.error('[duell] save play:', saveError)
      return { status: 500, message: 'Runde konnte nicht gespeichert werden' }
    }
    if (saved && saved.length === 1) return { response: out.response, play: out.play }
    // Jemand anderes war schneller → neu lesen
  }
  return { status: 500, message: 'Runde ist gerade beschäftigt, bitte noch einmal versuchen' }
}

// ── Abrechnen ───────────────────────────────────────────────────────────────
export type SettleResult = 'none' | 'settled' | 'discarded' | 'error'

/** Postgres meldet „deadlock detected“, wenn zwei Abrechnungen sich kreuzen */
const DEADLOCK = '40P01'

/**
 * `duel_settle` aufrufen. Kreuzen sich zwei Abrechnungen (A→B und B→A
 * gleichzeitig), bricht Postgres eine davon mit einem Deadlock ab; sie wird
 * dann kurz danach wiederholt, damit das Ergebnis sofort da ist (BUG-3).
 */
async function callSettle(
  service: AnyClient,
  duelId: string,
  end: DuelEndKind,
  rules: typeof DUEL_REWARD_RULES | typeof DUEL_NO_REWARD_RULES,
): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await service.rpc('duel_settle', { p_duel_id: duelId, p_end_kind: end, p_rules: rules })
    if (!error) return true
    if ((error as { code?: string }).code !== DEADLOCK || attempt === 2) {
      console.error('[duell] settle:', error)
      return false
    }
    await new Promise((r) => setTimeout(r, 50 + Math.floor(Math.random() * 100)))
  }
  return false
}

/**
 * Die Lernsitzung eines Duells entsteht erst bei der Abrechnung. Damit die XP
 * in Woche und Monat der Rangliste zählen, in der wirklich gespielt wurde, bekommt
 * sie als Zeitpunkt das Ende der eigenen Runde (BUG-7).
 */
async function backdateSessions(service: AnyClient, duelId: string): Promise<void> {
  const { data, error } = await service
    .from('duel_plays')
    .select('session_id, finished_at')
    .eq('duel_id', duelId)
    .limit(2)
  if (error) {
    console.error('[duell] sessions:', error)
    return
  }
  for (const p of (data ?? []) as { session_id: string | null; finished_at: string | null }[]) {
    if (!p.session_id || !p.finished_at) continue
    const { error: updateError } = await service
      .from('quiz_sessions')
      .update({ completed_at: p.finished_at })
      .eq('id', p.session_id)
    if (updateError) console.error('[duell] session time:', updateError)
  }
}

/**
 * Fälliges erledigen: Frist vorbei, Gegner fertig, Gegner gesperrt oder
 * Herausforderer nie fertig geworden. `banned` = schon bekannte gesperrte
 * Konten (sonst wird hier nachgesehen).
 */
export async function settleDuel(
  service: AnyClient,
  duel: DuelRow,
  plays: DuelPlayRow[],
  nowMs: number,
  banned?: Set<string>,
): Promise<SettleResult> {
  const opponentPlay = plays.find((p) => p.duel_id === duel.id && p.role === 'opponent') ?? null

  // Gegner gesperrt, solange das Duell auf ihn wartet: kampfloser Sieg ohne Belohnung (BUG-2)
  if (needsBanCheck(duel, opponentPlay)) {
    const opponentId = duel.opponent_id as string
    const known = banned ?? (await loadBannedIds(service, [opponentId], nowMs))
    if (known.has(opponentId)) {
      if (!(await callSettle(service, duel.id, 'walkover', DUEL_NO_REWARD_RULES))) return 'error'
      await backdateSessions(service, duel.id)
      return 'settled'
    }
  }

  const action = dueAction(duel, opponentPlay, nowMs)
  if (action.kind === 'none') return 'none'

  if (action.kind === 'discard') {
    const { error } = await service.from('duels').delete().eq('id', duel.id).eq('status', 'preparing')
    if (error) {
      console.error('[duell] discard:', error)
      return 'error'
    }
    return 'discarded'
  }

  if (action.forceOpponent && duel.opponent_id) {
    const forced = await mutatePlay(service, duel.id, duel.opponent_id, (play) => {
      const out = completePlay(play, duel.questions.length, nowMs, { force: true })
      return isRuleError(out) ? out : { ...out, response: null }
    })
    if (isRuleError(forced) || isDuelLoadError(forced)) {
      console.error('[duell] force finish:', forced)
      return 'error'
    }
  }

  if (!(await callSettle(service, duel.id, action.end, DUEL_REWARD_RULES))) return 'error'
  await backdateSessions(service, duel.id)
  return 'settled'
}

/** Muss nachgesehen werden, ob der Gegner gesperrt ist? (offen, Gegner eingetragen, noch nicht fertig) */
function needsBanCheck(duel: DuelRow, opponentPlay: DuelPlayRow | null): boolean {
  return duel.status === 'open' && !!duel.opponent_id && !opponentPlay?.finished_at
}

/** Alle laufenden Duelle einer Person prüfen (beim Öffnen von Übersicht und Duell) */
export async function settleDueForUser(service: AnyClient, userId: string, nowMs: number): Promise<number> {
  const { data, error } = await service
    .from('duels')
    .select(DUEL_COLS)
    .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
    .neq('status', 'finished')
    .limit(50)
  if (error) {
    console.error('[duell] due for user:', error)
    return 0
  }
  return settleMany(service, (data ?? []) as DuelRow[], nowMs)
}

/** Nächtlicher Lauf: alle laufenden Duelle prüfen */
export async function settleAllDue(service: AnyClient, nowMs: number): Promise<{ checked: number; changed: number }> {
  const { rows, error } = await fetchAllRows<DuelRow>('duels due', (from, to) =>
    service.from('duels').select(DUEL_COLS).neq('status', 'finished').order('created_at').range(from, to),
  )
  if (error) console.error('[duell] due all:', error)
  return { checked: rows.length, changed: await settleMany(service, rows, nowMs) }
}

async function settleMany(service: AnyClient, duels: DuelRow[], nowMs: number): Promise<number> {
  if (duels.length === 0) return 0
  const plays = await loadPlays(service, duels.map((d) => d.id))
  if (isDuelLoadError(plays)) return 0
  // Gesperrte Gegner einmal für alle nachsehen statt je Duell
  const toCheck = duels.filter((d) =>
    needsBanCheck(d, plays.find((p) => p.duel_id === d.id && p.role === 'opponent') ?? null),
  )
  const banned = await loadBannedIds(service, toCheck.map((d) => d.opponent_id as string), nowMs)
  let changed = 0
  for (const d of duels) {
    const r = await settleDuel(service, d, plays, nowMs, banned)
    if (r === 'settled' || r === 'discarded') changed++
  }
  return changed
}

// ── Fragen auswählen ────────────────────────────────────────────────────────
const FULL_COLS = 'id, question_text, explanation, difficulty, answer_options ( id, option_text, display_order )'

/** Freigegebene Fragen-IDs eines Fachs, sichtbar für diese Person (wie im normalen Quiz) */
export async function subjectQuestionIds(
  supabase: AnyClient,
  subjectId: string,
  lockedIds?: Set<string>,
): Promise<string[] | null> {
  const { rows, error } = await fetchAllRows<{ id: string }>('duel pool', (from, to) =>
    supabase
      .from('questions')
      .select('id, question_subjects!inner(subject_id)')
      .eq('is_active', true)
      .eq('question_subjects.subject_id', subjectId)
      .order('id')
      .range(from, to),
  )
  if (error) return null
  const locked = lockedIds ?? (await getLockedQuestionIds())
  return rows.map((r) => r.id).filter((id) => !locked.has(id))
}

/**
 * 5 Fragen für ein Duell, eingefroren mit Lösung. Fragen, die der Herausforderer
 * in den letzten 7 Tagen gesehen hat, kommen nur dran, wenn es nicht anders geht.
 * `null` = zu wenige Fragen.
 */
export async function pickDuelQuestions(
  supabase: AnyClient,
  service: AnyClient,
  userId: string,
  subjectId: string,
): Promise<DuelFrozenQuestion[] | null> {
  const ids = await subjectQuestionIds(supabase, subjectId)
  if (!ids || ids.length < DUEL_QUESTION_COUNT) return null

  const since = new Date(Date.now() - DUEL_SEEN_DAYS * 86_400_000).toISOString()
  const { data: seenRows, error: seenError } = await service
    .from('quiz_answers')
    .select('question_id')
    .eq('user_id', userId)
    .gte('answered_at', since)
    .limit(5000)
  if (seenError) console.error('[duell] seen questions:', seenError)
  const seen = new Set(((seenRows ?? []) as { question_id: string }[]).map((r) => r.question_id))
  const ordered = [...shuffle(ids.filter((id) => !seen.has(id))), ...shuffle(ids.filter((id) => seen.has(id)))]

  // Ein paar mehr holen: Fragen ohne genau eine richtige Antwort fallen heraus
  const picked: DuelFrozenQuestion[] = []
  for (let offset = 0; offset < ordered.length && picked.length < DUEL_QUESTION_COUNT; offset += 15) {
    const chunk = ordered.slice(offset, offset + 15)
    const { data, error } = await supabase.from('questions').select(FULL_COLS).in('id', chunk).eq('is_active', true)
    if (error) {
      console.error('[duell] questions:', error)
      return null
    }
    const byId = new Map(((data ?? []) as unknown as PoolQuestion[]).map((q) => [q.id, q]))
    const sources = await toSlipSources(chunk.map((id) => byId.get(id)).filter((q): q is PoolQuestion => !!q))
    for (const s of sources) {
      if (picked.length >= DUEL_QUESTION_COUNT) break
      picked.push({
        question_id: s.id,
        question_text: s.question_text,
        difficulty: s.difficulty,
        explanation: s.explanation,
        options: s.options,
        correct_option_id: s.correct_option_id,
      })
    }
  }
  return picked.length === DUEL_QUESTION_COUNT ? picked : null
}

// ── PROJ-160: Gegner finden ─────────────────────────────────────────────────

/**
 * Darf `userId` diese Person direkt herausfordern? Jede Person im eigenen
 * Bereich, die Azubi ist, nicht gesperrt ist und Duelle erlaubt. Gilt für alle
 * direkten Wege (Revanche, Zuletzt gespielt, Rangliste, Gegner suchen).
 * `null` = erlaubt, sonst der Fehler.
 */
export async function checkDirectOpponent(
  service: AnyClient,
  userId: string,
  departmentId: string,
  opponentId: string,
): Promise<DuelLoadError | null> {
  if (opponentId === userId) return { status: 400, message: 'Du kannst dich nicht selbst herausfordern' }
  const opponent = (await loadProfiles(service, [opponentId])).get(opponentId)
  if (!opponent || opponent.role !== 'student') {
    return { status: 404, message: 'Diese Person kann nicht herausgefordert werden' }
  }
  if (opponent.department_id !== departmentId) {
    return { status: 403, message: 'Diese Person ist in einem anderen Bereich' }
  }
  if (!acceptsChallenges(opponent)) return { status: 403, message: 'Diese Person nimmt gerade keine Duelle an' }
  if ((await loadBannedIds(service, [opponentId])).has(opponentId)) {
    return { status: 404, message: 'Diese Person kann nicht herausgefordert werden' }
  }
  return null
}

/**
 * Laufende Duelle, die `userId` gegen andere gestartet hat: Gegner → Duell.
 * Grundlage für „Wartet“ (Rangliste, Gegner suchen, Zuletzt gespielt).
 */
export async function runningAgainst(service: AnyClient, userId: string): Promise<Map<string, string>> {
  const { data, error } = await service
    .from('duels')
    .select('id, opponent_id')
    .eq('challenger_id', userId)
    .neq('status', 'finished')
    .limit(100)
  if (error) console.error('[duell] running against:', error)
  const map = new Map<string, string>()
  for (const d of (data ?? []) as { id: string; opponent_id: string | null }[]) {
    if (d.opponent_id) map.set(d.opponent_id, d.id)
  }
  return map
}

/**
 * Azubis des Bereichs, die man herausfordern darf (ohne mich, ohne Lehrkräfte,
 * ohne „Duelle aus“). Gesperrte Konten prüft der Aufrufer nur für die, die er
 * wirklich zeigt oder wählt (das kostet je Person eine Abfrage).
 */
export async function loadChallengeablePeople(
  service: AnyClient,
  userId: string,
  departmentId: string,
  { activeSince }: { activeSince?: string } = {},
): Promise<PlayerProfile[] | null> {
  let query = service
    .from('profiles')
    .select(PLAYER_COLS)
    .eq('department_id', departmentId)
    .eq('role', 'student')
    .neq('id', userId)
  if (activeSince) query = query.gte('last_session_date', activeSince)
  const { data, error } = await query.limit(2000)
  if (error) {
    console.error('[duell] challengeable:', error)
    return null
  }
  return ((data ?? []) as PlayerProfile[]).filter(acceptsChallenges)
}

/**
 * Zufallsgegner (PROJ-160): im eigenen Bereich, in den letzten 14 Tagen
 * gespielt, Duelle erlaubt, nicht gesperrt, kein laufendes Duell von mir gegen
 * ihn, heute noch keine 2 Duelle mit mir. Möglichst nah am eigenen Level.
 * `null` = niemand frei, `undefined` = Fehler.
 */
export async function findRandomOpponent(
  service: AnyClient,
  userId: string,
  departmentId: string,
  myLevel: number,
  nowMs: number,
  random: () => number = Math.random,
  /** PROJ-161: nur Personen, die den Einsatz zahlen können */
  minCoins = 0,
): Promise<PlayerProfile | null | undefined> {
  const all = await loadChallengeablePeople(service, userId, departmentId, {
    activeSince: getBerlinDateStr(-DUEL_RANDOM_ACTIVE_DAYS, nowMs),
  })
  if (!all) return undefined
  let people = minCoins > 0 ? all.filter((p) => (p.coin_balance ?? 0) >= minCoins) : all
  if (minCoins > 0 && people.length > 0) {
    // … und deren festgehaltene Einsätze die Grenze nicht sprengen (sonst nur „Ablehnen“)
    const held = await loadHeldByUser(service, departmentId)
    if (!held) return undefined
    people = people.filter((p) => (held.get(p.id) ?? 0) + minCoins <= DUEL_STAKE_HOLD_MAX)
  }
  if (people.length === 0) return null

  const running = await runningAgainst(service, userId)

  // Duelle mit mir, die heute (Berliner Tag) angelegt wurden, je Person
  const { data: recent, error } = await service
    .from('duels')
    .select('challenger_id, opponent_id, created_at')
    .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
    .gte('created_at', new Date(nowMs - 2 * 86_400_000).toISOString())
    .limit(200)
  if (error) {
    console.error('[duell] random today:', error)
    return undefined
  }
  const today = getBerlinDateStr(0, nowMs)
  const todayCount = new Map<string, number>()
  for (const d of (recent ?? []) as { challenger_id: string; opponent_id: string | null; created_at: string }[]) {
    const other = d.challenger_id === userId ? d.opponent_id : d.challenger_id
    if (!other || getBerlinDateStr(0, Date.parse(d.created_at)) !== today) continue
    todayCount.set(other, (todayCount.get(other) ?? 0) + 1)
  }

  const free = people.filter((p) => !running.has(p.id) && (todayCount.get(p.id) ?? 0) < DUEL_RANDOM_PAIR_PER_DAY)
  const byId = new Map(free.map((p) => [p.id, p]))
  const ranked = rankRandomCandidates(
    free.map((p) => ({ id: p.id, level: getLevelFromXp(p.total_xp ?? 0) })),
    myLevel,
    random,
  )
  // Gesperrte in kleinen Gruppen nachsehen, bis jemand frei ist
  for (let i = 0; i < ranked.length; i += 5) {
    const group = ranked.slice(i, i + 5).map((c) => c.id)
    const banned = await loadBannedIds(service, group, nowMs)
    const hit = group.find((id) => !banned.has(id))
    if (hit) return byId.get(hit) ?? null
  }
  return null
}

export type AcceptResult = 'accepted' | 'taken' | 'pair_conflict' | 'error'

/**
 * Ein Duell ohne Gegner annehmen (Einladungslink oder offene Herausforderung).
 * Nur die erste Annahme gilt: der Gegner wird nur gesetzt, solange noch keiner
 * eingetragen ist und die Frist läuft.
 */
export async function acceptDuel(
  service: AnyClient,
  duelId: string,
  userId: string,
  nowMs: number,
  { onlyOpenChallenge = false }: { onlyOpenChallenge?: boolean } = {},
): Promise<AcceptResult> {
  const now = new Date(nowMs).toISOString()
  let query = service
    .from('duels')
    .update({ opponent_id: userId, accepted_at: now })
    .eq('id', duelId)
    .eq('status', 'open')
    .is('opponent_id', null)
    .neq('challenger_id', userId)
    .gt('deadline_at', now)
  if (onlyOpenChallenge) query = query.eq('match_kind', 'open')
  const { data, error } = await query.select('id')
  if (error) {
    if (error.code === '23505') return 'pair_conflict'
    console.error('[duell] accept:', error)
    return 'error'
  }
  if (!data || data.length !== 1) return 'taken'

  const { error: playError } = await service
    .from('duel_plays')
    .upsert({ duel_id: duelId, user_id: userId, role: 'opponent' }, { onConflict: 'duel_id,user_id', ignoreDuplicates: true })
  if (playError) {
    console.error('[duell] accept play:', playError)
    // Annahme zurücknehmen, damit das Duell nicht ins Leere zeigt
    await service.from('duels').update({ opponent_id: null, accepted_at: null }).eq('id', duelId).eq('opponent_id', userId)
    return 'error'
  }
  return 'accepted'
}

/** So viele offene Herausforderungen zeigt die Liste höchstens */
export const OPEN_CHALLENGES_MAX = 50

export interface OpenChallenge {
  id: string
  subject_id: string | null
  deadline_at: string | null
  stake: number
  challenger: PlayerProfile
}

/**
 * Offene Herausforderungen anderer im Bereich, die man jetzt annehmen kann,
 * bald ablaufende zuerst. Liste und Zahl auf „Heute“ nutzen dieselbe Funktion.
 * Es fehlen: Herausforderer, die nicht (mehr) Azubi im Bereich oder gesperrt
 * sind, und solche, deren Duell gegen mich schon läuft (Annehmen ginge nicht).
 * `null` = Fehler.
 */
export async function loadOpenChallenges(
  service: AnyClient,
  departmentId: string,
  userId: string,
  nowMs: number,
): Promise<OpenChallenge[] | null> {
  const [open, against] = await Promise.all([
    service
      .from('duels')
      .select('id, challenger_id, subject_id, deadline_at, stake')
      .eq('department_id', departmentId)
      .eq('match_kind', 'open')
      .eq('status', 'open')
      .is('opponent_id', null)
      .neq('challenger_id', userId)
      .gt('deadline_at', new Date(nowMs).toISOString())
      .order('deadline_at', { ascending: true })
      .limit(OPEN_CHALLENGES_MAX),
    service.from('duels').select('challenger_id').eq('opponent_id', userId).neq('status', 'finished').limit(100),
  ])
  if (open.error || against.error) {
    console.error('[duell] open challenges:', open.error ?? against.error)
    return null
  }
  const busy = new Set(((against.data ?? []) as { challenger_id: string }[]).map((d) => d.challenger_id))
  const rows = ((open.data ?? []) as (Omit<OpenChallenge, 'challenger'> & { challenger_id: string })[]).filter(
    (r) => !busy.has(r.challenger_id),
  )
  const ids = rows.map((r) => r.challenger_id)
  const [profiles, banned] = await Promise.all([loadProfiles(service, ids), loadBannedIds(service, ids, nowMs)])
  return rows.flatMap((r) => {
    const p = profiles.get(r.challenger_id)
    if (!p || p.role !== 'student' || p.department_id !== departmentId || banned.has(p.id)) return []
    return [{ id: r.id, subject_id: r.subject_id, deadline_at: r.deadline_at, stake: r.stake ?? 0, challenger: p }]
  })
}

export function newInviteCode(): string {
  return randomBytes(12).toString('base64url')
}

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────

/** Münzstand und schon festgehaltene Einsätze einer Person. `null` = Fehler. */
export async function loadStakeFunds(
  service: AnyClient,
  userId: string,
): Promise<{ balance: number; held: number } | null> {
  const [profile, asChallenger, asOpponent] = await Promise.all([
    service.from('profiles').select('coin_balance').eq('id', userId).maybeSingle(),
    service
      .from('duels')
      .select('stake')
      .eq('challenger_id', userId)
      .eq('challenger_paid', true)
      .eq('stake_settled', false)
      .gt('stake', 0)
      .limit(100),
    service
      .from('duels')
      .select('stake')
      .eq('opponent_id', userId)
      .eq('opponent_paid', true)
      .eq('stake_settled', false)
      .gt('stake', 0)
      .limit(100),
  ])
  const error = profile.error ?? asChallenger.error ?? asOpponent.error
  if (error) {
    console.error('[duell] stake funds:', error)
    return null
  }
  const sum = (rows: unknown) => ((rows ?? []) as { stake: number }[]).reduce((s, r) => s + (r.stake ?? 0), 0)
  return {
    balance: ((profile.data as { coin_balance?: number } | null)?.coin_balance ?? 0) as number,
    held: sum(asChallenger.data) + sum(asOpponent.data),
  }
}

export type StakePayResult = 'paid' | 'already' | keyof typeof STAKE_PAY_ERRORS | 'error'

/**
 * Einsatz zahlen (Datenbank-Funktion `duel_stake_pay`, ein Schritt): Münzstand,
 * höchstens 100 festgehalten, höchstens 2 Einsatz-Duelle je Paar und Tag. Hat
 * das Duell noch keinen Gegner (Link, offene Herausforderung), nimmt die Person
 * es damit zugleich an.
 */
export async function payStake(
  service: AnyClient,
  duelId: string,
  userId: string,
  { onlyOpenChallenge = false }: { onlyOpenChallenge?: boolean } = {},
): Promise<StakePayResult> {
  const { data, error } = await service.rpc('duel_stake_pay', {
    p_duel_id: duelId,
    p_user_id: userId,
    p_hold_max: DUEL_STAKE_HOLD_MAX,
    p_pair_per_day: DUEL_STAKE_PAIR_PER_DAY,
    p_only_open: onlyOpenChallenge,
  })
  if (error) {
    console.error('[duell] stake pay:', error)
    return 'error'
  }
  const result = String(data)
  if (result === 'paid' || result === 'already' || result in STAKE_PAY_ERRORS) return result as StakePayResult
  console.error('[duell] stake pay: unbekanntes Ergebnis', result)
  return 'error'
}

/** Fehler zum Zahl-Ergebnis (`null` bei paid/already); `word` = Währung des Bereichs */
export function stakePayError(result: StakePayResult, word = 'Münzen'): DuelLoadError | null {
  if (result === 'paid' || result === 'already') return null
  if (result === 'error') return { status: 500, message: 'Einsatz konnte nicht gebucht werden' }
  const e = STAKE_PAY_ERRORS[result]
  return { status: e.status, message: e.message.replaceAll('Münzen', word) }
}

/** Ein heutiges Einsatz-Duell von mir: mit wem (für die Paar-Grenze) */
export interface StakePairRow {
  id: string
  other: string | null
}

/**
 * Meine heutigen Einsatz-Duelle (Berliner Tag), gezählt wie `duel_stake_pay`:
 * Herausforderer hat gezahlt, nicht abgelehnt oder unangenommen verfallen.
 * `null` bei Fehler (dann prüft nur die Datenbank beim Zahlen).
 */
export async function loadStakePairsToday(
  service: AnyClient,
  userId: string,
  nowMs: number,
): Promise<StakePairRow[] | null> {
  const { data, error } = await service
    .from('duels')
    .select('id, challenger_id, opponent_id, created_at, end_kind')
    .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
    .gt('stake', 0)
    .eq('challenger_paid', true)
    .gte('created_at', new Date(nowMs - 2 * 86_400_000).toISOString())
    .limit(200)
  if (error) {
    console.error('[duell] stake pairs:', error)
    return null
  }
  const today = getBerlinDateStr(0, nowMs)
  return (
    (data ?? []) as {
      id: string
      challenger_id: string
      opponent_id: string | null
      created_at: string
      end_kind: string | null
    }[]
  )
    .filter((d) => getBerlinDateStr(0, Date.parse(d.created_at)) === today)
    .filter((d) => d.end_kind !== 'declined' && d.end_kind !== 'unclaimed')
    .map((d) => ({ id: d.id, other: d.challenger_id === userId ? d.opponent_id : d.challenger_id }))
}

/** Wie viele Einsatz-Duelle heute schon mit `otherId` – ohne das Duell `duelId` selbst */
export function stakePairCount(rows: StakePairRow[] | null, otherId: string | null, duelId: string): number {
  if (!rows || !otherId) return 0
  return rows.filter((r) => r.id !== duelId && r.other === otherId).length
}

/**
 * Festgehaltene Einsätze je Person im Bereich (für den Zufallsgegner, BUG-4).
 * `null` bei Fehler.
 */
async function loadHeldByUser(service: AnyClient, departmentId: string): Promise<Map<string, number> | null> {
  const { data, error } = await service
    .from('duels')
    .select('stake, challenger_id, opponent_id, challenger_paid, opponent_paid')
    .eq('department_id', departmentId)
    .eq('stake_settled', false)
    .gt('stake', 0)
    .limit(1000)
  if (error) {
    console.error('[duell] held by user:', error)
    return null
  }
  const held = new Map<string, number>()
  for (const d of (data ?? []) as {
    stake: number
    challenger_id: string
    opponent_id: string | null
    challenger_paid: boolean
    opponent_paid: boolean
  }[]) {
    if (d.challenger_paid) held.set(d.challenger_id, (held.get(d.challenger_id) ?? 0) + d.stake)
    if (d.opponent_paid && d.opponent_id) held.set(d.opponent_id, (held.get(d.opponent_id) ?? 0) + d.stake)
  }
  return held
}

/**
 * Duell mit Einsatz ablehnen (nur Gegner, bevor er gezahlt hat): Abrechnung
 * „declined“ – kein Sieger, Herausforderer bekommt Einsatz und Rundenlohn.
 */
export async function declineDuel(service: AnyClient, duelId: string): Promise<boolean> {
  if (!(await callSettle(service, duelId, 'declined', DUEL_REWARD_RULES))) return false
  await backdateSessions(service, duelId)
  return true
}
