import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { DuelIdSchema } from '@/lib/duell'
import { isDuelLoadError, loadParticipation, settleDuel } from '@/lib/duell-server'
import { errorResponse, requirePlayer, viewFor } from '../helpers'

/**
 * GET /api/duell/[id] (PROJ-159) — ein Duell aus Sicht der angemeldeten Person.
 * Nur für Teilnehmer; Punkte des Gegners und Lösungen erst, wenn sie dran sind.
 * Ein beendetes Duell gilt danach als „gesehen“ (Karte auf „Heute“ verschwindet).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, denied } = await requirePlayer()
  if (denied) return denied
  const { id } = await params
  if (!DuelIdSchema.safeParse(id).success) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })

  const service = createServiceClient()
  const nowMs = Date.now()
  let loaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(loaded)) return errorResponse(loaded)

  const settled = await settleDuel(service, loaded.duel, loaded.plays, nowMs)
  if (settled === 'discarded') return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })
  if (settled === 'settled') {
    loaded = await loadParticipation(service, id, user.id)
    if (isDuelLoadError(loaded)) return errorResponse(loaded)
  }

  const { duel, plays } = loaded
  const mine = plays.find((p) => p.user_id === user.id)
  if (duel.status === 'finished' && mine?.finished_at && !mine.result_seen_at) {
    const { error } = await service
      .from('duel_plays')
      .update({ result_seen_at: new Date(nowMs).toISOString() })
      .eq('duel_id', duel.id)
      .eq('user_id', user.id)
      .is('result_seen_at', null)
    if (error) console.error('[GET /api/duell/[id]] seen:', error)
  }

  const view = await viewFor(service, duel, plays, user.id, nowMs)
  if (!view) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })
  return NextResponse.json(view)
}
