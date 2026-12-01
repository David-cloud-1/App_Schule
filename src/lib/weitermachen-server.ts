import type { SupabaseClient } from '@supabase/supabase-js'
import { berechneFortschritt, checklisteHref } from '@/lib/checklisten/liste'
import { findeCheckliste } from '@/lib/checklisten/listen'
import { WEITERMACHEN_MAX, type WeitermachenEintrag } from '@/lib/weitermachen'
import { ablaufHref } from '@/lib/werkzeugkiste'
import { bearbeitenHref } from '@/lib/werkzeugkiste-editor'
import { LISTEN_SPALTEN, zeileZuMaterial, type ListenZeile } from '@/lib/werkzeugkiste-materialien-server'
import { ABLAUF_TABELLE } from '@/lib/werkzeugkiste-server'

/**
 * PROJ-140: Server-Seite von „Weitermachen“. Jede Quelle wird einzeln gelesen;
 * fällt eine aus, erscheinen die anderen. Überall gilt der Zeilenschutz der
 * Person, und zusätzlich die Bedingung auf das eigene Konto (der Super-Admin
 * sähe sonst alle Nachweise). Nur in API-Routen verwenden.
 */

async function nachweise(supabase: SupabaseClient, userId: string, bereiche: string[] | null): Promise<WeitermachenEintrag[]> {
  let abfrage = supabase
    .from('graded_assessments')
    .select('id, title, last_edited_at')
    .eq('created_by', userId)
    .eq('status', 'draft')
  if (bereiche) abfrage = abfrage.in('department_id', bereiche)
  const { data, error } = await abfrage.order('last_edited_at', { ascending: false }).limit(WEITERMACHEN_MAX)
  if (error) throw error
  return ((data ?? []) as { id: string; title: string; last_edited_at: string }[]).map((a) => ({
    art: 'nachweis',
    id: a.id,
    titel: a.title,
    zuletzt: a.last_edited_at,
    href: `/admin/leistungsnachweise/${encodeURIComponent(a.id)}`,
  }))
}

/** Laufende Abläufe mit eingelesenem Skript, die noch nicht verfallen sind */
async function ablaeufe(supabase: SupabaseClient, userId: string): Promise<WeitermachenEintrag[]> {
  const { data, error } = await supabase
    .from(ABLAUF_TABELLE)
    .select(LISTEN_SPALTEN)
    .eq('owner_id', userId)
    .eq('status', 'laeuft')
    .not('kennzahlen', 'is', null)
    .gt('laeuft_ab_am', new Date().toISOString())
    .order('updated_at', { ascending: false })
    .limit(WEITERMACHEN_MAX)
  if (error) throw error
  return ((data ?? []) as unknown as ListenZeile[]).map((z) => {
    const m = zeileZuMaterial(z)
    return { art: 'ablauf', id: m.id, titel: m.titel, zuletzt: z.updated_at, href: ablaufHref(m.id, m.schritt) }
  })
}

/** Fertiges Material mit nicht übernommenem Entwurf im Baukasten */
async function seiten(supabase: SupabaseClient, userId: string): Promise<WeitermachenEintrag[]> {
  const { data, error } = await supabase
    .from(ABLAUF_TABELLE)
    .select(`${LISTEN_SPALTEN}, entwurf_am`)
    .eq('owner_id', userId)
    .eq('status', 'fertig')
    .eq('hat_entwurf', true)
    .order('entwurf_am', { ascending: false, nullsFirst: false })
    .limit(WEITERMACHEN_MAX)
  if (error) throw error
  return ((data ?? []) as unknown as (ListenZeile & { entwurf_am: string | null })[]).map((z) => {
    const m = zeileZuMaterial(z)
    return { art: 'seite', id: m.id, titel: m.titel, zuletzt: z.entwurf_am ?? z.updated_at, href: bearbeitenHref(m.id) }
  })
}

interface DurchlaufZeile {
  id: string
  checkliste: string
  variante: string | null
  checklisten_haken: { schritt: string; erledigt_am: string }[] | null
}

/** Offener Durchlauf mit mindestens einem Haken, der noch nicht fertig ist */
async function checklisten(supabase: SupabaseClient, userId: string): Promise<WeitermachenEintrag[]> {
  const { data, error } = await supabase
    .from('checklisten_durchlaeufe')
    .select('id, checkliste, variante, checklisten_haken(schritt, erledigt_am)')
    .eq('owner_id', userId)
    .is('archiviert_am', null)
    .limit(100)
  if (error) throw error
  return ((data ?? []) as unknown as DurchlaufZeile[]).flatMap((d): WeitermachenEintrag[] => {
    const liste = findeCheckliste(d.checkliste)
    const haken = d.checklisten_haken ?? []
    if (!liste || haken.length === 0) return []
    const f = berechneFortschritt(liste, d.variante, haken.map((h) => h.schritt))
    if (f.erledigt === 0 || f.fertig) return []
    const zuletzt = haken.reduce((neu, h) => (Date.parse(h.erledigt_am) > Date.parse(neu) ? h.erledigt_am : neu), haken[0].erledigt_am)
    return [{ art: 'checkliste', id: d.id, titel: liste.titel, zuletzt, href: checklisteHref(liste.id) }]
  })
}

/** Neueste zuerst, höchstens vier. `null`, wenn keine Quelle lesbar war. */
export async function ladeWeitermachen(
  supabase: SupabaseClient,
  userId: string,
  bereiche: string[] | null,
): Promise<WeitermachenEintrag[] | null> {
  const quellen = await Promise.allSettled([
    nachweise(supabase, userId, bereiche),
    ablaeufe(supabase, userId),
    seiten(supabase, userId),
    checklisten(supabase, userId),
  ])
  for (const q of quellen) if (q.status === 'rejected') console.error('[weitermachen]', q.reason)
  if (quellen.every((q) => q.status === 'rejected')) return null
  return quellen
    .flatMap((q) => (q.status === 'fulfilled' ? q.value : []))
    .sort((a, b) => Date.parse(b.zuletzt) - Date.parse(a.zuletzt))
    .slice(0, WEITERMACHEN_MAX)
}
