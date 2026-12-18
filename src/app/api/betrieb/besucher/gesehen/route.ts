import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { setzeGesehen } from '@/lib/betrieb-besuch-server'

/**
 * POST /api/betrieb/besucher/gesehen (PROJ-162) — Besucherliste geöffnet:
 * Marke „Neu“ an der Karte zurücksetzen. Nur das eigene Profil.
 */
export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const ok = await setzeGesehen(createServiceClient(), user.id)
  if (!ok) return NextResponse.json({ error: 'Konnte nicht gespeichert werden.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
