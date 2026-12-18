import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { BesucherListeSchema } from '@/lib/betrieb-besuch'
import { ladeBesucherListe, ladeUebersicht } from '@/lib/betrieb-besuch-server'

/**
 * GET /api/betrieb/besucher (PROJ-162) — wer hat MEINEN Betrieb besucht?
 * Ohne Parameter: Zahlen der letzten 7 Tage für die Karte auf „Heute“
 * (`besuche`, `reaktionen`, `neu`). Mit `?liste=1&offset=`: die Besucherliste,
 * 50 je Seite, nur angezeigte Namen. Immer nur das eigene Konto; bleibt auch
 * lesbar, wenn der Schalter „Andere dürfen …“ aus ist.
 */
export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(request.url)
  const service = createServiceClient()
  try {
    if (url.searchParams.get('liste') === '1') {
      const parsed = BesucherListeSchema.safeParse({ offset: url.searchParams.get('offset') ?? undefined })
      if (!parsed.success) return NextResponse.json({ error: 'Invalid offset' }, { status: 400 })
      return NextResponse.json(await ladeBesucherListe(service, user.id, parsed.data.offset), {
        headers: { 'Cache-Control': 'no-store' },
      })
    }
    return NextResponse.json(await ladeUebersicht(service, user.id), { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('[GET /api/betrieb/besucher]', err)
    return NextResponse.json({ error: 'Besuche konnten nicht geladen werden.' }, { status: 500 })
  }
}
