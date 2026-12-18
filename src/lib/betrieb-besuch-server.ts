import type { SupabaseClient } from '@supabase/supabase-js'
import { duelName, shownName, type NameFields } from './display-name'
import { loadBannedIds } from './duell-server'
import { berlinDay } from './streak-rules'
import { getLevelFromXp } from './xp-utils'
import {
  BESUCH_MAX_PRO_TAG,
  BESUCHER_SEITE,
  REAKTIONEN,
  anzeigeAb,
  aufbewahrenAb,
  fasseZusammen,
  istBesuchbar,
  istReaktion,
  tagWort,
  type BesuchPerson,
  type BesuchZeile,
  type BesucherListe,
  type BesuchsUebersicht,
  type Reaktion,
} from './betrieb-besuch'

/**
 * Datenzugriff für „Betriebe besuchen & reagieren“ (PROJ-162). Alles über den
 * Service-Schlüssel: Der Browser hat auf `betrieb_besuche` keinerlei Rechte,
 * deshalb prüft jede Funktion selbst, wer was darf.
 */

export type BesuchPersonMitName = BesuchPerson & NameFields & { total_xp: number | null }

export const BESUCH_PERSON_COLS =
  'id, role, department_id, leaderboard_opt_out, betrieb_besuche_erlaubt, display_name, pseudonym, show_real_name, total_xp'

export async function ladeBesuchPersonen(service: SupabaseClient, ids: string[]): Promise<Map<string, BesuchPersonMitName>> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (unique.length === 0) return new Map()
  const { data, error } = await service.from('profiles').select(BESUCH_PERSON_COLS).in('id', unique).limit(unique.length)
  if (error) throw new Error(`[betrieb-besuch] profiles: ${error.message}`)
  return new Map(((data ?? []) as BesuchPersonMitName[]).map((p) => [p.id, p]))
}

/** Zahl der platzierten Gegenstände je Person (Datenbank-Funktion, zählt nur) */
export async function ladePlatziertAnzahl(service: SupabaseClient, ids: string[]): Promise<Map<string, number>> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (unique.length === 0) return new Map()
  const { data, error } = await service.rpc('betrieb_platziert_anzahl', { p_ids: unique })
  if (error) throw new Error(`[betrieb-besuch] platziert: ${error.message}`)
  return new Map(((data ?? []) as { user_id: string; anzahl: number }[]).map((r) => [r.user_id, Number(r.anzahl) || 0]))
}

/**
 * Wer aus `kandidaten` darf vom Betrachter besucht werden? Für die Rangliste:
 * ohne Sperr-Prüfung (eine Abfrage je Person wäre zu teuer, siehe Tech Design C 3);
 * die Besuchsseite prüft sie beim Öffnen. Bei Fehlern: niemand (Knopf fehlt).
 */
export async function besuchbareIds(
  service: SupabaseClient,
  betrachterId: string,
  personen: Map<string, BesuchPerson>,
  kandidaten: string[],
): Promise<Set<string>> {
  const betrachter = personen.get(betrachterId)
  if (betrachter?.role !== 'student') return new Set()
  const vorauswahl = kandidaten.filter((id) =>
    istBesuchbar({ besucher: betrachter, besitzer: personen.get(id), platziert: Number.MAX_SAFE_INTEGER }),
  )
  if (vorauswahl.length === 0) return new Set()
  try {
    const anzahl = await ladePlatziertAnzahl(service, vorauswahl)
    return new Set(
      vorauswahl.filter((id) =>
        istBesuchbar({ besucher: betrachter, besitzer: personen.get(id), platziert: anzahl.get(id) ?? 0 }),
      ),
    )
  } catch (err) {
    console.error('[besuchbareIds]', err)
    return new Set()
  }
}

export type BesuchPruefung =
  | { ok: true; besitzer: BesuchPersonMitName }
  | { ok: false; status: 404 | 500 }

/** Volle Prüfung für Besuchsseite und Reaktion, mit Sperre beider Konten */
export async function pruefeBesuch(service: SupabaseClient, besucherId: string, besitzerId: string): Promise<BesuchPruefung> {
  if (besucherId === besitzerId) return { ok: false, status: 404 }
  try {
    const personen = await ladeBesuchPersonen(service, [besucherId, besitzerId])
    const besucher = personen.get(besucherId)
    const besitzer = personen.get(besitzerId)
    // Erst die günstigen Regeln, dann zählen und Sperren nachsehen
    if (!besitzer || !istBesuchbar({ besucher, besitzer, platziert: Number.MAX_SAFE_INTEGER })) {
      return { ok: false, status: 404 }
    }
    const [anzahl, gesperrt] = await Promise.all([
      ladePlatziertAnzahl(service, [besitzerId]),
      loadBannedIds(service as never, [besucherId, besitzerId]),
    ])
    const ok = istBesuchbar({ besucher, besitzer, platziert: anzahl.get(besitzerId) ?? 0, gesperrt: gesperrt.size > 0 })
    return ok ? { ok: true, besitzer } : { ok: false, status: 404 }
  } catch (err) {
    console.error('[pruefeBesuch]', err)
    return { ok: false, status: 500 }
  }
}

export type EintragErgebnis = 'ok' | 'genug' | 'fehler'

/**
 * Besuch für heute eintragen (oder nur „zuletzt besucht“ setzen). Mit
 * `reaktion` (auch `null` = zurücknehmen) wird zugleich die Reaktion gesetzt.
 * Ein Eintrag je Besucher, Betrieb und Berliner Tag; höchstens 20 verschiedene
 * Betriebe je Tag. Doppeltipps landen im selben Eintrag (Upsert auf den Schlüssel).
 */
export async function trageBesuchEin(
  service: SupabaseClient,
  besucherId: string,
  besitzerId: string,
  jetzt: Date = new Date(),
  reaktion?: Reaktion | null,
): Promise<EintragErgebnis> {
  const tag = berlinDay(jetzt)
  const heute = await service
    .from('betrieb_besuche')
    .select('besitzer_id')
    .eq('besucher_id', besucherId)
    .eq('tag', tag)
    .limit(BESUCH_MAX_PRO_TAG + 1)
  if (heute.error) {
    console.error('[trageBesuchEin] zählen', heute.error)
    return 'fehler'
  }
  const besucht = ((heute.data ?? []) as { besitzer_id: string }[]).map((r) => r.besitzer_id)
  if (!besucht.includes(besitzerId) && besucht.length >= BESUCH_MAX_PRO_TAG) return 'genug'

  const zeit = jetzt.toISOString()
  const zeile: Record<string, unknown> = {
    besucher_id: besucherId,
    besitzer_id: besitzerId,
    tag,
    letzter_besuch_at: zeit,
  }
  if (reaktion !== undefined) {
    zeile.reaktion = reaktion
    zeile.reaktion_at = reaktion ? zeit : null
  }
  // Nicht genannte Spalten (erster Besuch, Reaktion beim reinen Besuch) bleiben erhalten
  const { error } = await service.from('betrieb_besuche').upsert(zeile, { onConflict: 'besucher_id,besitzer_id,tag' })
  if (error) {
    console.error('[trageBesuchEin] speichern', error)
    return 'fehler'
  }
  return 'ok'
}

/** Meine Reaktion von heute auf diesen Betrieb */
export async function ladeHeutigeReaktion(
  service: SupabaseClient,
  besucherId: string,
  besitzerId: string,
  jetzt: Date = new Date(),
): Promise<Reaktion | null> {
  const { data } = await service
    .from('betrieb_besuche')
    .select('reaktion')
    .eq('besucher_id', besucherId)
    .eq('besitzer_id', besitzerId)
    .eq('tag', berlinDay(jetzt))
    .maybeSingle()
  const r = (data as { reaktion: string | null } | null)?.reaktion
  return istReaktion(r) ? r : null
}

/** Name und Level des Besitzers für den Kopf der Besuchsseite */
export function besitzerKopf(p: BesuchPersonMitName) {
  return { id: p.id, name: shownName(p) ?? 'Unbekannt', level: getLevelFromXp(p.total_xp ?? 0) }
}

const ZEILEN_COLS = 'besucher_id, tag, reaktion, erster_besuch_at, letzter_besuch_at'
/** Obergrenze für die Zusammenfassung (20 Besuche/Tag × 265 Konten wären weit darüber) */
const UEBERSICHT_MAX = 2000

async function ladeGesehen(service: SupabaseClient, besitzerId: string): Promise<string | null> {
  const { data, error } = await service
    .from('profiles')
    .select('betrieb_besucher_gesehen_at')
    .eq('id', besitzerId)
    .maybeSingle()
  if (error) throw new Error(`[betrieb-besuch] gesehen: ${error.message}`)
  return (data as { betrieb_besucher_gesehen_at: string | null } | null)?.betrieb_besucher_gesehen_at ?? null
}

/** Karte auf „Heute“: Besuche und Reaktionen der letzten 7 Tage, „Neu“ */
export async function ladeUebersicht(service: SupabaseClient, besitzerId: string, jetzt: Date = new Date()): Promise<BesuchsUebersicht> {
  const [zeilen, gesehen] = await Promise.all([
    service
      .from('betrieb_besuche')
      .select(ZEILEN_COLS)
      .eq('besitzer_id', besitzerId)
      .gte('tag', anzeigeAb(berlinDay(jetzt)))
      .limit(UEBERSICHT_MAX),
    ladeGesehen(service, besitzerId),
  ])
  if (zeilen.error) throw new Error(`[betrieb-besuch] übersicht: ${zeilen.error.message}`)
  return fasseZusammen((zeilen.data ?? []) as BesuchZeile[], gesehen)
}

/** Besucherliste der letzten 7 Tage, neueste zuerst, seitenweise */
export async function ladeBesucherListe(
  service: SupabaseClient,
  besitzerId: string,
  offset: number,
  jetzt: Date = new Date(),
): Promise<BesucherListe> {
  const heute = berlinDay(jetzt)
  const [zeilenRes, gesehen] = await Promise.all([
    service
      .from('betrieb_besuche')
      .select(ZEILEN_COLS)
      .eq('besitzer_id', besitzerId)
      .gte('tag', anzeigeAb(heute))
      .order('letzter_besuch_at', { ascending: false })
      .range(offset, offset + BESUCHER_SEITE),
    ladeGesehen(service, besitzerId),
  ])
  if (zeilenRes.error) throw new Error(`[betrieb-besuch] liste: ${zeilenRes.error.message}`)
  const alle = (zeilenRes.data ?? []) as BesuchZeile[]
  const seite = alle.slice(0, BESUCHER_SEITE)
  const personen = await ladeBesuchPersonen(service, seite.map((z) => z.besucher_id))
  const gesehenMs = gesehen ? Date.parse(gesehen) : null
  return {
    eintraege: seite.map((z) => {
      const p = personen.get(z.besucher_id)
      return {
        // Wie im Duell: Opt-out erscheint als Pseudonym, nie mit Klarnamen
        name: p ? duelName(p) : 'Unbekannt',
        reaktion: istReaktion(z.reaktion) ? z.reaktion : null,
        tag: z.tag,
        tag_wort: tagWort(z.tag, heute),
        neu: gesehenMs == null || Date.parse(z.erster_besuch_at) > gesehenMs,
      }
    }),
    has_more: alle.length > BESUCHER_SEITE,
  }
}

/** Liste geöffnet: Marke „Neu“ zurücksetzen */
export async function setzeGesehen(service: SupabaseClient, besitzerId: string, jetzt: Date = new Date()): Promise<boolean> {
  const { error } = await service
    .from('profiles')
    .update({ betrieb_besucher_gesehen_at: jetzt.toISOString() })
    .eq('id', besitzerId)
  if (error) console.error('[setzeGesehen]', error)
  return !error
}

/** Nächtliche Aufgabe: Einträge älter als 30 Tage löschen */
export async function raeumeBesucheAuf(service: SupabaseClient, jetzt: Date = new Date()): Promise<boolean> {
  const { error } = await service.from('betrieb_besuche').delete().lt('tag', aufbewahrenAb(berlinDay(jetzt)))
  if (error) console.error('[raeumeBesucheAuf]', error)
  return !error
}

/** Zahlen für die Nutzer-Detailseite (Super-Admin), letzte 30 Tage */
export async function ladeBesuchsZahlen(service: SupabaseClient, userId: string) {
  const [bekommen, gemacht, reaktionen] = await Promise.all([
    service.from('betrieb_besuche').select('tag', { count: 'exact', head: true }).eq('besitzer_id', userId),
    service.from('betrieb_besuche').select('tag', { count: 'exact', head: true }).eq('besucher_id', userId),
    service
      .from('betrieb_besuche')
      .select('tag', { count: 'exact', head: true })
      .eq('besucher_id', userId)
      .in('reaktion', [...REAKTIONEN]),
  ])
  return {
    besucheBekommen: bekommen.count ?? 0,
    besucheGemacht: gemacht.count ?? 0,
    reaktionenGesendet: reaktionen.count ?? 0,
  }
}
