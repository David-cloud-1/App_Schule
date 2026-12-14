import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { DuelAnswerRequestSchema, DuelIdSchema, answerQuestion, canPlay } from '@/lib/duell'
import { isDuelLoadError, loadParticipation, mutatePlay } from '@/lib/duell-server'
import { badRequest, errorResponse, readJson, requirePlayer, studentsOnly } from '../../helpers'

/**
 * POST /api/duell/[id]/antwort (PROJ-159) — Antwort auf die laufende Frage.
 * Zeit und Punkte rechnet der Server. Kommt die Antwort zu spät, zählt die Frage
 * als falsch (`timed_out`). Wiederholbar: dieselbe Antwort zweimal → dieselbe Wertung.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()
  const { id } = await params
  if (!DuelIdSchema.safeParse(id).success) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })

  const json = await readJson(request)
  if (!json.ok) return json.res
  const parsed = DuelAnswerRequestSchema.safeParse(json.body)
  if (!parsed.success) return badRequest(parsed.error.flatten())

  const service = createServiceClient()
  const nowMs = Date.now()
  const loaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(loaded)) return errorResponse(loaded)
  const { duel, plays } = loaded
  const role = duel.challenger_id === user.id ? 'challenger' : 'opponent'
  const mine = plays.find((p) => p.user_id === user.id) ?? null
  if (!mine) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })

  // Schon beantwortet → dieselbe Wertung (auch nach dem Ende der Runde)
  const already = mine.answers.some((a) => a.index === parsed.data.index)
  if (!already && !canPlay(duel, role, mine, nowMs)) {
    return NextResponse.json({ error: 'Dieses Duell kann nicht mehr gespielt werden' }, { status: 410 })
  }

  const out = await mutatePlay(service, duel.id, user.id, (play) => answerQuestion(play, duel.questions, parsed.data, nowMs))
  if ('response' in out) return NextResponse.json(out.response)
  return errorResponse(out)
}
