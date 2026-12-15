import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { currencyWord } from '@/lib/stat-format'
import { DuelIdSchema } from '@/lib/duell'
import { acceptDuel, isDuelLoadError, loadDuel, payStake, stakePayError } from '@/lib/duell-server'
import { requirePlayer, studentsOnly } from '../../helpers'

const TAKEN = 'Schon vergeben – jemand anderes war schneller'

/**
 * POST /api/duell/herausforderungen/[id] (PROJ-160) — offene Herausforderung
 * annehmen. Nur die erste Annahme gilt; wer zu spät kommt, bekommt 409.
 * Wiederholbar für die Person, die schon angenommen hat.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()
  const { id } = await params
  if (!DuelIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: 'Herausforderung nicht gefunden' }, { status: 404 })
  }

  const service = createServiceClient()
  const duel = await loadDuel(service, id)
  if (isDuelLoadError(duel)) return NextResponse.json({ error: duel.message }, { status: duel.status })
  const department = await getDepartmentOfUser(supabase, user.id)
  // Fremde Bereiche und andere Duell-Arten sehen hier nichts
  if (!duel || duel.match_kind !== 'open' || !department || duel.department_id !== department.id) {
    return NextResponse.json({ error: 'Herausforderung nicht gefunden' }, { status: 404 })
  }
  if (duel.opponent_id === user.id) return NextResponse.json({ duel_id: duel.id })
  if (duel.challenger_id === user.id) {
    return NextResponse.json({ error: 'Das ist deine eigene Herausforderung' }, { status: 409 })
  }
  if (duel.opponent_id) return NextResponse.json({ error: TAKEN }, { status: 409 })
  if (duel.status !== 'open' || !duel.deadline_at || Date.parse(duel.deadline_at) <= Date.now()) {
    return NextResponse.json({ error: 'Diese Herausforderung ist abgelaufen' }, { status: 410 })
  }

  // PROJ-161: Mit Einsatz annehmen und zahlen in einem Schritt
  if ((duel.stake ?? 0) > 0) {
    const paid = await payStake(service, duel.id, user.id, { onlyOpenChallenge: true })
    if (paid === 'taken') return NextResponse.json({ error: TAKEN }, { status: 409 })
    if (paid === 'expired') return NextResponse.json({ error: 'Diese Herausforderung ist abgelaufen' }, { status: 410 })
    const problem = stakePayError(paid, currencyWord(department.currencyName))
    if (problem) return NextResponse.json({ error: problem.message }, { status: problem.status })
    return NextResponse.json({ duel_id: duel.id })
  }

  const result = await acceptDuel(service, duel.id, user.id, Date.now(), { onlyOpenChallenge: true })
  if (result === 'pair_conflict') {
    return NextResponse.json({ error: 'Zwischen euch läuft schon ein Duell – spielt erst das' }, { status: 409 })
  }
  if (result === 'taken') return NextResponse.json({ error: TAKEN }, { status: 409 })
  if (result === 'error') {
    return NextResponse.json({ error: 'Herausforderung konnte nicht angenommen werden' }, { status: 500 })
  }
  return NextResponse.json({ duel_id: duel.id })
}
