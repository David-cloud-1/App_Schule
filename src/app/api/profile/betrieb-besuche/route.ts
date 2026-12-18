import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { BesucheErlaubtRequestSchema } from '@/lib/betrieb-besuch'

/**
 * PATCH /api/profile/betrieb-besuche (PROJ-162) — Schalter „Andere dürfen
 * meinen Betrieb ansehen“. Nur das eigene Profil; geschrieben über den Server,
 * weil angemeldete Nutzer die Spalte nicht selbst ändern dürfen.
 */
export async function PATCH(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const parsed = BesucheErlaubtRequestSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })

  const { error } = await createServiceClient()
    .from('profiles')
    .update({ betrieb_besuche_erlaubt: parsed.data.erlaubt })
    .eq('id', user.id)
  if (error) {
    console.error('[PATCH /api/profile/betrieb-besuche]', error)
    return NextResponse.json({ error: 'Einstellung konnte nicht gespeichert werden' }, { status: 500 })
  }
  return NextResponse.json({ erlaubt: parsed.data.erlaubt })
}
