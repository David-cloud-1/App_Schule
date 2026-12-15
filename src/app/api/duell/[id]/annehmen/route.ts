import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { currencyWord } from '@/lib/stat-format'
import { DuelIdSchema, canPlay, needsAccept } from '@/lib/duell'
import { isDuelLoadError, loadParticipation, payStake, settleDuel, stakePayError } from '@/lib/duell-server'
import { errorResponse, requirePlayer, studentsOnly, viewFor } from '../../helpers'

/**
 * POST /api/duell/[id]/annehmen (PROJ-161) — „Annehmen und spielen“: Der
 * herausgeforderte Gegner zahlt seinen Einsatz (gleich viel wie der
 * Herausforderer). Danach darf er spielen. Wiederholbar.
 * Link und offene Herausforderung nehmen über ihre eigenen Wege an.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()
  const { id } = await params
  if (!DuelIdSchema.safeParse(id).success) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })

  const service = createServiceClient()
  const nowMs = Date.now()
  let loaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(loaded)) return errorResponse(loaded)

  // Fälliges zuerst (abgelaufene Frist, gesperrter Herausforderer …)
  const settled = await settleDuel(service, loaded.duel, loaded.plays, nowMs)
  if (settled === 'discarded') return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })
  if (settled === 'settled') {
    loaded = await loadParticipation(service, id, user.id)
    if (isDuelLoadError(loaded)) return errorResponse(loaded)
  }

  const { duel, plays } = loaded
  if (duel.challenger_id === user.id) return NextResponse.json({ error: 'Das ist dein eigenes Duell' }, { status: 409 })
  const mine = plays.find((p) => p.user_id === user.id) ?? null

  if (needsAccept(duel, 'opponent')) {
    if (!canPlay(duel, 'opponent', mine, nowMs)) {
      return NextResponse.json({ error: 'Dieses Duell kann nicht mehr angenommen werden' }, { status: 410 })
    }
    const paid = await payStake(service, duel.id, user.id)
    if (paid !== 'paid' && paid !== 'already') {
      // Währung des Bereichs nur für die Meldung nachladen (Münzen / Taler)
      const department = await getDepartmentOfUser(supabase, user.id)
      const problem = stakePayError(paid, currencyWord(department?.currencyName))
      if (problem) return errorResponse(problem)
    }
  }

  const reloaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(reloaded)) return errorResponse(reloaded)
  const view = await viewFor(service, reloaded.duel, reloaded.plays, user.id, nowMs)
  if (!view) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })
  return NextResponse.json(view)
}
