import { NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { artAusAnfrage, idSchema, linkZuStand } from '@/lib/werkzeugkiste-links-server'
import { ausgabePfad, fehler, leseAdresse } from '@/lib/werkzeugkiste-server'
import type { SupabaseClient } from '@supabase/supabase-js'

type Kontext = { params: Promise<{ id: string }> }

const NICHT_IM_REGAL = 'Dieses Material ist nicht mehr im Regal.'
const KEIN_HALT = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const KOPF = { 'Cache-Control': 'no-store' }

/**
 * Link für Azubis zu einem Regal-Eintrag (PROJ-150). Angesprochen über die
 * Freigabe, nicht über das Material: Wer das Material nur im Regal sieht, darf
 * das Material selbst nicht lesen. Alle Prüfungen (sieht das Material im Regal,
 * Interaktive Seite, höchstens ein aktiver Link je Person) liegen in den
 * Datenbankfunktionen. Bei eigenem Material ist es derselbe Link wie in
 * „Meine Materialien“ (PROJ-67).
 *
 *   GET     eigener aktiver Link (`link: null` = keiner), dazu `dateiFehlt`
 *   POST    Link erzeugen; gibt es schon einen aktiven, kommt dieser zurück
 *   DELETE  eigenen Link abschalten (wirkt sofort, der Code bleibt tot)
 *
 * PROJ-151: `?art=loesungen` meint den Lösungslink. Das Lösungsblatt entsteht aus dem
 * gespeicherten Inhalt und braucht die Datei nicht: `dateiFehlt` ist dort immer false.
 */

function fehlerAusFunktion(error: { code?: string; message?: string }) {
  if (error.code === 'P0001' && error.message) return fehler(error.message, 409)
  if (error.code === 'P0002' || error.code === '42501') return fehler(NICHT_IM_REGAL, 404)
  return fehler(KEIN_HALT, 500)
}

function antwortAusDaten(roh: unknown) {
  const r = (roh && typeof roh === 'object' ? roh : {}) as { eigen?: unknown; link?: unknown }
  return { eigen: r.eigen === true, link: linkZuStand(r.link) }
}

/** Liegt die fertige Seite im Speicher? Ohne Datei liefert auch ein aktiver Link nichts aus. */
async function dateiFehlt(supabase: SupabaseClient, freigabeId: string): Promise<boolean> {
  const { data } = await supabase.rpc('regal_anpassen_quelle', { p_freigabe_id: freigabeId })
  const q = (Array.isArray(data) ? data[0] : null) as { ablauf_id: string; owner_id: string } | null
  if (!q) return false
  return !(await leseAdresse(createServiceClient(), ausgabePfad(q.owner_id, q.ablauf_id)))
}

async function pruefen(request: Request, params: Kontext['params']) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return { antwort: auth.error }
  const art = artAusAnfrage(request)
  if (!art) return { antwort: fehler('Unbekannte Art des Links.', 400) }
  const id = (await params).id
  if (!idSchema.safeParse(id).success) return { antwort: fehler(NICHT_IM_REGAL, 404) }
  return { auth, id, art }
}

export async function GET(request: Request, { params }: Kontext) {
  const p = await pruefen(request, params)
  if (!p.auth) return p.antwort
  const { data, error } = await p.auth.supabase.rpc('regal_link_lesen', { p_freigabe_id: p.id, p_art: p.art })
  if (error) return fehlerAusFunktion(error)
  const stand = antwortAusDaten(data)
  const fehlt = p.art === 'azubis' ? await dateiFehlt(p.auth.supabase, p.id) : false
  return NextResponse.json({ ...stand, dateiFehlt: fehlt }, { headers: KOPF })
}

export async function POST(request: Request, { params }: Kontext) {
  const p = await pruefen(request, params)
  if (!p.auth) return p.antwort
  // Ohne Datei gäbe es einen Azubi-Link, der nie etwas zeigt (das Lösungsblatt braucht sie nicht)
  if (p.art === 'azubis' && (await dateiFehlt(p.auth.supabase, p.id))) {
    return fehler('Die Datei fehlt. Ein Link ist gerade nicht möglich.', 409)
  }
  const { data, error } = await p.auth.supabase.rpc('regal_link_erzeugen', { p_freigabe_id: p.id, p_art: p.art })
  if (error) return fehlerAusFunktion(error)
  const stand = antwortAusDaten(data)
  if (!stand.link) return fehler(KEIN_HALT, 500)
  return NextResponse.json({ ...stand, dateiFehlt: false }, { headers: KOPF })
}

export async function DELETE(request: Request, { params }: Kontext) {
  const p = await pruefen(request, params)
  if (!p.auth) return p.antwort
  const { error } = await p.auth.supabase.rpc('regal_link_abschalten', { p_freigabe_id: p.id, p_art: p.art })
  if (error) return fehlerAusFunktion(error)
  return NextResponse.json({ ok: true }, { headers: KOPF })
}
