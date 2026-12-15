/**
 * PROJ-159: Gemeinsames für die Duell-Wege (Anmeldung, Rolle, Fehler → HTTP, Ansicht).
 */
import { NextResponse, after } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'
import { duelName } from '@/lib/display-name'
import type { RuleError } from '@/lib/quiz-round-rules'
import { buildDuelView, needsAccept, stakeBlockedReason, type DuelPlayRow, type DuelRow, type DuelView } from '@/lib/duell'
import {
  acceptsChallenges,
  loadProfiles,
  loadStakeFunds,
  loadStakePairsToday,
  loadSubjects,
  stakePairCount,
  type DuelLoadError,
} from '@/lib/duell-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { currencyWord } from '@/lib/stat-format'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any>

const RULE_STATUS: Record<RuleError['error'], number> = {
  bad_request: 400,
  conflict: 409,
  too_poor: 402,
  expired: 410,
}

export function errorResponse(err: RuleError | DuelLoadError): NextResponse {
  const status = 'error' in err ? RULE_STATUS[err.error] : err.status
  return NextResponse.json({ error: err.message }, { status })
}

export function badRequest(details?: unknown) {
  return NextResponse.json({ error: 'Invalid request body', details }, { status: 400 })
}

export async function readJson(request: Request): Promise<{ ok: true; body: unknown } | { ok: false; res: NextResponse }> {
  try {
    return { ok: true, body: await request.json() }
  } catch {
    return { ok: false, res: NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }) }
  }
}

/**
 * Angemeldete Person mit Rolle. `isStudent` = darf herausfordern und spielen;
 * Lehrkräfte (Schüleransicht, PROJ-144) dürfen nur ansehen.
 */
export async function requirePlayer() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { supabase, user: null, isStudent: false, denied: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const isStudent = (profile as { role?: string } | null)?.role === 'student'
  return { supabase, user, isStudent, denied: null }
}

export function studentsOnly() {
  return NextResponse.json({ error: 'Duelle spielen nur Azubis' }, { status: 403 })
}

export async function viewFor(
  service: AnyClient,
  duel: DuelRow,
  plays: DuelPlayRow[],
  viewerId: string,
  nowMs: number,
): Promise<DuelView | null> {
  const [profiles, subjects] = await Promise.all([
    loadProfiles(service, [duel.challenger_id, duel.opponent_id ?? '']),
    loadSubjects(service, [duel.subject_id]),
  ])
  const s = duel.subject_id ? subjects.get(duel.subject_id) ?? null : null
  const names = new Map([...profiles].map(([id, p]) => [id, duelName(p)]))
  const other = profiles.get((duel.challenger_id === viewerId ? duel.opponent_id : duel.challenger_id) ?? '')
  const otherAccepts = !other || acceptsChallenges(other)
  // PROJ-161: Kann ich den Einsatz zahlen? Nur nachsehen, wenn ich annehmen muss
  let acceptBlockedReason: string | null = null
  if (duel.status === 'open' && duel.opponent_id === viewerId && needsAccept(duel, 'opponent')) {
    const [funds, pairs, department] = await Promise.all([
      loadStakeFunds(service, viewerId),
      loadStakePairsToday(service, viewerId, nowMs),
      getDepartmentOfUser(service, viewerId),
    ])
    if (funds) {
      acceptBlockedReason = stakeBlockedReason(
        duel.stake ?? 0,
        funds.balance,
        funds.held,
        currencyWord(department?.currencyName),
        stakePairCount(pairs, duel.challenger_id, duel.id),
      )
    }
  }
  const myBalance = (duel.stake ?? 0) > 0 ? profiles.get(viewerId)?.coin_balance ?? null : null
  return buildDuelView({ duel, plays, viewerId, names, subject: s, nowMs, otherAccepts, acceptBlockedReason, myBalance })
}

/** Nach der Antwort erledigen (Push); außerhalb einer Anfrage (Tests) sofort im Hintergrund */
export function runLater(task: () => Promise<void>): void {
  try {
    after(task)
  } catch {
    void task()
  }
}
