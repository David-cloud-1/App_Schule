import { after } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { codeSchema, linkBremse, nichtAktivSeite } from '@/lib/werkzeugkiste-links-server'
import { baueLoesungsblatt } from '@/lib/werkzeugkiste-loesungen-server'
import { LOESUNGSLINK_KOPF, loesungenGeradeNichtSeite, oeffentlichesLoesungsblatt } from '@/lib/werkzeugkiste-loesungslink-server'

export const maxDuration = 60

type Kontext = { params: Promise<{ code: string }> }

interface Treffer {
  ablauf_id: string
  owner_id: string
  titel: string
  werkzeug: string
  antwort: string | null
  einstellungen: Record<string, unknown> | null
}

/**
 * GET /l/:code (PROJ-151) — das Lösungsblatt einer Interaktiven Seite für Menschen ohne Konto.
 * Öffentlich (die Anmelde-Schranke lässt `/l/` durch). Nur Codes der Art „loesungen“ gelten;
 * ein Azubi-Code findet hier nichts. Ungültige, abgeschaltete und fehlende Links sehen alle
 * gleich aus (404).
 *
 * Das Blatt wird bei jedem Aufruf frisch vom Kern gebaut (aktueller Stand, Abschalten wirkt
 * sofort, nichts gespeichert). Die Hinweise aus dem Fenster der Lehrkraft erscheinen nie.
 */
export async function GET(request: Request, { params }: Kontext) {
  const code = (await params).code
  if (!codeSchema.safeParse(code).success) return nichtAktivSeite()

  const quelle = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unbekannt'
  if (!linkBremse(quelle, code)) {
    return new Response('Gerade zu viele Zugriffe. Bitte gleich noch einmal versuchen.', {
      status: 429,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
    })
  }

  const service = createServiceClient()
  const { data, error } = await service.rpc('loesungslink_nachschlagen', { p_code: code })
  if (error) return nichtAktivSeite()
  const t = (Array.isArray(data) ? data[0] : null) as Treffer | null
  if (!t || !t.antwort) return nichtAktivSeite()

  let html: string
  try {
    const blatt = await baueLoesungsblatt(service, {
      ownerId: t.owner_id,
      ablaufId: t.ablauf_id,
      titel: t.titel,
      werkzeug: t.werkzeug,
      antwort: t.antwort,
      einstellungen: t.einstellungen,
    })
    html = oeffentlichesLoesungsblatt(blatt.html, t.titel)
  } catch {
    return loesungenGeradeNichtSeite()
  }

  // Nur Zähler und Zeitpunkt, nichts über die Besucher
  after(async () => {
    await service.rpc('link_aufruf_zaehlen', { p_code: code })
  })
  return new Response(html, { status: 200, headers: LOESUNGSLINK_KOPF })
}
