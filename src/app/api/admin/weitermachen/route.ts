import { NextResponse } from 'next/server'
import { requireContentAdmin } from '../_lib/auth'
import { ladeWeitermachen } from '@/lib/weitermachen-server'

const KEIN_CACHE = { 'Cache-Control': 'private, no-store' }

/**
 * GET /api/admin/weitermachen (PROJ-140): bis zu vier eigene angefangene Sachen.
 * Der Bereich der Nachweise kommt aus der Bereichsleiste (PROJ-70), wie bei
 * „Zu erledigen“. Der Super-Admin sieht ebenfalls nur Eigenes.
 */
export async function GET() {
  const auth = await requireContentAdmin()
  if (auth.error) return auth.error

  const eintraege = await ladeWeitermachen(auth.supabase, auth.user.id, auth.scopeDepartmentIds)
  if (!eintraege) {
    return NextResponse.json({ error: 'Die Liste konnte gerade nicht geladen werden.' }, { status: 500, headers: KEIN_CACHE })
  }
  return NextResponse.json({ eintraege }, { headers: KEIN_CACHE })
}
