import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { BesitzerIdSchema, GENUG_BESUCHT, NICHT_BESUCHBAR, ReaktionRequestSchema } from '@/lib/betrieb-besuch'
import { pruefeBesuch, trageBesuchEin } from '@/lib/betrieb-besuch-server'

/**
 * PUT /api/betrieb/besuch/[id]/reaktion (PROJ-162) — Reaktion von heute setzen,
 * ersetzen oder zurücknehmen (`{ reaktion: null }`). Nur die vier festen Werte,
 * kein Freitext, keine Belohnung. Prüft „besuchbar“ jedes Mal neu (Schalter
 * kann inzwischen aus sein). Nach Mitternacht entsteht der Besuch für den neuen
 * Tag mit – dann gilt auch die Tagesgrenze.
 */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await ctx.params
  if (!BesitzerIdSchema.safeParse(id).success) return NextResponse.json({ error: NICHT_BESUCHBAR }, { status: 404 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const parsed = ReaktionRequestSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })

  const service = createServiceClient()
  const pruefung = await pruefeBesuch(service, user.id, id)
  if (!pruefung.ok) {
    return pruefung.status === 404
      ? NextResponse.json({ error: NICHT_BESUCHBAR }, { status: 404 })
      : NextResponse.json({ error: 'Reaktion konnte nicht gespeichert werden.' }, { status: 500 })
  }

  const ergebnis = await trageBesuchEin(service, user.id, id, new Date(), parsed.data.reaktion)
  if (ergebnis === 'genug') return NextResponse.json({ error: GENUG_BESUCHT }, { status: 429 })
  if (ergebnis === 'fehler') return NextResponse.json({ error: 'Reaktion konnte nicht gespeichert werden.' }, { status: 500 })
  return NextResponse.json({ reaktion: parsed.data.reaktion })
}
