import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { currencyWord } from '@/lib/stat-format'
import { getDepartmentById } from '@/lib/departments'
import { DuelInviteCodeSchema, stakeBlockedReason, type DuelInvite, type DuelRow } from '@/lib/duell'
import {
  DUEL_COLS,
  acceptDuel,
  isDuelLoadError,
  loadNames,
  loadPlays,
  loadStakeFunds,
  loadStakePairsToday,
  loadSubjects,
  payStake,
  stakePairCount,
  settleDuel,
  stakePayError,
} from '@/lib/duell-server'
import { requirePlayer, studentsOnly } from '../../helpers'

const NOT_FOUND: DuelInvite = {
  state: 'not_found',
  challenger_name: null,
  subject: null,
  deadline_at: null,
  duel_id: null,
  department_name: null,
  stake: 0,
  accept_blocked_reason: null,
}

async function loadByCode(service: ReturnType<typeof createServiceClient>, code: string): Promise<DuelRow | null> {
  const { data, error } = await service.from('duels').select(DUEL_COLS).eq('invite_code', code).maybeSingle()
  if (error) console.error('[duell einladung] load:', error)
  return (data as DuelRow | null) ?? null
}

/** Fälliges zuerst erledigen, damit eine abgelaufene Einladung als abgelaufen gilt */
async function settled(service: ReturnType<typeof createServiceClient>, duel: DuelRow, nowMs: number): Promise<DuelRow | null> {
  const plays = await loadPlays(service, [duel.id])
  if (isDuelLoadError(plays)) return duel
  const r = await settleDuel(service, duel, plays, nowMs)
  if (r === 'none' || r === 'error') return duel
  if (r === 'discarded') return null
  return loadByCode(service, duel.invite_code)
}

function stateFor(duel: DuelRow, userId: string, myDepartmentId: string | null): DuelInvite['state'] {
  if (duel.challenger_id === userId) return 'own'
  if (duel.opponent_id === userId) return 'mine'
  if (duel.department_id !== myDepartmentId) return 'other_department'
  if (duel.opponent_id) return 'taken'
  if (duel.status !== 'open') return 'expired'
  return 'available'
}

/**
 * GET /api/duell/einladung/[code] (PROJ-159) — was hinter einem Einladungslink
 * steckt. Ohne Anmeldung 401 (die Seite leitet zur Anmeldung und zurück).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { supabase, user, denied } = await requirePlayer()
  if (denied) return denied
  const { code } = await params
  if (!DuelInviteCodeSchema.safeParse(code).success) return NextResponse.json(NOT_FOUND)

  const service = createServiceClient()
  const found = await loadByCode(service, code)
  const duel = found ? await settled(service, found, Date.now()) : null
  if (!duel) return NextResponse.json(NOT_FOUND)

  const myDepartment = await getDepartmentOfUser(supabase, user.id)
  const state = stateFor(duel, user.id, myDepartment?.id ?? null)
  const [names, subjects] = await Promise.all([
    loadNames(service, [duel.challenger_id]),
    loadSubjects(service, [duel.subject_id]),
  ])
  const subject = duel.subject_id ? subjects.get(duel.subject_id) : undefined
  const department = state === 'other_department' ? await getDepartmentById(service, duel.department_id) : null
  const stake = state === 'other_department' ? 0 : duel.stake ?? 0
  let acceptBlocked: string | null = null
  if (state === 'available' && stake > 0) {
    const [funds, pairs] = await Promise.all([
      loadStakeFunds(service, user.id),
      loadStakePairsToday(service, user.id, Date.now()),
    ])
    if (funds) {
      acceptBlocked = stakeBlockedReason(
        stake,
        funds.balance,
        funds.held,
        currencyWord(myDepartment?.currencyName),
        stakePairCount(pairs, duel.challenger_id, duel.id),
      )
    }
  }

  const body: DuelInvite = {
    state,
    // Fremde Bereiche erfahren keinen Namen
    challenger_name: state === 'other_department' ? null : names.get(duel.challenger_id) ?? null,
    subject: subject && state !== 'other_department' ? { code: subject.code, name: subject.name } : null,
    deadline_at: state === 'available' ? duel.deadline_at : null,
    duel_id: state === 'own' || state === 'mine' ? duel.id : null,
    department_name: department?.name ?? null,
    stake,
    accept_blocked_reason: acceptBlocked,
  }
  return NextResponse.json(body)
}

/**
 * POST /api/duell/einladung/[code] (PROJ-159) — Einladung annehmen. Nur die
 * erste Person gewinnt (ein Schritt in der Datenbank); wiederholbar für sie selbst.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { supabase, user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()
  const { code } = await params
  if (!DuelInviteCodeSchema.safeParse(code).success) {
    return NextResponse.json({ error: 'Einladung nicht gefunden' }, { status: 404 })
  }

  const service = createServiceClient()
  const nowMs = Date.now()
  const found = await loadByCode(service, code)
  const duel = found ? await settled(service, found, nowMs) : null
  if (!duel) return NextResponse.json({ error: 'Einladung nicht gefunden' }, { status: 404 })

  const myDepartment = await getDepartmentOfUser(supabase, user.id)
  const state = stateFor(duel, user.id, myDepartment?.id ?? null)
  if (state === 'mine') return NextResponse.json({ duel_id: duel.id })
  if (state === 'own') return NextResponse.json({ error: 'Das ist dein eigenes Duell' }, { status: 409 })
  if (state === 'other_department') {
    return NextResponse.json({ error: 'Dieses Duell ist für einen anderen Bereich' }, { status: 403 })
  }
  if (state === 'taken') return NextResponse.json({ error: 'Dieses Duell hat schon einen Gegner' }, { status: 409 })
  if (state === 'expired') return NextResponse.json({ error: 'Diese Einladung ist abgelaufen' }, { status: 410 })

  // PROJ-161: Mit Einsatz annehmen und zahlen in einem Schritt
  if ((duel.stake ?? 0) > 0) {
    const problem = stakePayError(await payStake(service, duel.id, user.id), currencyWord(myDepartment?.currencyName))
    if (problem) return NextResponse.json({ error: problem.message }, { status: problem.status })
    return NextResponse.json({ duel_id: duel.id })
  }

  const result = await acceptDuel(service, duel.id, user.id, nowMs)
  if (result === 'pair_conflict') {
    return NextResponse.json({ error: 'Zwischen euch läuft schon ein Duell – spielt erst das' }, { status: 409 })
  }
  if (result === 'taken') return NextResponse.json({ error: 'Dieses Duell hat schon einen Gegner' }, { status: 409 })
  if (result === 'error') return NextResponse.json({ error: 'Einladung konnte nicht angenommen werden' }, { status: 500 })
  return NextResponse.json({ duel_id: duel.id })
}
