// PROJ-141: Such-Kern der Schnittstelle `POST /api/admin/schnellsuche`. Reine Funktionen ohne
// Datenbank: Wörter und Umlaut-Schreibweisen, Filtertexte für PostgREST, Rangfolge und Ausschnitt.
// Der Suchtext wird hier nie protokolliert.
import { falten, relevanteWoerter, saeubern, TREFFER_JE_GRUPPE } from '@/lib/schnellsuche'
import { likePattern } from '@/lib/question-search'

/** Höchstens so viele Wörter zählen; der Rest wird ignoriert */
export const MAX_WOERTER = 6
export { TREFFER_JE_GRUPPE }
/** So viele Zeilen holt eine Gruppe höchstens, bevor sie sortiert und kürzt */
export const KANDIDATEN = 40

export interface SuchWort {
  /** Gefaltete Form (klein, ä → ae …) zum Vergleichen im Speicher */
  gefaltet: string
  /** Schreibweisen für ILIKE in der Datenbank (Original, gefaltet, ae → ä …) */
  varianten: string[]
}

const ZURUECK: Record<string, string> = { ae: 'ä', oe: 'ö', ue: 'ü', ss: 'ß' }
/** Bis zu so vielen Stellen werden alle Mischformen gebildet (2³ = 8), darüber nur „keine“ und „alle“ */
const MAX_STELLEN = 3

/**
 * Schreibweisen eines gefalteten Worts: jede Stelle mit ae/oe/ue/ss einzeln als Umlaut oder nicht.
 * „abschlusspruefung“ → … „abschlussprüfung“ (nicht nur „abschlußprüfung“), „steuerpruefung“ →
 * … „steuerprüfung“ (das „eu“ in „steuer“ bleibt eine Möglichkeit).
 */
export function schreibweisen(gefaltet: string): string[] {
  const stellen = [...gefaltet.matchAll(/ae|oe|ue|ss/g)].map((m) => m.index ?? 0)
  const bilde = (an: (i: number) => boolean) => {
    let s = ''
    let bis = 0
    stellen.forEach((pos, i) => {
      const paar = gefaltet.slice(pos, pos + 2)
      s += gefaltet.slice(bis, pos) + (an(i) ? ZURUECK[paar] : paar)
      bis = pos + 2
    })
    return s + gefaltet.slice(bis)
  }
  if (stellen.length > MAX_STELLEN) return [...new Set([gefaltet, bilde(() => true)])]
  const ergebnis = new Set<string>()
  for (let maske = 0; maske < 1 << stellen.length; maske++) ergebnis.add(bilde((i) => ((maske >> i) & 1) === 1))
  return [...ergebnis]
}

/** Hat das Wort mindestens einen Buchstaben oder eine Ziffer? (Sonderzeichen allein suchen nichts) */
function hatInhalt(wort: string): boolean {
  return /[\p{L}\p{N}]/u.test(wort)
}

/**
 * Zerlegt den Suchtext in Wörter mit ihren Schreibweisen. Leerzeichen und Länge säubert
 * `saeubern` (100 Zeichen); Wörter ohne Buchstaben/Ziffern fallen weg, doppelte auch.
 */
export function suchWoerterMitVarianten(text: string): SuchWort[] {
  return mitVarianten(saeubern(text).toLowerCase().split(' ').filter((w) => w && hatInhalt(w)))
}

/** Für die Suchfelder der Listen: Besteht der Text nur aus Sonderzeichen, zählen diese */
export function listenWoerter(text: string): SuchWort[] {
  return mitVarianten(relevanteWoerter(text).toLowerCase().split(' ').filter(Boolean))
}

function mitVarianten(roh: string[]): SuchWort[] {
  const gesehen = new Set<string>()
  const woerter: SuchWort[] = []
  for (const wort of roh) {
    const gefaltet = falten(wort)
    if (gesehen.has(gefaltet)) continue
    gesehen.add(gefaltet)
    woerter.push({ gefaltet, varianten: [...new Set([wort, ...schreibweisen(gefaltet)])] })
    if (woerter.length >= MAX_WOERTER) break
  }
  return woerter
}

/** Ist genug zum Suchen da? (ab 2 Zeichen, mindestens ein Wort mit Buchstabe/Ziffer) */
export function suchbar(text: string, minZeichen = 2): boolean {
  return saeubern(text).length >= minZeichen && suchWoerterMitVarianten(text).length > 0
}

/** Wert in Anführungszeichen für `.or()`: Kommas und Klammern zerlegen den Filter dann nicht */
function zitiert(wert: string): string {
  return `"${wert.replace(/["\\]/g, (c) => `\\${c}`)}"`
}

/** Wörter samt Schreibweisen für die Datenbankfunktion `fragen_suchen` */
export function woerterFuerDatenbank(woerter: readonly SuchWort[]): string[][] {
  return woerter.map((w) => w.varianten)
}

/**
 * ILIKE-Muster für PostgREST: `%` und `_` wörtlich. `*` steht dort für `%` und lässt sich nicht
 * maskieren; es wird zu `_` (genau ein beliebiges Zeichen), damit es nicht beliebig viel findet.
 */
export function ilikeMuster(wert: string): string {
  return likePattern(wert).replace(/\*/g, '_')
}

/**
 * Filtertext für `.or()`: Eine der Spalten enthält eine der Schreibweisen des Worts
 * (`%` und `_` wörtlich). `extra` sind fertige Bedingungen (z. B. `id.in.(…)`).
 */
export function wortFilter(spalten: readonly string[], wort: SuchWort, extra: string[] = []): string {
  const teile: string[] = []
  for (const spalte of spalten) {
    for (const v of wort.varianten) teile.push(`${spalte}.ilike.${zitiert(ilikeMuster(v))}`)
  }
  return [...teile, ...extra].join(',')
}

/** Stehen alle Wörter (gefaltet) im Text? */
export function passtAlle(text: string, woerter: readonly SuchWort[]): boolean {
  const f = falten(text)
  return woerter.every((w) => f.includes(w.gefaltet))
}

/**
 * Rang innerhalb einer Gruppe: 0 Titel beginnt mit dem Suchtext (oder dem ersten Wort),
 * 1 alle Wörter im Titel, 2 Fund nur im übrigen Text. Kleiner ist besser.
 */
export function rang(titel: string, woerter: readonly SuchWort[]): number {
  if (woerter.length === 0) return 2
  const f = falten(titel)
  const ganz = woerter.map((w) => w.gefaltet).join(' ')
  if (f.startsWith(ganz) || f.startsWith(woerter[0].gefaltet)) return 0
  if (woerter.every((w) => f.includes(w.gefaltet))) return 1
  return 2
}

/** Sortiert stabil nach Rang (Reihenfolge der Datenbank bleibt bei Gleichstand) */
export function nachRang<T>(liste: readonly T[], titel: (t: T) => string, woerter: readonly SuchWort[]): T[] {
  return liste
    .map((eintrag, i) => ({ eintrag, i, r: rang(titel(eintrag), woerter) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.eintrag)
}

/** Erste Fundstelle eines der Wörter im (in einer Zeile gesäuberten) Text, -1 = keine */
export function fundstelle(text: string, woerter: readonly SuchWort[]): number {
  const sauber = text.replace(/\s+/g, ' ').trim()
  let f = ''
  const herkunft: number[] = []
  for (let i = 0; i < sauber.length; i++) {
    const stueck = falten(sauber[i])
    f += stueck
    for (let k = 0; k < stueck.length; k++) herkunft.push(i)
  }
  let fund = -1
  for (const w of woerter) {
    const p = f.indexOf(w.gefaltet)
    if (p !== -1 && (fund === -1 || p < fund)) fund = p
  }
  return fund === -1 ? -1 : herkunft[fund]
}

/**
 * Kurzer Ausschnitt rund um die erste Fundstelle (für Fragen, Antworten, Schulrecht).
 * Kein Fund: der Anfang des Texts. Schnitte stehen an Wortgrenzen, mit „…“. `vor` = so viele
 * Zeichen stehen höchstens vor der Fundstelle (klein halten: Zeilen werden am Ende gekürzt).
 */
export function ausschnitt(text: string, woerter: readonly SuchWort[], laenge = 90, vor = 20): string {
  const sauber = text.replace(/\s+/g, ' ').trim()
  if (sauber.length <= laenge) return sauber
  const fund = fundstelle(sauber, woerter)
  const at = fund === -1 ? 0 : fund
  let start = Math.max(0, at - vor)
  // Die Fundstelle bleibt vorn (gekürzte Zeilen schneiden hinten ab); am Textende wird der Ausschnitt kürzer
  let ende = Math.min(sauber.length, start + laenge)
  if (start > 0) {
    const leer = sauber.indexOf(' ', start)
    if (leer !== -1 && leer < at) start = leer + 1
  }
  if (ende < sauber.length) {
    const leer = sauber.lastIndexOf(' ', ende)
    if (leer > at) ende = leer
  }
  return `${start > 0 ? '… ' : ''}${sauber.slice(start, ende)}${ende < sauber.length ? ' …' : ''}`
}

/** Zugangscode ohne Bindestrich, groß geschrieben (wie `normalizeAccessCode`), nur bei 4+ Zeichen */
export function codeForm(wort: SuchWort): string | null {
  const code = wort.varianten[0].toUpperCase().replace(/[^A-Z0-9]/g, '')
  return code.length >= 4 ? code : null
}

/** Längstes Wort (für Datenbank-Funktionen mit nur einem Suchmuster); danach wird im Speicher gefiltert */
export function laengstesWort(woerter: readonly SuchWort[]): SuchWort | null {
  return woerter.reduce<SuchWort | null>((best, w) => (!best || w.gefaltet.length > best.gefaltet.length ? w : best), null)
}

/** Text in einer Zeile, auf `max` Zeichen mit „…“ gekürzt */
export function kurz(text: string, max = 140): string {
  const sauber = text.replace(/\s+/g, ' ').trim()
  return sauber.length > max ? `${sauber.slice(0, max - 1).trimEnd()}…` : sauber
}
