/**
 * Regal des Kollegiums (PROJ-53) — Typen und reine Hilfsfunktionen.
 *
 * Geteilt wird ausschließlich das fertige Material. Skript, Einlesung und
 * KI-Antwort sieht nur die Besitzerin oder der Besitzer (E2). Das Regal
 * bekommt vom Server nur schmale Karten, nie diese Felder.
 */

import { findeWerkzeug } from '@/lib/werkzeugkiste'
import { TITEL_MAX } from '@/lib/werkzeugkiste-materialien'

export type RegalStufe = 'fachbereich' | 'alle' | 'ausgewaehlte'
/** „Nur ich“ gibt es als Auswahl, aber nie als gespeicherte Freigabe */
export type SichtbarkeitWahl = 'privat' | RegalStufe

export const NOTIZ_MAX = 200
/** PROJ-143: Mindestlänge eines Titels, der beim Teilen neu vergeben werden muss (höchstens TITEL_MAX) */
export const TITEL_REGAL_MIN = 3
export const MAX_PERSONEN = 50
export const REGAL_SEITE = 30
export const SUCHE_MAX = 100

export const STUFEN: { id: SichtbarkeitWahl; label: string }[] = [
  { id: 'privat', label: 'Nur ich' },
  { id: 'fachbereich', label: 'Mein Bereich' },
  { id: 'alle', label: 'Alle Lehrkräfte' },
  { id: 'ausgewaehlte', label: 'Ausgewählte Kolleginnen und Kollegen' },
]

export const HINWEIS_SKRIPT_PRIVAT = 'Geteilt wird nur das fertige Material. Dein Skript bleibt privat.'
export const HINWEIS_OHNE_FACHBEREICH = 'Trage dich unter Meine Fächer ein'
export const HINWEIS_TITEL_REGAL = 'Gib dem Material einen Titel, an dem das Kollegium erkennt, worum es geht.'

/**
 * PROJ-143: Sagt der Titel nichts, weil er nur der Name des Werkzeugs ist
 * (z. B. „Kahoot-Quiz“)? Eine Regel für Dialog und Server. Gilt auch für
 * ausgeblendete Werkzeuge, weil in der ganzen Werkzeugliste gesucht wird.
 */
export function nurWerkzeugname(titel: string, werkzeugId: string): boolean {
  const name = findeWerkzeug(werkzeugId)?.name
  return !!name && titel.trim().toLocaleLowerCase('de') === name.toLocaleLowerCase('de')
}

/** „Kahoot-Quiz: Incoterms“ aus Werkzeug und Skriptname ohne Endung; ohne Skript leer */
export function titelVorschlag(werkzeugId: string, dateiname: string | null): string {
  const name = findeWerkzeug(werkzeugId)?.name
  const skript = (dateiname ?? '').replace(/\.[A-Za-z0-9]{1,5}$/, '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()
  return name && skript ? `${name}: ${skript}`.slice(0, TITEL_MAX).trim() : ''
}

/** Eine Karte im Regal */
export interface RegalKarte {
  /** Kennung der Freigabe (nicht des Materials) */
  id: string
  titel: string
  werkzeug: string
  format: string | null
  fachId: string | null
  fachName: string | null
  /** Kürzel des Fachs für die Zeile (PROJ-135); fehlt, wenn es nicht nachgeladen werden konnte */
  fachCode?: string | null
  notiz: string | null
  besitzerName: string
  vonMir: boolean
  /** Namentlich mit mir geteilt (Stufe „Ausgewählte“) */
  mitMirGeteilt: boolean
  /** false = nur Texte zum Kopieren, keine Datei */
  hatDatei: boolean
  /** „Anpassen“ ist möglich (nicht das eigene Material, Antwort und Bilder-Auszug sind da) */
  anpassbar: boolean
  geladen: number
  geteiltAm: string
  /** PROJ-150: Interaktive Seite mit HTML-Datei – „Für Azubis (Link) …“ geht */
  linkMoeglich: boolean
  /** PROJ-150: Ich habe zu diesem Eintrag einen aktiven Link für Azubis */
  meinLink: boolean
  /** PROJ-151: Ich habe zu diesem Eintrag einen aktiven Lösungslink */
  meinLoesungslink?: boolean
}

export interface RegalFilterwerte {
  faecher: { id: string; name: string }[]
  /** Werkzeug-Schlüssel */
  werkzeuge: string[]
}

export interface RegalListe {
  eintraege: RegalKarte[]
  gesamt: number
  hatMehr: boolean
  /** Nur bei der ersten Seite */
  filter?: RegalFilterwerte
  /** Nur der Super-Admin: Er sieht zusätzlich die Moderationsansicht */
  moderation?: boolean
}

/** Eine Zeile der Moderationsansicht (nur Super-Admin) */
export interface ModerationZeile {
  /** Kennung der Freigabe */
  id: string
  titel: string
  werkzeug: string
  besitzerName: string
  stufe: RegalStufe
  geladen: number
  geteiltAm: string
  entnommenAm: string | null
  entnommenGrund: string | null
}

export interface ModerationListe {
  eintraege: ModerationZeile[]
  gesamt: number
  hatMehr: boolean
}

export const GRUND_MIN = 3
export const GRUND_MAX = 300
export const MODERATION_SEITE = 50

/** „Fachbereich“, „alle“, „5 Personen“ — Stufe in der Moderationstabelle */
export function stufeKurz(stufe: RegalStufe): string {
  return stufe === 'alle' ? 'Alle Lehrkräfte' : stufe === 'fachbereich' ? 'Bereich' : 'Ausgewählte'
}

/** PROJ-149: Titel und Fach von A bis Z, dazu neueste zuerst und häufigste Downloads zuerst */
export const REGAL_SORTIERUNGEN = ['neueste', 'geladen', 'titel', 'fach'] as const
export type RegalSortierung = (typeof REGAL_SORTIERUNGEN)[number]

/** PROJ-149: Filter „Von“ — alle, nur Kollegium (ohne die eigenen) oder nur die eigenen */
export const REGAL_VON = ['alle', 'kollegium', 'mir'] as const
export type RegalVon = (typeof REGAL_VON)[number]

/** PROJ-150: Filter „Für Azubis (Link)“ — alle oder nur Einträge mit meinem Link */
export const REGAL_LINK = ['alle', 'mein'] as const
export type RegalLinkFilter = (typeof REGAL_LINK)[number]

export interface RegalAbfrage {
  suche: string
  /** leer = alle */
  fach: string
  /** leer = alle */
  werkzeug: string
  sortierung: RegalSortierung
  /** PROJ-149: fehlt = alle */
  von?: RegalVon
  /** PROJ-150: fehlt = alle */
  link?: RegalLinkFilter
  /** Ab 1 */
  seite: number
  /** PROJ-141: genau dieser Eintrag (Treffer der Schnellsuche) */
  id?: string
}

/** Was „Meine Materialien“ zur Freigabe eines Materials zeigt */
export interface MaterialRegal {
  stufe: RegalStufe
  personen: number
  bereiche: number
  entnommen: boolean
}

export interface FreigabeBereich {
  id: string
  name: string
}

export interface FreigabePerson {
  id: string
  name: string
  /** false = hat die Lehrer-Rolle verloren („kein Zugang mehr“) */
  aktiv: boolean
}

/** Stand der eigenen Freigabe für den Teilen-Dialog (leer = „Nur ich“) */
export interface FreigabeStand {
  stufe: RegalStufe
  fachId: string | null
  notiz: string | null
  bereiche: FreigabeBereich[]
  personen: FreigabePerson[]
  entnommenAm: string | null
  entnommenGrund: string | null
}

export interface FreigabeOptionen {
  /** Fachbereiche, in denen ich stehe (Meine Fächer oder Bereichs-Admin) */
  bereiche: FreigabeBereich[]
  /** Eigene Fächer zuerst */
  faecher: { id: string; name: string; eigen: boolean }[]
}

export interface FreigabeEingabe {
  /** PROJ-143: neuer Titel, wenn der bisherige nur der Werkzeugname war */
  titel?: string
  stufe: SichtbarkeitWahl
  fachId: string | null
  notiz: string
  bereiche: string[]
  personen: string[]
}

// ── Anzeige ────────────────────────────────────────────────────────────────

/** Pill in der Spalte „Fürs Kollegium (Regal)“ von Meine Materialien: an / aus (PROJ-130) */
export function regalPill(r: MaterialRegal | null | undefined): { text: string; ton: 'still' | 'an' | 'warnung' } {
  if (!r) return { text: 'aus', ton: 'still' }
  if (r.entnommen) return { text: 'vom Admin aus dem Regal genommen', ton: 'warnung' }
  if (r.stufe === 'alle') return { text: 'an · alle', ton: 'an' }
  if (r.stufe === 'fachbereich') return { text: 'an · Bereich', ton: 'an' }
  return { text: r.personen === 1 ? 'an · 1 Person' : `an · ${r.personen} Personen`, ton: 'an' }
}

/** Toast nach dem Speichern */
export function teilenToast(stufe: SichtbarkeitWahl, personen = 0): string {
  switch (stufe) {
    case 'privat':
      return 'Aus dem Regal genommen. Nur du siehst das Material.'
    case 'fachbereich':
      return 'Mit deinem Bereich geteilt'
    case 'alle':
      return 'Mit allen Lehrkräften geteilt'
    case 'ausgewaehlte':
      return personen === 1 ? 'Mit 1 Person geteilt' : `Mit ${personen} Personen geteilt`
  }
}

/** „1× geladen“, „12× geladen“ */
export function geladenText(n: number): string {
  return `${n}× geladen`
}

/** Dialog-Text je Stufe; bei „Fachbereich“ mit dem Namen des einen Bereichs, wenn es nur einen gibt */
export function stufenText(stufe: SichtbarkeitWahl, bereichName?: string): string {
  switch (stufe) {
    case 'privat':
      return 'Nur du siehst dieses Material.'
    case 'fachbereich':
      return bereichName ? `Alle Lehrkräfte in ${bereichName} sehen es im Regal.` : 'Alle Lehrkräfte in den gewählten Bereichen sehen es im Regal.'
    case 'alle':
      return 'Alle Lehrkräfte der Schule sehen es im Regal.'
    case 'ausgewaehlte':
      return 'Nur die Personen, die du auswählst, sehen es im Regal.'
  }
}
