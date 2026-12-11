/**
 * Suche in den Leitlinien (PROJ-151), rein und ohne React. Läuft im Browser über
 * einen kleinen Index (Titel, Alltagswörter, Text) und auf dem Server für die Schnellsuche;
 * beide benutzen genau diese Regeln.
 *
 * Alle Suchwörter müssen vorkommen. Treffer im Titel zählen am meisten, dann die
 * Alltagswörter, dann der Text.
 */
import type { LeitlinieSuchEintrag } from './typen'

const FUELLWOERTER = new Set([
  'an', 'auf', 'bei', 'das', 'dem', 'den', 'der', 'die', 'ein', 'eine', 'einen', 'fuer', 'ich', 'im', 'in',
  'ist', 'kann', 'mein', 'meine', 'mit', 'muss', 'oder', 'und', 'um', 'von', 'was', 'wie', 'wo', 'zu', 'zum', 'zur',
])

/** klein, ohne Umlaute und Satzzeichen; Bindestriche trennen */
export function normalisiere(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Wortstamm für den Vergleich: „Klassenfahrten“ → „klassenfahrt“, „Lehrkräfte“ ≈ „Lehrkraft“ */
export function stamm(wort: string): string {
  let w = wort.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
  if (w.length > 5) w = w.replace(/(en|er|es|em|e|n|s)$/, '')
  return w
}

export function zerlege(s: string): string[] {
  return normalisiere(s)
    .split(' ')
    .filter((t) => t.length >= 2 && !FUELLWOERTER.has(t))
    .map(stamm)
}

function passt(suchwort: string, token: string): boolean {
  // Sehr kurze Suchwörter („AU“) passen nur als ganzes Wort, nicht als Wortanfang
  if (suchwort.length < 4) return token === suchwort
  if (token.startsWith(suchwort)) return true
  // Suchwort ist nur wenig länger („klassenfahrte“ zu „klassenfahrt“), nie ein ganz anderes Wort
  return token.length >= 5 && suchwort.length - token.length <= 2 && suchwort.startsWith(token)
}

export interface IndexEintrag {
  eintrag: LeitlinieSuchEintrag
  titel: Set<string>
  woerter: Set<string>
  text: Set<string>
  titelNorm: string
  woerterNorm: string
  /** Jedes Alltagswort ganz, normalisiert */
  woerterGanz: Set<string>
}

export function baueIndex(eintraege: readonly LeitlinieSuchEintrag[]): IndexEintrag[] {
  return eintraege.map((eintrag) => ({
    eintrag,
    titel: new Set(zerlege(eintrag.titel)),
    woerter: new Set(zerlege(eintrag.woerter.join(' '))),
    text: new Set(zerlege(eintrag.text)),
    titelNorm: normalisiere(eintrag.titel),
    woerterNorm: normalisiere(eintrag.woerter.join(' | ')),
    woerterGanz: new Set(eintrag.woerter.map(normalisiere)),
  }))
}

export interface Treffer {
  eintrag: LeitlinieSuchEintrag
  punkte: number
  /** Nur im Text gefunden: kurzer Ausschnitt mit dem Suchwort */
  ausschnitt?: string
}

const hat = (menge: Set<string>, suchwort: string) => {
  for (const t of menge) if (passt(suchwort, t)) return true
  return false
}

/** Kurze Stelle im Text rund um das erste Suchwort */
export function ausschnittFuer(text: string, suchwoerter: readonly string[]): string | undefined {
  const absaetze = text.split(/\n+/).map((z) => z.replace(/\s+/g, ' ').trim()).filter(Boolean)
  for (const absatz of absaetze) {
    const tokens = zerlege(absatz)
    if (!suchwoerter.some((w) => tokens.some((t) => passt(w, t)))) continue
    // Zeichen für Zeichen umgesetzt wie beim Stamm („ü“ → „u“), damit die Stelle im Original wiederzufinden ist
    let klein = ''
    const stelle: number[] = []
    for (let i = 0; i < absatz.length; i++) {
      const z = absatz[i].toLowerCase().replace('ä', 'a').replace('ö', 'o').replace('ü', 'u').replace('ß', 'ss')
      for (const c of z) {
        klein += c
        stelle.push(i)
      }
    }
    const roh = suchwoerter.map((w) => klein.indexOf(w.slice(0, Math.max(4, w.length - 2)))).filter((i) => i >= 0)
    const pos = roh.length > 0 ? stelle[Math.min(...roh)] : 0
    const von = Math.max(0, pos - 50)
    const bis = Math.min(absatz.length, von + 150)
    return `${von > 0 ? '…' : ''}${absatz.slice(von, bis).trim()}${bis < absatz.length ? '…' : ''}`
  }
  return undefined
}

/** Leere Eingabe liefert alle in der Reihenfolge der Liste; sonst nur Treffer, beste zuerst */
export function suche(index: readonly IndexEintrag[], eingabe: string): Treffer[] {
  const suchwoerter = zerlege(eingabe)
  if (suchwoerter.length === 0) return index.map((i) => ({ eintrag: i.eintrag, punkte: 0 }))
  const gesamt = normalisiere(eingabe)
  const treffer: Treffer[] = []
  for (const i of index) {
    let punkte = 0
    let nurText = true
    let alle = true
    for (const w of suchwoerter) {
      if (hat(i.titel, w)) {
        punkte += 100
        nurText = false
      } else if (hat(i.woerter, w)) {
        punkte += 60
        nurText = false
      } else if (hat(i.text, w)) {
        punkte += 10
      } else {
        alle = false
        break
      }
    }
    if (!alle) continue
    if (gesamt.length >= 3 && i.titelNorm.includes(gesamt)) punkte += 50
    if (gesamt.length >= 3 && i.woerterNorm.includes(gesamt)) punkte += 30
    // Das Suchwort ist genau ein Alltagswort dieser Leitlinie („Krankmeldung“, „Teilzeit“)
    if (i.woerterGanz.has(gesamt)) punkte += 70
    treffer.push({
      eintrag: i.eintrag,
      punkte,
      ausschnitt: nurText ? ausschnittFuer(i.eintrag.text, suchwoerter) : undefined,
    })
  }
  return treffer.sort((a, b) => b.punkte - a.punkte || a.eintrag.titel.localeCompare(b.eintrag.titel, 'de'))
}
