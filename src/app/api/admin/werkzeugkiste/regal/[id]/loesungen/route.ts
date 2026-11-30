import { z } from 'zod'
import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { istEditierbar } from '@/lib/werkzeugkiste-editor'
import { KEINE_GRUNDLAGE, loesungsblattAntwort, NUR_SEITE } from '@/lib/werkzeugkiste-loesungen-server'
import { fehler } from '@/lib/werkzeugkiste-server'

export const maxDuration = 60

type Kontext = { params: Promise<{ id: string }> }

const NICHT_GEFUNDEN = 'Dieses Material gibt es nicht mehr oder du darfst es nicht sehen.'

/**
 * GET /api/admin/werkzeugkiste/regal/:id/loesungen (PROJ-136) — Lösungsblatt eines Materials aus dem Regal.
 * Die Datenbankfunktion prüft bei jedem Abruf die Sichtbarkeit (sonst 404, auch für Unbekanntes). Eine
 * zurückgenommene oder entnommene Freigabe wirkt also sofort. Zählt nicht als Download.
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
    titel: string
    werkzeug: string
    antwort: string | null
    einstellungen: Record<string, unknown> | null
    ergebnis: { format?: string } | null
  } | null
  if (!q) return fehler(NICHT_GEFUNDEN, 404)
  const format = q.ergebnis?.format ?? (typeof q.einstellungen?.format === 'string' ? q.einstellungen.format : null)
  if (!istEditierbar({ werkzeug: q.werkzeug, status: 'fertig', format })) return fehler(NUR_SEITE, 400)
  if (!q.antwort) return fehler(KEINE_GRUNDLAGE, 409)

  return loesungsblattAntwort(createServiceClient(), {
    ownerId: q.owner_id,
    ablaufId: q.ablauf_id,
    titel: q.titel,
    werkzeug: q.werkzeug,
    antwort: q.antwort,
    einstellungen: q.einstellungen,
    entwurfOffen: false, // Der Entwurf gehört nur der Urheberin oder dem Urheber
  })
}
