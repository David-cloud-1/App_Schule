import { NextResponse } from 'next/server'
import { relevanteWoerter } from '@/lib/schnellsuche'
import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import type { RegalFilterwerte, RegalListe } from '@/lib/werkzeugkiste-regal'
import { REGAL_LIMIT, regalAbfrageSchema, zeileZuKarte, type RegalZeile } from '@/lib/werkzeugkiste-regal-server'
import { createServiceClient } from '@/lib/supabase-server'
import { fehler, ungueltig } from '@/lib/werkzeugkiste-server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { RegalKarte } from '@/lib/werkzeugkiste-regal'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** So viele Seiten zu je 100 Karten werden höchstens nach dem Eintrag durchsucht */
const EINZELN_SEITEN = 20

/** Karte mit dieser Freigabe-Kennung, `null` = nicht (mehr) sichtbar, `undefined` = Fehler */
async function findeImRegal(supabase: SupabaseClient, id: string): Promise<RegalKarte | null | undefined> {
  for (let s = 0; s < EINZELN_SEITEN; s++) {
    const { data, error } = await supabase.rpc('regal_liste', {
      p_suche: null,
      p_fach: null,
      p_werkzeug: null,
      p_sort: 'neueste',
      p_limit: 100,
      p_offset: s * 100,
    })
    if (error) return undefined
    const zeilen = (Array.isArray(data) ? data : []) as RegalZeile[]
    const treffer = zeilen.find((z) => z.freigabe_id === id)
    if (treffer) return zeileZuKarte(treffer)
    if (zeilen.length < 100) return null
  }
  return null
}

/**
 * GET /api/admin/werkzeugkiste/regal (PROJ-53) — das Regal des Kollegiums:
 * eine Seite schmaler Karten (nie Skript, Prompt oder Antwort) mit Suche,
 * Fach- und Werkzeugfilter und Sortierung. Wer was sieht, entscheidet allein
 * die Datenbankfunktion regal_liste. PROJ-149: dazu Filter „Von“ und Sortierung
 * nach Titel und Fach. PROJ-150: Filter „nur mit meinem Link“. Bei der ersten Seite kommen die
 * Filterwerte (nur, was im sichtbaren Regal vorkommt) mit.
 */
export async function GET(request: Request) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error

  const params = new URL(request.url).searchParams
  const parsed = regalAbfrageSchema.safeParse({
    suche: params.get('suche') ?? undefined,
    fach: params.get('fach') || undefined,
    werkzeug: params.get('werkzeug') || undefined,
    sortierung: params.get('sortierung') ?? undefined,
    von: params.get('von') ?? undefined,
    link: params.get('link') ?? undefined,
    seite: params.get('seite') ?? undefined,
  })
  if (!parsed.success) return ungueltig(parsed.error)
  const { suche, fach, werkzeug, sortierung, von: herkunft, link, seite } = parsed.data

  // PROJ-141: genau ein Eintrag (Treffer der Schnellsuche). Gleiche Sichtbarkeit wie die Liste:
  // gesucht wird nur in dem, was regal_liste dieser Person zeigt.
  const einzeln = params.get('id')
  if (einzeln !== null) {
    if (!UUID.test(einzeln)) return fehler('Diesen Eintrag gibt es nicht.', 400)
    const karte = await findeImRegal(auth.supabase, einzeln)
    if (karte === undefined) return fehler('Das Regal konnte gerade nicht geladen werden.', 500)
    const antwort: RegalListe = { eintraege: karte ? [karte] : [], gesamt: karte ? 1 : 0, hatMehr: false }
    return NextResponse.json(antwort, { headers: { 'Cache-Control': 'no-store' } })
  }

  const von = (seite - 1) * REGAL_LIMIT
  const { data, error } = await auth.supabase.rpc('regal_liste', {
    p_suche: suche && relevanteWoerter(suche),
    p_fach: fach ?? null,
    p_werkzeug: werkzeug ?? null,
    p_sort: sortierung,
    p_limit: REGAL_LIMIT,
    p_offset: von,
    p_von: herkunft,
    p_nur_mein_link: link === 'mein',
  })
  if (error) return fehler('Das Regal konnte gerade nicht geladen werden.', 500)

  const zeilen = (Array.isArray(data) ? data : []) as RegalZeile[]
  const eintraege = zeilen.map(zeileZuKarte)
  // Kürzel nur zu Fächern sichtbarer Karten nachladen (PROJ-135). Ohne Kürzel bleibt der volle Name.
  const fachIds = [...new Set(eintraege.map((k) => k.fachId).filter((id): id is string => !!id))]
  if (fachIds.length > 0) {
    const { data: faecher } = await createServiceClient().from('subjects').select('id, code').in('id', fachIds)
    const kuerzel = new Map(((faecher ?? []) as { id: string; code: string | null }[]).map((f) => [f.id, f.code]))
    for (const k of eintraege) k.fachCode = (k.fachId && kuerzel.get(k.fachId)) || null
  }
  const gesamt = zeilen.length > 0 ? Number(zeilen[0].gesamt) || eintraege.length : 0

  const antwort: RegalListe = { eintraege, gesamt, hatMehr: von + eintraege.length < gesamt }
  // Nur der Super-Admin bekommt die Moderationsansicht (die Schnittstellen dafür prüfen es selbst noch einmal)
  if (seite === 1 && auth.isSuperAdmin) antwort.moderation = true

  if (seite === 1) {
    const { data: werte } = await auth.supabase.rpc('regal_filterwerte')
    const filter: RegalFilterwerte = { faecher: [], werkzeuge: [] }
    for (const w of (Array.isArray(werte) ? werte : []) as { art: string; schluessel: string; bezeichnung: string }[]) {
      if (w.art === 'fach') filter.faecher.push({ id: w.schluessel, name: w.bezeichnung })
      else if (w.art === 'werkzeug') filter.werkzeuge.push(w.schluessel)
    }
    filter.faecher.sort((a, b) => a.name.localeCompare(b.name, 'de'))
    antwort.filter = filter
  }

  return NextResponse.json(antwort, { headers: { 'Cache-Control': 'no-store' } })
}
