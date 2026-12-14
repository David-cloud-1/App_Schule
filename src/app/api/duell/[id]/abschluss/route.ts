import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { checkAndAwardBadges, toBadgeDisplay } from '@/lib/badges'
import { getLevelFromXp } from '@/lib/xp-utils'
import { calcNewStreak, getBerlinDateStr, isRuleError } from '@/lib/quiz-round-rules'
import {
  DUEL_DEADLINE_MS,
  DuelIdSchema,
  canPlay,
  challengePushText,
  completePlay,
  resultPushText,
  type DuelFinishResponse,
} from '@/lib/duell'
import {
  isDuelLoadError,
  loadNames,
  loadParticipation,
  loadSubjects,
  mutatePlay,
  settleDuel,
} from '@/lib/duell-server'
import { pushDuelEvent } from '@/lib/duell-push'
import { errorResponse, requirePlayer, runLater, studentsOnly, viewFor } from '../../helpers'

/**
 * POST /api/duell/[id]/abschluss (PROJ-159) — eigene Runde beenden.
 *  - Herausforderer: das Duell wird „offen“, die 24-h-Frist beginnt; ein direkt
 *    herausgeforderter Gegner bekommt einen Push.
 *  - Gegner: das Duell wird abgerechnet (Sieger, XP, Münzen); der Herausforderer
 *    bekommt einen Push „Ergebnis ist da“.
 * Zählt für die Tagesserie wie eine normale Runde. Wiederholbar.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user, isStudent, denied } = await requirePlayer()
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
  if (!mine) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })

  let newBadges: DuelFinishResponse['new_badge_details'] = []

  if (!mine.finished_at) {
    if (!canPlay(duel, role, mine, nowMs)) {
      return NextResponse.json({ error: 'Dieses Duell kann nicht mehr gespielt werden' }, { status: 410 })
    }
    const done = await mutatePlay(service, duel.id, user.id, (play) => {
      const out = completePlay(play, duel.questions.length, nowMs)
      return isRuleError(out) ? out : { ...out, response: null }
    })
    if (!('response' in done)) return errorResponse(done)
    const correct = done.play.answers.filter((a) => a.correct).length

    // Tagesserie (nur die Serien-Spalten – XP und Münzen bucht duel_settle)
    const streak = await updateStreak(service, user.id)

    if (role === 'challenger') {
      const { error } = await service
        .from('duels')
        .update({ status: 'open', open_at: new Date(nowMs).toISOString(), deadline_at: new Date(nowMs + DUEL_DEADLINE_MS).toISOString() })
        .eq('id', duel.id)
        .eq('status', 'preparing')
      if (error) {
        console.error('[duell abschluss] open:', error)
        return NextResponse.json({ error: 'Duell konnte nicht gespeichert werden' }, { status: 500 })
      }
      if (duel.opponent_id) {
        const opponentId = duel.opponent_id
        runLater(async () => {
          const [names, subjects] = await Promise.all([
            loadNames(service, [user.id]),
            loadSubjects(service, [duel.subject_id]),
          ])
          const code = duel.subject_id ? subjects.get(duel.subject_id)?.code ?? null : null
          await pushDuelEvent(service, opponentId, challengePushText(names.get(user.id) ?? 'Jemand', code), `/duell/${duel.id}`)
        })
      }
    } else {
      const fresh = await loadParticipation(service, id, user.id)
      if (isDuelLoadError(fresh)) return errorResponse(fresh)
      const settled = await settleDuel(service, fresh.duel, fresh.plays, nowMs)
      if (settled === 'error') {
        // Der nächtliche Lauf und der nächste Aufruf versuchen es erneut
        console.error('[duell abschluss] settle failed', duel.id)
      }
      runLater(async () => {
        const names = await loadNames(service, [user.id])
        await pushDuelEvent(service, duel.challenger_id, resultPushText(names.get(user.id) ?? 'Dein Gegner'), `/duell/${duel.id}`)
      })
    }

    if (streak) {
      const { data: p } = await service.from('profiles').select('total_xp').eq('id', user.id).maybeSingle()
      const level = getLevelFromXp((p as { total_xp?: number } | null)?.total_xp ?? 0)
      const awarded = await checkAndAwardBadges(supabase, user.id, {
        streak,
        level,
        sessionScore: correct,
        sessionTotal: duel.questions.length,
        isRetroactive: false,
      })
      newBadges = awarded.map(toBadgeDisplay)
    }
  }

  const reloaded = await loadParticipation(service, id, user.id)
  if (isDuelLoadError(reloaded)) return errorResponse(reloaded)
  const view = await viewFor(service, reloaded.duel, reloaded.plays, user.id, nowMs)
  if (!view) return NextResponse.json({ error: 'Duell nicht gefunden' }, { status: 404 })
  const body: DuelFinishResponse = { view, new_badge_details: newBadges }
  return NextResponse.json(body)
}

/** Serie wie nach einer normalen Runde fortschreiben; gibt die neue Serie zurück */
async function updateStreak(
  service: ReturnType<typeof createServiceClient>,
  userId: string,
): Promise<number | null> {
  const { data, error } = await service
    .from('profiles')
    .select('current_streak, longest_streak, last_session_date')
    .eq('id', userId)
    .maybeSingle()
  if (error || !data) {
    console.error('[duell abschluss] profile:', error)
    return null
  }
  const p = data as { current_streak: number | null; longest_streak: number | null; last_session_date: string | null }
  const today = getBerlinDateStr()
  const streak = calcNewStreak(p.last_session_date, p.current_streak ?? 0, today, getBerlinDateStr(-1))
  const { error: updateError } = await service
    .from('profiles')
    .update({ current_streak: streak, longest_streak: Math.max(p.longest_streak ?? 0, streak), last_session_date: today })
    .eq('id', userId)
  if (updateError) console.error('[duell abschluss] streak:', updateError)
  return streak
}
