import { NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { ABLAUF_TABELLE, fehler, ungueltig } from '@/lib/werkzeugkiste-server'
import {
  aendereAusgeblendete,
  ausgeblendeteVon,
  editorZeileOderFehler,
  hinweiseSchema,
} from '@/lib/werkzeugkiste-editor-server'

type Kontext = { params: Promise<{ id: string }> }

/**
 * PUT …/ablaeufe/:id/editor/hinweise (PROJ-156, E2) — „Passt so“ bei einem
 * Verbesserungsvorschlag: Er gilt für dieses Material als erledigt, bis sich die
 * betroffene Stelle ändert. `einblenden` nimmt das zurück (Toast „Rückgängig“).
 * Gehört zum Material, nicht zum Entwurf: legt nie einen Entwurf an.
 */
export async function PUT(request: Request, { params }: Kontext) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const eingabe = hinweiseSchema.safeParse(await request.json().catch(() => null))
  if (!eingabe.success) return ungueltig(eingabe.error)
  const { zeile, antwort } = await editorZeileOderFehler(auth.supabase, (await params).id)
  if (!zeile) return antwort

  const liste = aendereAusgeblendete(ausgeblendeteVon(zeile), eingabe.data.aktion, eingabe.data.hinweis)
  const { data, error } = await auth.supabase
    .from(ABLAUF_TABELLE)
    .update({ ausgeblendete_hinweise: liste })
    .eq('id', zeile.id)
    .select('id')
    .maybeSingle()
  if (error || !data) return fehler('Das hat nicht geklappt. Bitte versuche es erneut.', 500)
  return NextResponse.json({ ausgeblendet: liste })
}
