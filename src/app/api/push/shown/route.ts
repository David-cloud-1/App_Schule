import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'

/**
 * POST /api/push/shown (PROJ-153) — die Opt-in-Karte ist dem eigenen Konto
 * sichtbar geworden. Zählt in einem Schritt in der Datenbank; das Konto kommt
 * ausschließlich aus der Anmeldung.
 */
export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await createServiceClient().rpc('push_card_shown', { p_user_id: user.id })
  if (error) {
    console.error('[push/shown]', error.message)
    return NextResponse.json({ error: 'Konnte nicht gespeichert werden' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
