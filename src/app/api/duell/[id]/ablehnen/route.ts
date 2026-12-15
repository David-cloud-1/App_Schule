import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { DuelIdSchema, canPlay, needsAccept, declinePushText } from '@/lib/duell'
import { declineDuel, isDuelLoadError, loadNames, loadParticipation, settleDuel } from '@/lib/duell-server'
import { pushDuelEvent } from '@/lib/duell-push'
import { errorResponse, requirePlayer, runLater, studentsOnly, viewFor } from '../../helpers'

/**
 * POST /api/duell/[id]/ablehnen (PROJ-161) — ein Duell mit Einsatz ablehnen,
 * bevor man gezahlt hat. Kein Sieger, keine Niederlage; der Herausforderer
 * bekommt seinen Einsatz zurück und die normale Belohnung für seine Antworten.
 * Ohne Einsatz gibt es kein Ablehnen (wie PROJ-159). Wiederholbar.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()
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
  if (duel.challenger_id === user.id) return NextResponse.json({ error: 'Das ist dein eigenes Duell' }, { status: 409 })

  if (!(duel.status === 'finished' && duel.end_kind === 'declined')) {
    if ((duel.stake ?? 0) <= 0) {
      return NextResponse.json({ error: 'Nur Duelle mit Einsatz kann man ablehnen' }, { status: 409 })
    }
    if (!needsAccept(duel, 'opponent')) {
      return NextResponse.json({ error: 'Du hast dieses Duell schon angenommen' }, { status: 409 })
    }
    const mine = plays.find((p) => p.user_id === user.id) ?? null
    if (!canPlay(duel, 'opponent', mine, nowMs)) {
      return NextResponse.json({ error: 'Dieses Duell ist schon beendet' }, { status: 410 })
    }
    if (!(await declineDuel(service, duel.id))) {
      // Gleichzeitig in einem anderen Tab angenommen (Datenbank: CANNOT_DECLINE)? Dann klar sagen
      const now = await loadParticipation(service, id, user.id)
      if (!isDuelLoadError(now) && now.duel.opponent_paid) {
        return NextResponse.json({ error: 'Du hast dieses Duell schon angenommen' }, { status: 409 })
      }
      return NextResponse.json({ error: 'Duell konnte nicht abgelehnt werden' }, { status: 500 })
    }
    runLater(async () => {
      const names = await loadNames(service, [user.id])
      await pushDuelEvent(service, duel.challenger_id, declinePushText(names.get(user.id) ?? 'Dein Gegner'), `/duell/${duel.id}`)
    })
  }

  const reloaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(reloaded)) return errorResponse(reloaded)
  const view = await viewFor(service, reloaded.duel, reloaded.plays, user.id, nowMs)
  if (!view) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })
  return NextResponse.json(view)
}
