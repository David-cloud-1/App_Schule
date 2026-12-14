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
import { shownName, type NameFields } from '@/lib/display-name'
import { fetchAllRows } from '@/lib/fetch-all-rows'
import { isRuleError, shuffle, type RuleError } from '@/lib/quiz-round-rules'
import { toSlipSources, type PoolQuestion } from '@/lib/quiz-round-server'
import {
  DUEL_QUESTION_COUNT,
  DUEL_REWARD_RULES,
  DUEL_SEEN_DAYS,
  completePlay,
  dueAction,
  type DuelFrozenQuestion,
  type DuelPlayRow,
  type DuelPlayState,
  type DuelRow,
} from '@/lib/duell'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any>

export const DUEL_COLS =
  'id, department_id, subject_id, challenger_id, opponent_id, invite_code, questions, status, end_kind, winner_id, created_at, open_at, deadline_at, accepted_at, finished_at'
export const PLAY_COLS =
  'duel_id, user_id, role, answers, current_index, served_at, started_at, finished_at, points, version, outcome, reward_status, reward_day, xp_awarded, coins_awarded, result_seen_at'

export type DuelLoadError = { status: 400 | 403 | 404 | 409 | 410 | 500; message: string }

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
}

export async function loadProfiles(service: AnyClient, ids: string[]): Promise<Map<string, PlayerProfile>> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (unique.length === 0) return new Map()
  const { data, error } = await service
    .from('profiles')
    .select('id, department_id, display_name, pseudonym, show_real_name, role')
    .in('id', unique)
    .limit(unique.length)
  if (error) console.error('[duell] profiles:', error)
  return new Map(((data ?? []) as PlayerProfile[]).map((p) => [p.id, p]))
}

/** Namen wie in der Rangliste (Pseudonym oder erlaubter Klarname) */
export async function loadNames(service: AnyClient, ids: string[]): Promise<Map<string, string>> {
  const profiles = await loadProfiles(service, ids)
  const names = new Map<string, string>()
  for (const [id, p] of profiles) names.set(id, shownName(p) ?? 'Unbekannt')
  return names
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

/** Fälliges erledigen: Frist vorbei, Gegner fertig oder Herausforderer nie fertig geworden. */
export async function settleDuel(
  service: AnyClient,
  duel: DuelRow,
  plays: DuelPlayRow[],
  nowMs: number,
): Promise<SettleResult> {
  const opponentPlay = plays.find((p) => p.duel_id === duel.id && p.role === 'opponent') ?? null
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

  const { error } = await service.rpc('duel_settle', {
    p_duel_id: duel.id,
    p_end_kind: action.end,
    p_rules: DUEL_REWARD_RULES,
  })
  if (error) {
    console.error('[duell] settle:', error)
    return 'error'
  }
  return 'settled'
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
  let changed = 0
  for (const d of duels) {
    const r = await settleDuel(service, d, plays, nowMs)
    if (r === 'settled' || r === 'discarded') changed++
  }
  return changed
}

// ── Fragen auswählen ────────────────────────────────────────────────────────
const FULL_COLS = 'id, question_text, explanation, difficulty, answer_options ( id, option_text, display_order )'

/** Freigegebene Fragen-IDs eines Fachs, sichtbar für diese Person (wie im normalen Quiz) */
export async function subjectQuestionIds(supabase: AnyClient, subjectId: string): Promise<string[] | null> {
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
  const locked = await getLockedQuestionIds()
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

export function newInviteCode(): string {
  return randomBytes(12).toString('base64url')
}
