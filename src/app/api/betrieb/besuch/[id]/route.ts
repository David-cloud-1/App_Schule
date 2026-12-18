import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { BesitzerIdSchema, GENUG_BESUCHT, NICHT_BESUCHBAR, weltFuerBesucher, type BesuchAntwort } from '@/lib/betrieb-besuch'
import { besitzerKopf, ladeHeutigeReaktion, pruefeBesuch, trageBesuchEin } from '@/lib/betrieb-besuch-server'
import { ladeBetriebStand } from '@/lib/betrieb-stand-server'

/**
 * GET /api/betrieb/besuch/[id] (PROJ-162) — Betrieb einer anderen Person
 * ansehen. Prüft „besuchbar“ auf dem Server (gleicher Bereich, Azubis, Schalter
 * an, kein Opt-out, ≥ 5 Gegenstände, niemand gesperrt), trägt den Besuch für
 * heute ein und liefert nur die gesetzte Welt plus Name, Level und meine
 * heutige Reaktion. Nicht besuchbar = immer derselbe Satz (404), ohne Grund.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await ctx.params
  if (!BesitzerIdSchema.safeParse(id).success) return NextResponse.json({ error: NICHT_BESUCHBAR }, { status: 404 })

  const service = createServiceClient()
  const pruefung = await pruefeBesuch(service, user.id, id)
  if (!pruefung.ok) {
    return pruefung.status === 404
      ? NextResponse.json({ error: NICHT_BESUCHBAR }, { status: 404 })
      : NextResponse.json({ error: 'Der Betrieb konnte nicht geladen werden.' }, { status: 500 })
  }

  const jetzt = new Date()
  const eintrag = await trageBesuchEin(service, user.id, id, jetzt)
  if (eintrag === 'genug') return NextResponse.json({ error: GENUG_BESUCHT }, { status: 429 })
  if (eintrag === 'fehler') return NextResponse.json({ error: 'Der Betrieb konnte nicht geladen werden.' }, { status: 500 })

  const [stand, reaktion] = await Promise.all([ladeBetriebStand(service, id), ladeHeutigeReaktion(service, user.id, id, jetzt)])
  if (!stand) return NextResponse.json({ error: 'Der Betrieb konnte nicht geladen werden.' }, { status: 500 })

  const antwort: BesuchAntwort = { besitzer: besitzerKopf(pruefung.besitzer), welt: weltFuerBesucher(stand), reaktion }
  return NextResponse.json(antwort, { headers: { 'Cache-Control': 'no-store' } })
}
