import { z } from 'zod'
import type { BetriebStand } from './betrieb-stand'
import { addDays } from './streak-rules'

/**
 * Betriebe besuchen & reagieren (PROJ-162): feste Werte, Eingaben und reine
 * Regeln. Ohne Datenbank, damit Server, Browser und Tests gleich rechnen.
 */

/** Ab so vielen platzierten Gegenständen ist ein Betrieb besuchbar */
export const BESUCH_MIN_GEGENSTAENDE = 5
/** Höchstens so viele verschiedene Betriebe je Person und Berliner Tag */
export const BESUCH_MAX_PRO_TAG = 20
/** Karte und Liste zeigen die letzten 7 Tage (heute eingeschlossen) */
export const BESUCH_ANZEIGE_TAGE = 7
/** Danach löscht die nächtliche Aufgabe die Einträge */
export const BESUCH_AUFBEWAHREN_TAGE = 30
/** Einträge je Seite in der Besucherliste */
export const BESUCHER_SEITE = 50
/** Zusätzliche Ranglistenplätze je „Mehr zeigen“ */
export const RANGLISTE_SEITE = 20

export const REAKTIONEN = ['daumen', 'feuer', 'wow', 'lkw'] as const
export type Reaktion = (typeof REAKTIONEN)[number]

/** Zeichen und Text für Screenreader je Reaktion */
export const REAKTION_ANZEIGE: Record<Reaktion, { emoji: string; label: string }> = {
  daumen: { emoji: '👍', label: 'Daumen hoch' },
  feuer: { emoji: '🔥', label: 'Feuer' },
  wow: { emoji: '😮', label: 'Wow' },
  lkw: { emoji: '🚛', label: 'Lkw' },
}

export function istReaktion(x: unknown): x is Reaktion {
  return typeof x === 'string' && (REAKTIONEN as readonly string[]).includes(x)
}

// ── Wörter ─────────────────────────────────────────────────────────────────

/** Sächliche Hof-Namen („das Resort“); alle anderen sind männlich („der Betrieb“, „der Hof“) */
const HOF_SAECHLICH = new Set(['Resort'])

/** „meinen Betrieb“ / „mein Resort“ (Akkusativ, für „… ansehen“) */
export function hofAkkusativ(hof: string, wer: 'mein' | 'dein'): string {
  return `${HOF_SAECHLICH.has(hof) ? wer : `${wer}en`} ${hof}`
}

// ── Sätze (Spec) ───────────────────────────────────────────────────────────
export const NICHT_BESUCHBAR = 'Dieser Betrieb ist gerade nicht zu besuchen.'
export const GENUG_BESUCHT = 'Für heute hast du genug besucht – morgen geht’s weiter.'

// ── Eingaben ───────────────────────────────────────────────────────────────
export const BesitzerIdSchema = z.string().uuid()
/** `null` nimmt die Reaktion von heute zurück */
export const ReaktionRequestSchema = z.object({ reaktion: z.enum(REAKTIONEN).nullable() })
export const BesucheErlaubtRequestSchema = z.object({ erlaubt: z.boolean() })
export const BesucherListeSchema = z.object({ offset: z.coerce.number().int().min(0).max(10_000).default(0) })

// ── Regel „besuchbar“ ──────────────────────────────────────────────────────

/** Was über Besucher und Besitzer bekannt sein muss */
export interface BesuchPerson {
  id: string
  role: string | null
  department_id: string | null
  leaderboard_opt_out?: boolean | null
  betrieb_besuche_erlaubt?: boolean | null
}

export interface BesuchbarEingabe {
  besucher: BesuchPerson | null | undefined
  besitzer: BesuchPerson | null | undefined
  /** Zahl der platzierten Gegenstände des Besitzers */
  platziert: number
  /** Besucher oder Besitzer gesperrt */
  gesperrt?: boolean
}

/**
 * Darf der Besucher diesen Betrieb sehen? Eine Regel für Ranglisten-Knopf,
 * Besuchsseite und Reaktion. Warum nicht, verlässt den Server nie.
 */
export function istBesuchbar({ besucher, besitzer, platziert, gesperrt }: BesuchbarEingabe): boolean {
  if (!besucher || !besitzer) return false
  if (besucher.id === besitzer.id) return false
  if (besucher.role !== 'student' || besitzer.role !== 'student') return false
  if (!besucher.department_id || besucher.department_id !== besitzer.department_id) return false
  if (besitzer.leaderboard_opt_out) return false
  if (besitzer.betrieb_besuche_erlaubt === false) return false
  if (platziert < BESUCH_MIN_GEGENSTAENDE) return false
  if (gesperrt) return false
  return true
}

// ── Welt für Besucher ──────────────────────────────────────────────────────

/**
 * Nur, was ein Besucher sehen soll: gesetzte Gegenstände und frei laufende
 * Tiere. Kein Lager, keine Beschreibung, kein „bis zum nächsten Land“.
 */
export function weltFuerBesucher(stand: BetriebStand): BetriebStand {
  return {
    seite: stand.seite,
    items: stand.items
      .filter((i) => i.lebewesen || (i.x != null && i.y != null))
      .map((i) => ({ ...i, description: '' })),
    bis_naechstes_land: null,
  }
}

// ── Besitzer-Karte ─────────────────────────────────────────────────────────

export interface BesuchZeile {
  besucher_id: string
  tag: string
  reaktion: string | null
  erster_besuch_at: string
  letzter_besuch_at: string
}

export interface BesuchsUebersicht {
  /** Besuche der letzten 7 Tage (je Besucher und Tag einer) */
  besuche: number
  /** Reaktionen der letzten 7 Tage, häufigste zuerst */
  reaktionen: { reaktion: Reaktion; anzahl: number }[]
  /** Neue Besuche seit dem letzten Öffnen der Liste */
  neu: boolean
}

/** Erster Tag des 7-Tage-Fensters (heute = letzter Tag) */
export function anzeigeAb(heute: string): string {
  return addDays(heute, -(BESUCH_ANZEIGE_TAGE - 1))
}

/** Löschgrenze: Einträge vor diesem Tag werden entfernt */
export function aufbewahrenAb(heute: string): string {
  return addDays(heute, -(BESUCH_AUFBEWAHREN_TAGE - 1))
}

export function fasseZusammen(zeilen: BesuchZeile[], gesehenAt: string | null): BesuchsUebersicht {
  const zaehler = new Map<Reaktion, number>()
  for (const z of zeilen) {
    if (istReaktion(z.reaktion)) zaehler.set(z.reaktion, (zaehler.get(z.reaktion) ?? 0) + 1)
  }
  const gesehen = gesehenAt ? Date.parse(gesehenAt) : null
  return {
    besuche: zeilen.length,
    reaktionen: [...zaehler]
      .map(([reaktion, anzahl]) => ({ reaktion, anzahl }))
      .sort((a, b) => b.anzahl - a.anzahl || REAKTIONEN.indexOf(a.reaktion) - REAKTIONEN.indexOf(b.reaktion)),
    neu: zeilen.some((z) => gesehen == null || Date.parse(z.erster_besuch_at) > gesehen),
  }
}

/** „heute“, „gestern“ oder der Wochentag (Berliner Tage, Format JJJJ-MM-TT) */
export function tagWort(tag: string, heute: string): string {
  if (tag === heute) return 'heute'
  if (tag === addDays(heute, -1)) return 'gestern'
  return new Intl.DateTimeFormat('de-DE', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${tag}T12:00:00Z`))
}

// ── Antworten ──────────────────────────────────────────────────────────────

export interface BesuchAntwort {
  besitzer: { id: string; name: string; level: number }
  welt: BetriebStand
  /** Meine Reaktion von heute */
  reaktion: Reaktion | null
}

export interface BesucherEintrag {
  name: string
  reaktion: Reaktion | null
  tag: string
  /** „heute“ / „gestern“ / Wochentag */
  tag_wort: string
  /** Seit dem letzten Öffnen neu */
  neu: boolean
}

export interface BesucherListe {
  eintraege: BesucherEintrag[]
  has_more: boolean
}
