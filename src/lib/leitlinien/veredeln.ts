import type { Block } from '@/lib/checklisten/setzer'

/**
 * Zweiter Setz-Durchgang für die Info-Seiten (PROJ-124): erkennt in den Blöcken des
 * Setzers Gesetzestext (Zitat), nummerierte Listen und die Tabelle „bezahlte Stunden →
 * Unterrichtstage“. Grundsatz wie im Setzer: Kein Wort geht verloren. Weggelassen werden nur
 * Zeichen, die zur Form gehören („1.“ vor Listenpunkten, „=“ in der Tabelle). Was nicht sicher
 * erkannt wird, bleibt, wie es war.
 */

const GESETZ_START = /^(§\s*\d|\(\d+\)\s|\d[A-ZÄÖÜ])/
/** „BayEUG Art. 58 … 3Bei Schulen …“: Abkürzung plus Norm; Zitat nur, wenn danach der Gesetzestext folgt (hochgestellte Satznummer oder Absatz „(3)“) */
const NORM_START = /^(BayEUG|BaySchO|BSO|BBiG|M\/L\*DO|MLDO)\s+(Art\.|§)\s*\d/
const SATZENDE = /[.!?:)"“]$/
const NUMMER = /^(\d+)\.\s+(\S.*)$/

function istGesetz(b: Block, naechster: Block | undefined): boolean {
  if (b.art !== 'absatz' && b.art !== 'ueberschrift') return false
  if (GESETZ_START.test(b.text)) return true
  if (!NORM_START.test(b.text)) return false
  if (/\s\d[A-ZÄÖÜ]/.test(b.text)) return true
  return b.art === 'ueberschrift' && (naechster?.art === 'absatz' || naechster?.art === 'zitat') && /^\(\d+\)\s/.test(naechster.text)
}

/** Gesetzes- und Verordnungstext → Zitat (samt Fortsetzung nach einem Zeilenumbruch mitten im Satz) */
function zitate(bloecke: Block[]): Block[] {
  const aus: Block[] = []
  for (const [i, b] of bloecke.entries()) {
    const davor = aus[aus.length - 1]
    if (istGesetz(b, bloecke[i + 1]) && (b.art === 'absatz' || b.art === 'ueberschrift')) {
      aus.push({ id: b.id, art: 'zitat', text: b.text })
    } else if (b.art === 'absatz' && davor?.art === 'zitat' && !SATZENDE.test(davor.text.trim())) {
      aus.push({ id: b.id, art: 'zitat', text: b.text })
    } else aus.push(b)
  }
  return aus
}

/** „4. Letzter Punkt Die Erziehungsberechtigten über:“ → Punkt und Einleitung der nächsten Liste getrennt */
function trenneEinleitung(bloecke: Block[]): Block[] {
  const aus: Block[] = []
  for (const b of bloecke) {
    if ((b.art === 'absatz' || b.art === 'ueberschrift') && NUMMER.test(b.text)) {
      const m = /^(.*\S)\s+(Die\s+\S+\s+über:)$/.exec(b.text)
      if (m) {
        aus.push({ ...b, text: m[1] }, { id: `${b.id}t`, art: 'absatz', text: m[2] })
        continue
      }
    }
    aus.push(b)
  }
  return aus
}

/** „1. Erstens“, „2. Zweitens“ … als nummerierte Liste (ab zwei Einträgen mit 1, 2, 3 …; Namen und kurze Zeilen auch als Überschriften) */
export function nummerierte(bloecke: Block[]): Block[] {
  const aus: Block[] = []
  let i = 0
  while (i < bloecke.length) {
    const lauf: { id: string; text: string }[] = []
    let j = i
    while (j < bloecke.length) {
      const b = bloecke[j]
      if (b.art !== 'absatz' && b.art !== 'ueberschrift') break
      const m = NUMMER.exec(b.text)
      if (!m || Number(m[1]) !== lauf.length + 1) break
      lauf.push({ id: b.id, text: m[2] })
      j++
    }
    // Überschriften wie „1. Gesetzliche Grundlagen“ stehen nie unmittelbar hintereinander; Läufe aus Überschriften zählen erst ab drei kurzen Einträgen
    const nurUeberschriften = bloecke.slice(i, j).every((b) => b.art === 'ueberschrift')
    // Ab vier Punkten in einer Reihe ist es eine Reihenfolge („1. Fehltage aus WebUntis … 8. Formular …“), auch mit längeren Namen
    const kurz = lauf.every((e) => e.text.split(/\s+/).length <= (lauf.length >= 4 ? 8 : 4))
    const davor = aus[aus.length - 1]
    const nachEinleitung = davor !== undefined && davor.art === 'absatz' && davor.text.trimEnd().endsWith(':')
    const gueltig = lauf.length >= 2 && (!nurUeberschriften || (kurz && (lauf.length >= 3 || nachEinleitung)))
    if (gueltig) {
      aus.push({ id: lauf[0].id, art: 'nummeriert', punkte: lauf.map((e) => e.text) })
      i = j
    } else {
      aus.push(bloecke[i])
      i++
    }
  }
  return aus
}

const ZEILE = /((?:Über\s+)?[\d.,]+(?:\s*-\s*[\d.,]+)?)\s*bezahlte\s+Std\.\s*=\s*(\d+\s+Unterrichtstage?)/g

/** Tabelle „bezahlte Std. → Unterrichtstage“ aus einem Absatz herauslösen (ab zwei Zeilen) */
function tabellen(bloecke: Block[]): Block[] {
  const aus: Block[] = []
  for (const b of bloecke) {
    if (b.art !== 'absatz') {
      aus.push(b)
      continue
    }
    const treffer = [...b.text.matchAll(ZEILE)]
    if (treffer.length < 2) {
      aus.push(b)
      continue
    }
    const erster = treffer[0].index ?? 0
    const letzter = treffer[treffer.length - 1]
    const ende = (letzter.index ?? 0) + letzter[0].length
    const vorher = b.text.slice(0, erster).trim()
    const nachher = b.text.slice(ende).trim()
    if (vorher) aus.push({ id: `${b.id}v`, art: 'absatz', text: vorher })
    aus.push({
      id: b.id,
      art: 'tabelle',
      kopf: ['Bezahlte Stunden', 'Unterrichtstage'],
      zeilen: treffer.map((m) => [`${m[1].trim()} bezahlte Std.`, m[2].trim()]),
    })
    if (nachher) aus.push({ id: `${b.id}n`, art: 'absatz', text: nachher })
  }
  return aus
}

export function veredle(bloecke: Block[]): Block[] {
  return tabellen(nummerierte(trenneEinleitung(zitate(bloecke))))
}
