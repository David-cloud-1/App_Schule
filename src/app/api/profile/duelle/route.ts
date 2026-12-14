import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { DuelAllowRequestSchema } from '@/lib/duell'

/**
 * PATCH /api/profile/duelle (PROJ-160) — Schalter „Andere dürfen mich
 * herausfordern“. Nur das eigene Profil; geschrieben über den Server, weil
 * angemeldete Nutzer die Spalte nicht selbst ändern dürfen.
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
  const parsed = DuelAllowRequestSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })

  const service = createServiceClient()
  const { error } = await service
    .from('profiles')
    .update({ duel_challenges_allowed: parsed.data.allowed })
    .eq('id', user.id)
  if (error) {
    console.error('[PATCH /api/profile/duelle]', error)
    return NextResponse.json({ error: 'Einstellung konnte nicht gespeichert werden' }, { status: 500 })
  }
  return NextResponse.json({ allowed: parsed.data.allowed })
}
