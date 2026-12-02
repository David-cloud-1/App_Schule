// PROJ-141: Schnellsuche findet auch Inhalte. Gemeinsamer Vertrag zwischen Oberfläche und
// Schnittstelle `POST /api/admin/schnellsuche` sowie die kleinen Texthilfen des Browsers.

export const SUCH_API = '/api/admin/schnellsuche'
export const SUCHE_MIN_ZEICHEN = 2
export const SUCHE_MAX_ZEICHEN = 100
export const SUCH_PAUSE_MS = 250
/** Treffer je Gruppe, die die Suche zeigt */
export const TREFFER_JE_GRUPPE = 4
export const SUCH_PLATZHALTER = 'Seite, Frage, Nachweis, Material …'

/** Feste Reihenfolge der Inhaltsgruppen; „Nutzer“ steht immer zuletzt */
export const SUCH_GRUPPEN = [
  'faecher',
  'fragen',
  'nachweise',
  'pruefungen',
  'materialien',
  'regal',
  'lehrerzimmer',
  'checklisten',
  'schulrecht',
  'nutzer',
] as const
export type SuchGruppeId = (typeof SUCH_GRUPPEN)[number]

export const GRUPPEN_NAME: Record<SuchGruppeId, string> = {
  faecher: 'Fächer und Themen',
  fragen: 'Fragen',
  nachweise: 'Leistungsnachweise',
  pruefungen: 'Übungsprüfungen',
  materialien: 'Materialien',
  regal: 'Regal',
  lehrerzimmer: 'Lehrerzimmer',
  checklisten: 'Checklisten',
  schulrecht: 'Schulrecht',
  nutzer: 'Nutzer',
}

/** Anfrage (nur im Nachrichtenkörper, nie in der Adresse) */
export interface SuchAnfrage {
  q: string
  /** Nach Klick auf den Bereichs-Hinweis: Treffer dieses Bereichs. Fehlt = gewählter Bereich. */
  bereich?: string
}

export interface SuchTreffer {
  id: string
  titel: string
  /** Text rund um die Fundstelle (Fragen, Antworten, Schulrecht) */
  ausschnitt?: string
  /** Ruhige Zeile, z. B. „LOP › Luftfracht“ */
  herkunft?: string
  /** Ziel-Adresse ohne Suchtext */
  ziel: string
  /** Text für das Suchfeld der Zielseite (Nutzerliste); reist nie in der Adresse */
  suche?: string
  ausgeblendet?: boolean
}

export interface SuchGruppe {
  id: SuchGruppeId
  treffer: SuchTreffer[]
  gesamt: number
}

export interface SuchAntwort {
  gruppen: SuchGruppe[]
  ausgefallen: SuchGruppeId[]
  /** Nur wenn es im gewählten Bereich nichts gibt */
  andereBereiche?: { id: string; name: string; anzahl: number }[]
}

/** Seiten mit eigenem Suchfeld; die übrigen öffnet „Alle n anzeigen“ ohne Text */
export const ALLE_ZIEL: Record<SuchGruppeId, string> = {
  faecher: '/admin/inhalte',
  fragen: '/admin/inhalte',
  nachweise: '/admin/leistungsnachweise',
  pruefungen: '/admin/exam-sets',
  materialien: '/admin/werkzeugkiste?tab=materialien',
  regal: '/admin/werkzeugkiste?tab=regal',
  lehrerzimmer: '/admin/lehrerzimmer',
  checklisten: '/admin/checklisten',
  schulrecht: '/admin/schulrecht',
  nutzer: '/admin/users',
}
export const OHNE_SUCHFELD: readonly SuchGruppeId[] = ['faecher', 'pruefungen', 'checklisten']

/** Gruppen, deren Inhalte einem Bereich gehören (E3); die übrigen sind bereichsfrei */
export const BEREICHS_GRUPPEN: readonly SuchGruppeId[] = ['faecher', 'fragen', 'nachweise', 'pruefungen', 'nutzer']

export const GIBT_ES_NICHT_MEHR = 'Diesen Eintrag gibt es nicht mehr.'

/** Gesäubert: Leerzeichen zusammengefasst, auf 100 Zeichen begrenzt */
export function saeubern(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, SUCHE_MAX_ZEICHEN).trim()
}

/** Ab 2 Zeichen mit mindestens einem Buchstaben oder einer Ziffer (oder `%`/`_` im längeren Text) */
export function sucheInhalte(text: string): boolean {
  return saeubern(text).length >= SUCHE_MIN_ZEICHEN
}

const ERSATZ: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/** Kleinschreibung mit Umlauten als ae/oe/ue/ss */
export function falten(text: string): string {
  return text.toLowerCase().replace(/[äöüß]/g, (c) => ERSATZ[c])
}

export function suchWoerter(text: string): string[] {
  return falten(saeubern(text)).split(' ').filter(Boolean)
}

/**
 * Wörter nur aus Sonderzeichen („&“, „-“) zählen neben anderen Wörtern nicht. Besteht der ganze
 * Text daraus („§“), wird nach ihnen gesucht – eine Liste zeigt dann nicht einfach alles.
 */
export function relevanteWoerter(text: string): string {
  const woerter = saeubern(text).split(' ').filter(Boolean)
  const mitInhalt = woerter.filter((w) => /[\p{L}\p{N}]/u.test(w))
  return (mitInhalt.length > 0 ? mitInhalt : woerter).join(' ')
}

/**
 * Suche in Listen, die im Browser filtern (Nutzer, Nachweise): jedes Wort muss in einem der
 * Texte stehen, Groß/Klein und ä/ae egal – wie die Schnellsuche.
 */
export function passtWoerter(suche: string, ...texte: (string | null | undefined)[]): boolean {
  const teile = suchWoerter(relevanteWoerter(suche))
  if (teile.length === 0) return true
  const alles = falten(texte.filter(Boolean).join(' '))
  return teile.every((t) => alles.includes(t))
}

/**
 * Rang eines Eintrags, der im Browser durchsucht wird (Seiten, Aktionen):
 * 0 Name beginnt so · 1 Alltagswort · 2 Wörter im Namen · 3 nur Beschreibung · null kein Treffer
 */
export function eintragRang(
  suche: string,
  eintrag: { name: string; woerter?: readonly string[]; beschreibung?: string },
): number | null {
  const teile = suchWoerter(suche)
  if (teile.length === 0) return 0
  const ganz = teile.join(' ')
  const name = falten(eintrag.name)
  const woerter = (eintrag.woerter ?? []).map(falten)
  if (name.startsWith(ganz)) return 0
  if (woerter.some((w) => w.startsWith(ganz))) return 1
  if (teile.every((t) => name.includes(t))) return 2
  const alles = [name, ...woerter, falten(eintrag.beschreibung ?? '')].join(' ')
  return teile.every((t) => alles.includes(t)) ? 3 : null
}

/** Zerlegt einen Text in Stücke; `treffer` markiert die Fundstellen (Groß/Klein und ae/ä egal) */
export function hervorheben(text: string, suche: string): { text: string; treffer: boolean }[] {
  const teile = suchWoerter(suche)
  if (!text || teile.length === 0) return [{ text, treffer: false }]
  // Gefalteter Text samt Herkunft jedes Zeichens im Original
  let gefaltet = ''
  const herkunft: number[] = []
  for (let i = 0; i < text.length; i++) {
    const stueck = falten(text[i])
    gefaltet += stueck
    for (let k = 0; k < stueck.length; k++) herkunft.push(i)
  }
  const markiert = new Array<boolean>(text.length).fill(false)
  for (const teil of teile) {
    for (let at = gefaltet.indexOf(teil); at !== -1; at = gefaltet.indexOf(teil, at + 1)) {
      for (let i = herkunft[at]; i <= herkunft[at + teil.length - 1]; i++) markiert[i] = true
    }
  }
  const ergebnis: { text: string; treffer: boolean }[] = []
  for (let i = 0; i < text.length; i++) {
    const letztes = ergebnis[ergebnis.length - 1]
    if (letztes && letztes.treffer === markiert[i]) letztes.text += text[i]
    else ergebnis.push({ text: text[i], treffer: markiert[i] })
  }
  return ergebnis
}
