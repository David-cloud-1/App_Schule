import { z } from 'zod'
import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { seiteMitSperre } from '@/lib/werkzeugkiste-ansehen-server'
import { istEditierbar } from '@/lib/werkzeugkiste-editor'
import { OEFFENTLICH_CSP } from '@/lib/werkzeugkiste-links-server'
import { ausgabePfad, fehler, leseAdresse, vorschauPfad, WK_BUCKET } from '@/lib/werkzeugkiste-server'

export const maxDuration = 60

type Kontext = { params: Promise<{ id: string }> }

const NICHT_GEFUNDEN = 'Dieses Material gibt es im Regal nicht mehr.'
const KEINE_VORSCHAU = 'Für dieses Format gibt es keine Vorschau. Lade es herunter, um es anzusehen.'

const KOPF = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'private, no-store',
}

/**
 * GET /api/admin/werkzeugkiste/regal/:id/ansehen (PROJ-143) — ein Material aus
 * dem Regal ansehen, ohne es herunterzuladen oder zu kopieren. Die
 * Datenbankfunktion prüft bei jedem Abruf die Sichtbarkeit (sonst 404, auch für
 * Unbekanntes); zählt nicht als Download. Interaktive Seite: die zuletzt
 * übernommene fertige Seite. Sonst: die Vorschau. Skript und KI-Antwort
 * verlassen den Server nie.
 */
export async function GET(_request: Request, { params }: Kontext) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const id = (await params).id
  if (!z.string().uuid().safeParse(id).success) return fehler(NICHT_GEFUNDEN, 404)

  const { data, error } = await auth.supabase.rpc('regal_anpassen_quelle', { p_freigabe_id: id })
  if (error) return fehler('Das hat gerade nicht geklappt. Bitte versuche es erneut.', 500)
  const q = (Array.isArray(data) ? data[0] : null) as {
    ablauf_id: string
    owner_id: string
    werkzeug: string
    einstellungen: Record<string, unknown> | null
    ergebnis: { format?: string; hatVorschau?: boolean } | null
  } | null
  if (!q) return fehler(NICHT_GEFUNDEN, 404)
  const format = q.ergebnis?.format ?? (typeof q.einstellungen?.format === 'string' ? q.einstellungen.format : null)
  if (format === 'h5p') return fehler(KEINE_VORSCHAU, 422)

  const service = createServiceClient()
  if (istEditierbar({ werkzeug: q.werkzeug, status: 'fertig', format })) {
    const adresse = await leseAdresse(service, ausgabePfad(q.owner_id, q.ablauf_id))
    const datei = adresse ? await fetch(adresse, { cache: 'no-store' }).catch(() => null) : null
    if (!datei?.ok || !datei.body) return fehler(KEINE_VORSCHAU, 422)
    return new Response(seiteMitSperre(datei.body), {
      headers: { ...KOPF, 'Content-Security-Policy': OEFFENTLICH_CSP },
    })
  }

  if (q.ergebnis?.hatVorschau === false) return fehler(KEINE_VORSCHAU, 422)
  const vorschau = await service.storage.from(WK_BUCKET).download(vorschauPfad(q.owner_id, q.ablauf_id))
  if (vorschau.error || !vorschau.data) return fehler(KEINE_VORSCHAU, 422)
  return new Response(await vorschau.data.text(), {
    headers: { ...KOPF, 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox" },
  })
}
