import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { editierbar, erstVeroeffentlichen, titelVon } from '@/lib/werkzeugkiste-editor-server'
import { KEINE_GRUNDLAGE, loesungsblattAntwort, NUR_SEITE } from '@/lib/werkzeugkiste-loesungen-server'
import { fehler, ladeEigenenAblauf } from '@/lib/werkzeugkiste-server'

export const maxDuration = 60

type Kontext = { params: Promise<{ id: string }> }

/**
 * GET /api/admin/werkzeugkiste/ablaeufe/:id/loesungen (PROJ-136) — Lösungsblatt eines eigenen Materials,
 * immer aus der zuletzt übernommenen Fassung (nie aus dem Entwurf). Nur lesend, nichts wird gespeichert.
 */
export async function GET(_request: Request, { params }: Kontext) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const zeile = await ladeEigenenAblauf(auth.supabase, (await params).id)
  if (!zeile || zeile.owner_id !== auth.user.id) return fehler('Dieses Material gibt es nicht mehr.', 404)
  const erst = erstVeroeffentlichen(zeile)
  if (erst) return erst
  if (!editierbar(zeile)) return fehler(NUR_SEITE, 400)
  if (!zeile.antwort) return fehler(KEINE_GRUNDLAGE, 409, 'Baue die Einheit neu, dann gibt es auch die Lösungen.')

  return loesungsblattAntwort(createServiceClient(), {
    ownerId: zeile.owner_id,
    ablaufId: zeile.id,
    titel: titelVon(zeile),
    werkzeug: zeile.werkzeug,
    antwort: zeile.antwort,
    einstellungen: zeile.einstellungen as Record<string, unknown> | null,
    entwurfOffen: !!zeile.hat_entwurf,
  })
}
