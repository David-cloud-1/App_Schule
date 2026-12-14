import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { requirePlayer } from '../helpers'

/**
 * GET /api/duell/offen (PROJ-159) — Anzahl der Duelle, die auf mich warten
 * (Zahl an „Heute“ in der Navigation). Bewusst billig: eine Abfrage, kein Abrechnen.
 */
export async function GET() {
  const { user, denied } = await requirePlayer()
  if (denied) return denied

  const service = createServiceClient()
  const { data, error } = await service
    .from('duels')
    .select('id, deadline_at, duel_plays!inner(user_id, finished_at)')
    .eq('opponent_id', user.id)
    .eq('status', 'open')
    .gt('deadline_at', new Date().toISOString())
    .eq('duel_plays.user_id', user.id)
    .is('duel_plays.finished_at', null)
    .limit(100)
  if (error) {
    console.error('[GET /api/duell/offen]', error)
    return NextResponse.json({ count: 0 })
  }
  return NextResponse.json({ count: (data ?? []).length })
}
