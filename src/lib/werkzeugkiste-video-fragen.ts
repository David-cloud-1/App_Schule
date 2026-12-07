import { beispielBlock, istBeispiel } from '@/lib/werkzeugkiste-katalog'
import { planeWechsel } from '@/lib/werkzeugkiste-blocktyp-wechsel'
import type { Block } from '@/lib/werkzeugkiste-editor'

/**
 * PROJ-128: Fragen im Block „Video mit Fragen“. Jede Frage ist eine Aufgabe ihres Typs
 * plus Zeitpunkt (`time`, Sekunden). Reine Rechenfunktionen ohne Oberfläche.
 */

/** Typen, die der Kern im Video baut – muss `VIDEO_ERLAUBT` in `seite.py` entsprechen (Test prüft das) */
export const VIDEO_TYPEN = [
  'multiple_choice',
  'single_choice',
  'true_false',
  'fill_blanks',
  'freitext',
  'reihenfolge',
  'drag_drop',
  'calculation_exercise',
] as const

/** Typen, die im Katalog zum Hinzufügen erscheinen (`single_choice` zeigt der Katalog nicht) */
export const VIDEO_KATALOG = VIDEO_TYPEN.filter((t) => t !== 'single_choice')

/** Die 8 Arten, die die Lehrkraft im Dropdown wählt (E2). Zwei davon sind `multiple_choice`. */
export const VIDEO_ARTEN = [
  { wert: 'auswahl', typ: 'multiple_choice', name: 'Auswahlfrage, eine richtig' },
  { wert: 'auswahl_mehrere', typ: 'multiple_choice', name: 'Auswahlfrage, mehrere richtig' },
  { wert: 'true_false', typ: 'true_false', name: 'Richtig oder falsch' },
  { wert: 'fill_blanks', typ: 'fill_blanks', name: 'Lückentext' },
  { wert: 'freitext', typ: 'freitext', name: 'Offene Frage' },
  { wert: 'reihenfolge', typ: 'reihenfolge', name: 'Reihenfolge' },
  { wert: 'drag_drop', typ: 'drag_drop', name: 'Zuordnen' },
  { wert: 'calculation_exercise', typ: 'calculation_exercise', name: 'Rechenaufgabe' },
] as const

export type VideoArt = (typeof VIDEO_ARTEN)[number]['wert']

const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v))
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/** Typ einer Frage; ohne Typ gilt sie wie bisher als Auswahlfrage */
export function frageTyp(frage: Block): string {
  const t = str(frage.type).trim()
  return t || 'multiple_choice'
}

export function istVideoTyp(typ: string): boolean {
  return (VIDEO_TYPEN as readonly string[]).includes(typ)
}

/** Wie viele Antworten sind als richtig markiert? */
function anzahlRichtige(frage: Block): number {
  return liste(frage.answers).filter((a) => !!a && typeof a === 'object' && (a as Block).correct === true).length
}

/** Auswahlfrage mit mehreren richtigen Antworten? Wie der Kern: ausdrücklich oder mehr als eine richtig */
export function istMehrfach(frage: Block): boolean {
  const t = frageTyp(frage)
  if (t !== 'multiple_choice') return false
  return frage.mehrfach === true || anzahlRichtige(frage) > 1
}

/** Art für das Dropdown, oder `null` bei einem Typ, den das Video nicht kennt */
export function videoArt(frage: Block): VideoArt | null {
  const t = frageTyp(frage)
  if (t === 'multiple_choice') return istMehrfach(frage) ? 'auswahl_mehrere' : 'auswahl'
  if (t === 'single_choice') return 'auswahl'
  const art = VIDEO_ARTEN.find((a) => a.typ === t && a.wert === t)
  return art ? art.wert : null
}

export function artName(art: VideoArt): string {
  return VIDEO_ARTEN.find((a) => a.wert === art)!.name
}

/** Feld, das bei einem Typ die Frage bzw. den Arbeitsauftrag trägt */
function leitFeld(typ: string): string {
  if (typ === 'calculation_exercise') return 'task'
  if (typ === 'fill_blanks' || typ === 'reihenfolge' || typ === 'drag_drop') return 'description'
  return 'question'
}

/** Fragetext bzw. Arbeitsauftrag einer Frage (bei der offenen Frage auch `task`) */
export function leitText(frage: Block): string {
  const t = frageTyp(frage)
  if (t === 'freitext') return str(frage.question ?? frage.task)
  // Unbekannter Typ: den ersten vorhandenen Fragetext mitnehmen
  if (!istVideoTyp(t)) return str(frage.question ?? frage.task ?? frage.description)
  return str(frage[leitFeld(t)])
}

/** Frage ohne die Angaben, die nur das Video kennt (Zeitpunkt, Mehrfach-Schalter) */
function ohneVideo(frage: Block): Block {
  const { time: _t, mehrfach: _m, ...rest } = frage
  void _t
  void _m
  return { ...rest, type: frageTyp(frage) } as Block
}

/** Neue Frage einer Art, mit Beispielinhalt wie im Katalog (PROJ-90 E2) */
export function neueVideoFrage(art: VideoArt, time: unknown = 0): Block {
  const typ = VIDEO_ARTEN.find((a) => a.wert === art)!.typ
  const b = art === 'auswahl_mehrere' ? JSON.parse(JSON.stringify(MEHRFACH_BEISPIEL)) : beispielBlock(typ)
  return { time, ...b }
}

/** Beispiel für „mehrere richtig“ – fachlich stimmig, zwei Antworten sind richtig */
const MEHRFACH_BEISPIEL: Block = {
  type: 'multiple_choice',
  mehrfach: true,
  question: 'Welche dieser Tiere sind Säugetiere? (Ersetzen Sie diese Frage durch Ihre eigene.)',
  answers: [
    { text: 'Wal', correct: true, feedback: '' },
    { text: 'Forelle', correct: false, feedback: '' },
    { text: 'Hund', correct: true, feedback: '' },
    { text: 'Adler', correct: false, feedback: '' },
  ],
}

/** Ist die Frage (ohne Zeitpunkt) noch ein unverändertes Beispiel? */
export function istVideoBeispiel(frage: Block): boolean {
  const { time: _t, ...rest } = frage
  void _t
  if (JSON.stringify(rest) === JSON.stringify(MEHRFACH_BEISPIEL)) return true
  // Die Startfrage eines neuen Video-Blocks zählt auch als Beispiel
  const start = liste(beispielBlock('interactive_video').questions).map((q) => {
    const { time: _z, ...r } = q as Block
    void _z
    return JSON.stringify(r)
  })
  if (start.includes(JSON.stringify(rest))) return true
  return istBeispiel(ohneVideo(frage))
}

export interface VideoWechsel {
  frage: Block
  /** Was beim Wechsel verloren geht – leer: ohne Rückfrage wechseln */
  verloren: string[]
}

/**
 * Typ einer Video-Frage wechseln. Zeitpunkt und Fragetext bleiben immer erhalten (AC).
 * Auswahl ↔ Richtig/Falsch nutzt die Regeln von PROJ-95 (dort bleibt mehr erhalten).
 * Alle anderen Wechsel starten die typeigenen Felder mit Beispielinhalt.
 */
export function wechsleVideoFrage(frage: Block, ziel: VideoArt): VideoWechsel {
  const von = videoArt(frage)
  const time = frage.time ?? 0
  if (von === ziel) return { frage, verloren: [] }
  const basis = ohneVideo(frage)

  // Eine richtig ↔ mehrere richtig: nur der Schalter
  if ((von === 'auswahl' || von === 'auswahl_mehrere') && (ziel === 'auswahl' || ziel === 'auswahl_mehrere')) {
    if (ziel === 'auswahl_mehrere') return { frage: { ...frage, type: 'multiple_choice', mehrfach: true }, verloren: [] }
    let erste = true
    const antworten = liste(frage.answers).map((a) => {
      if (!a || typeof a !== 'object') return a
      const o = a as Block
      if (o.correct !== true) return o
      if (erste) {
        erste = false
        return o
      }
      return { ...o, correct: false }
    })
    const { mehrfach: _m, ...rest } = frage
    void _m
    const weg = anzahlRichtige(frage) - 1
    return {
      frage: { ...rest, type: 'multiple_choice', answers: antworten },
      verloren: weg > 0 ? [`Markierung „richtig“ bei ${weg} ${weg === 1 ? 'weiteren Antwort' : 'weiteren Antworten'}`] : [],
    }
  }

  const zielTyp = VIDEO_ARTEN.find((a) => a.wert === ziel)!.typ

  // Unveränderte Beispielfrage: einfach das Beispiel des Ziels (wie PROJ-95 E4)
  if (istVideoBeispiel(frage)) return { frage: neueVideoFrage(ziel, time), verloren: [] }

  // Auswahl ↔ Richtig/Falsch: PROJ-95 kennt den Übergang
  const quelleTyp = basis.type === 'single_choice' ? 'multiple_choice' : String(basis.type)
  if ((quelleTyp === 'multiple_choice' && zielTyp === 'true_false') || (quelleTyp === 'true_false' && zielTyp === 'multiple_choice')) {
    const plan = planeWechsel({ ...basis, type: quelleTyp }, zielTyp)
    if (plan) {
      const neu: Block = { time, ...plan.block }
      if (ziel === 'auswahl_mehrere') neu.mehrfach = true
      return { frage: neu, verloren: plan.verloren }
    }
  }

  // Zwischen Familien: Zeitpunkt + Fragetext bleiben, der Rest startet mit Beispielinhalt
  const text = leitText(frage).trim()
  const neu = neueVideoFrage(ziel, time)
  if (text) neu[leitFeld(zielTyp)] = text
  if (zielTyp === 'freitext' && text) delete neu.task
  return { frage: neu, verloren: verlorenBeim(frage) }
}

/** Was eine Frage außer Zeitpunkt und Fragetext enthält – das geht beim Familienwechsel verloren */
function verlorenBeim(frage: Block): string[] {
  const t = frageTyp(frage)
  const zahl = (n: number, e: string, m: string) => `${n} ${n === 1 ? e : m}`
  if (t === 'multiple_choice' || t === 'single_choice') {
    const n = liste(frage.answers).length
    return n ? [zahl(n, 'Antwort', 'Antworten')] : []
  }
  if (t === 'true_false') {
    const r = ['Angabe, ob die Aussage richtig ist']
    if (str(frage.feedback_correct).trim() || str(frage.feedback_wrong).trim()) r.push('Rückmeldungen')
    return r
  }
  if (t === 'fill_blanks') return str(frage.text).trim() ? ['Lückentext'] : []
  if (t === 'freitext') return str(frage.solution).trim() ? ['Musterlösung'] : []
  if (t === 'reihenfolge') {
    const n = liste(frage.items).length
    return n ? [zahl(n, 'Schritt', 'Schritte')] : []
  }
  if (t === 'drag_drop') {
    const n = liste(frage.items).length
    return n ? [zahl(n, 'Begriff', 'Begriffe')] : []
  }
  if (t === 'calculation_exercise') return str(frage.result).trim() ? ['Ergebnis'] : []
  // Unbekannter Typ (BUG-2): alles außer Zeitpunkt und Typ geht verloren – vorher nachfragen
  const rest = Object.keys(frage).filter((k) => k !== 'time' && k !== 'type' && frage[k] !== undefined && frage[k] !== '')
  return rest.length ? [`Inhalt der unbekannten Frage (${t})`] : []
}

/** Zeitpunkt in Sekunden, oder `null`, wenn er fehlt oder ungültig ist */
function sekunden(frage: Block): number | null {
  const n = Number(frage.time)
  return frage.time === '' || frage.time == null || !Number.isFinite(n) || n < 0 ? null : n
}

/**
 * Leise Hinweise im Formular: Zeitpunkte nicht aufsteigend, sehr viele Fragen.
 * Die Prüfstelle des Kerns meldet dasselbe; hier steht es direkt an der Liste.
 */
export function videoHinweise(fragen: Block[]): string[] {
  const out: string[] = []
  let vorher: { nr: number; sek: number } | null = null
  fragen.forEach((f, i) => {
    const sek = sekunden(f)
    if (sek === null) return
    if (vorher && sek < vorher.sek) out.push(`Frage ${i + 1} liegt vor Frage ${vorher.nr} im Video.`)
    vorher = { nr: i + 1, sek }
  })
  if (fragen.length > 10) out.push('Viele Fragen – das Video ggf. teilen.')
  return out
}

/**
 * Lässt sich ein Video-Block an Ort und Stelle bearbeiten? Nur wenn alle Fragen
 * Auswahlfragen mit einer richtigen Antwort sind – andere Typen gehen in die Schublade (Tech Design C).
 */
export function videoInSeite(block: Block): boolean {
  return liste(block.questions).every((f) => {
    if (!f || typeof f !== 'object') return false
    return videoArt(f as Block) === 'auswahl'
  })
}
