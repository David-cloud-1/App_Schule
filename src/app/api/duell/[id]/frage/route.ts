import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { DuelIdSchema, canPlay, needsAccept, serveNext, type DuelServeResponse } from '@/lib/duell'
import { isDuelLoadError, loadParticipation, mutatePlay } from '@/lib/duell-server'
import { errorResponse, requirePlayer, studentsOnly } from '../../helpers'

/**
 * POST /api/duell/[id]/frage (PROJ-159) — nächste Frage holen (ohne Lösung).
 * Der Server merkt sich, wann er sie ausgeliefert hat, und misst daran die Zeit.
 * Läuft die Frage schon, kommt dieselbe mit der Restzeit (Neuladen setzt die Uhr
 * nicht zurück). Wiederholbar.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()
  const { id } = await params
  if (!DuelIdSchema.safeParse(id).success) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })

  const service = createServiceClient()
  const nowMs = Date.now()
  const loaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(loaded)) return errorResponse(loaded)
  const { duel, plays } = loaded
  const role = duel.challenger_id === user.id ? 'challenger' : 'opponent'
  const mine = plays.find((p) => p.user_id === user.id) ?? null

  if (mine?.finished_at) return NextResponse.json({ done: true, points: mine.points ?? 0 } satisfies DuelServeResponse)
  if (!canPlay(duel, role, mine, nowMs)) {
    return NextResponse.json({ error: 'Dieses Duell kann nicht mehr gespielt werden' }, { status: 410 })
  }
  // PROJ-161: Mit Einsatz erst annehmen (und zahlen), dann spielen
  if (needsAccept(duel, role)) {
    return NextResponse.json({ error: 'Nimm das Duell zuerst an' }, { status: 409 })
  }

  const out = await mutatePlay(service, duel.id, user.id, (play) => serveNext(play, duel.questions, nowMs))
  if ('response' in out) return NextResponse.json(out.response)
  return errorResponse(out)
}
