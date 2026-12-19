/**
 * Baukasten-Editor (PROJ-89): Struktur eines Materials und reine Operationen
 * darauf. Läuft im Browser und auf dem Server. Kein YAML hier – YAML liest und
 * schreibt nur der Werkzeugkiste-Kern (PyYAML), damit der Editor genau das
 * zeigt, was später gebaut wird.
 *
 * Die Struktur entspricht der Kapitel-YAML des Master-Prompts:
 *   cover · chapters[] (title, elements[]) · final_chapter (question_set, summary)
 * Unbekannte Felder werden immer unverändert durchgereicht.
 */

import { EIGENE_SEITE } from '@/lib/werkzeugkiste'

export type Block = { type: string } & Record<string, unknown>

export type Thema = { title?: string; elements: Block[] } & Record<string, unknown>

export type Deckblatt = { title?: string; subtitle?: string; school?: string; duration?: string } & Record<string, unknown>

export type Abschluss = Record<string, unknown>

export interface Struktur extends Record<string, unknown> {
  cover: Deckblatt
  chapters: Thema[]
  final_chapter?: Abschluss
}

/** Genaue Stelle eines Befunds (vom Kern) */
export type Stelle = { kapitel: number; element?: number } | { abschluss: true }

export interface EditorBefund {
  text: string
  schwere: 'hoch' | 'mittel'
  stellen: Stelle[]
}

/** Ein Bild aus dem Paket des Materials (PROJ-90): `pfad` ist der Name, wie er im Block steht */
export interface MaterialBild {
  pfad: string
  /** kleines Vorschaubild als data:-Adresse */
  vorschau: string
  breite: number
  hoehe: number
}

/** Was der Editor beim Öffnen bekommt */
export interface EditorDaten {
  id: string
  titel: string
  werkzeug: string
  struktur: Struktur
  /** Stand des gespeicherten Entwurfs (Zwei-Tabs-Regel); null = es gibt (noch) keinen */
  stand: string | null
  befunde: EditorBefund[] | null
  /** Ist der Link für alle aktiv bzw. liegt das Material im Regal? (Text im Veröffentlichen-Dialog) */
  oeffentlich: boolean
  imRegal: boolean
  /** PROJ-94: eigene Seite, die noch nie veröffentlicht wurde (Menü „Zurück auf das Grundgerüst“, Hinweis im Dialog) */
  nieVeroeffentlicht?: boolean
  /** PROJ-102: wer das Material gerade bearbeitet (die Zwischenablage gehört einer Person) */
  nutzer?: string
  /** PROJ-156: Verbesserungsvorschläge, die für dieses Material mit „Passt so“ ausgeblendet sind */
  ausgeblendet?: AusgeblendeterHinweis[]
}

/** Werkzeuge, deren Seite aus der Kapitel-YAML gebaut wird (E2) */
export const EDITIERBARE_WERKZEUGE = ['skript', 'kreativ', 'differenzierung', 'arbeitsblatt', 'lernsituation', 'belege', EIGENE_SEITE] as const

/** Obergrenze für den gespeicherten Entwurf (Zeichen JSON), wie die Datenbank-Regel */
export const ENTWURF_MAX_ZEICHEN = 2_400_000

/** Wie lange nach der letzten Eingabe automatisch gespeichert wird (E10: höchstens 2 s) */
export const SPEICHERN_NACH_MS = 1200

/** So viele Schritte merkt sich „Rückgängig“ mindestens (E11) */
export const RUECKGAENGIG_SCHRITTE = 60

export function istEditierbar(m: {
  werkzeug: string
  status: string
  format?: string | null
}): boolean {
  if (m.status === 'fertig' && m.werkzeug === EIGENE_SEITE) return true
  return (
    m.status === 'fertig' &&
    (EDITIERBARE_WERKZEUGE as readonly string[]).includes(m.werkzeug) &&
    m.format === 'seite'
  )
}

/**
 * Weg in den Baukasten für ein Material (PROJ-89, Paket 3):
 * - `bearbeiten`: fertige Interaktive Seite eines der fünf Kapitel-Werkzeuge
 * - `als-seite`: fertiges H5P-Material dieser Werkzeuge mit Antwort – erst als Seite kopieren (E12)
 */
export function baukastenWeg(m: { werkzeug: string; status: string; format?: string | null; hatAntwort?: boolean }): 'bearbeiten' | 'als-seite' | null {
  if (m.status !== 'fertig' || !(EDITIERBARE_WERKZEUGE as readonly string[]).includes(m.werkzeug)) return null
  if (m.werkzeug === EIGENE_SEITE) return 'bearbeiten'
  if (m.format === 'seite') return 'bearbeiten'
  if (m.format === 'h5p' && m.hatAntwort) return 'als-seite'
  return null
}

/** Adresse des Editors */
export function bearbeitenHref(id: string): string {
  return `/admin/werkzeugkiste/bearbeiten/${id}`
}

// ── Klartext ─────────────────────────────────────────────────────────────

/** Alle Typen, die seite.py baut – in Alltagssprache (nie `fill_blanks` in der Oberfläche) */
export const TYP_NAMEN: Record<string, string> = {
  text: 'Lehrtext',
  image: 'Bild',
  gallery: 'Bildergalerie',
  accordion: 'Begriffe zum Aufklappen',
  multiple_choice: 'Auswahlfrage',
  single_choice: 'Auswahlfrage (eine richtig)',
  single_choice_set: 'Schnellfragen',
  true_false: 'Richtig oder falsch',
  fill_blanks: 'Lückentext',
  advanced_fill_blanks: 'Lückentext mit Hinweis',
  drag_words: 'Wörter ziehen',
  mark_words: 'Wörter markieren',
  drag_drop: 'Zuordnen',
  crossword: 'Kreuzworträtsel',
  dialog_cards: 'Lernkarten zum Umdrehen',
  reihenfolge: 'Reihenfolge',
  summary: 'Zusammenfassung',
  question_set: 'Kapiteltest',
  calculation_example: 'Rechenbeispiel',
  calculation_exercise: 'Rechenaufgabe',
  arithmetic_quiz: 'Kopfrechnen',
  interactive_video: 'Video mit Fragen',
  beleg: 'Beleg',
  freitext: 'Offene Frage',
  trainer: 'Trainer',
  bildzuordnung: 'Bildzuordnung',
  hotspot: 'Stelle im Bild finden',
  find_words: 'Wörtersuche',
  memory_game: 'Memory',
  flashcards: 'Lernkarten zum Tippen',
  image_sequencing: 'Bilder ordnen',
  rechenweg: 'Rechenweg',
  fallakte: 'Fallakte',
  schaetzrunde: 'Schätzrunde',
  selbsteinschaetzung: 'Selbsteinschätzung',
  tabelle: 'Tabelle',
  diagramm: 'Diagramm',
  einbetten: 'Einbetten',
}

export function typName(typ: string): string {
  return TYP_NAMEN[typ] ?? 'Unbekannter Block'
}

export function istBekannterTyp(typ: string): boolean {
  return typ in TYP_NAMEN
}

/** HTML zu Klartext für die Kurzzeile (nur Anzeige, keine Sicherheitsfunktion) */
function klartext(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const KURZ_FELDER = ['title', 'titel', 'question', 'task', 'text', 'content', 'description', 'formula', 'caption', 'alt', 'path', 'url']

/** Die ersten Wörter eines Blocks für die Gliederung */
export function kurzzeile(block: Block, max = 70): string {
  for (const feld of KURZ_FELDER) {
    const wert = block[feld]
    if (typeof wert === 'string' && wert.trim()) {
      const t = klartext(wert)
      if (t) return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
    }
  }
  if (block.type === 'tabelle' && Array.isArray(block.zeilen) && block.zeilen.length) {
    const z = block.zeilen.length
    return `${z} ${z === 1 ? 'Zeile' : 'Zeilen'}`
  }
  for (const liste of ['questions', 'items', 'cards', 'answers', 'words', 'statements']) {
    const wert = block[liste]
    if (Array.isArray(wert) && wert.length) return `${wert.length} ${wert.length === 1 ? 'Eintrag' : 'Einträge'}`
  }
  return ''
}

// ── Operationen (immer neue Objekte, nie verändern) ─────────────────────

export interface Ort {
  thema: number
  block: number
}

function themenKopie(s: Struktur): Thema[] {
  return s.chapters.map((t) => ({ ...t, elements: [...t.elements] }))
}

/** Tiefe Kopie über JSON – die Struktur ist reines JSON */
export function kopie<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T
}

/**
 * Block verschieben. `nach.block` ist die Position im Zielthema **vor** dem
 * Entfernen (so liefern es Ziehen und „nach oben/unten“).
 */
export function verschiebeBlock(s: Struktur, von: Ort, nach: Ort): Struktur {
  const themen = themenKopie(s)
  const quelle = themen[von.thema]
  const ziel = themen[nach.thema]
  if (!quelle || !ziel || von.block < 0 || von.block >= quelle.elements.length) return s
  const [block] = quelle.elements.splice(von.block, 1)
  let index = nach.block
  if (von.thema === nach.thema && nach.block > von.block) index -= 1
  index = Math.max(0, Math.min(index, ziel.elements.length))
  if (von.thema === nach.thema && index === von.block) return s
  ziel.elements.splice(index, 0, block)
  return { ...s, chapters: themen }
}

export function verschiebeThema(s: Struktur, von: number, nach: number): Struktur {
  if (von === nach || von < 0 || nach < 0 || von >= s.chapters.length || nach >= s.chapters.length) return s
  const themen = [...s.chapters]
  const [t] = themen.splice(von, 1)
  themen.splice(nach, 0, t)
  return { ...s, chapters: themen }
}

export function loescheBlock(s: Struktur, ort: Ort): Struktur {
  const themen = themenKopie(s)
  if (!themen[ort.thema]?.elements[ort.block]) return s
  themen[ort.thema].elements.splice(ort.block, 1)
  return { ...s, chapters: themen }
}

export function dupliziereBlock(s: Struktur, ort: Ort): Struktur {
  const themen = themenKopie(s)
  const block = themen[ort.thema]?.elements[ort.block]
  if (!block) return s
  themen[ort.thema].elements.splice(ort.block + 1, 0, kopie(block))
  return { ...s, chapters: themen }
}

export function setzeBlock(s: Struktur, ort: Ort, block: Block): Struktur {
  const themen = themenKopie(s)
  if (!themen[ort.thema]?.elements[ort.block]) return s
  themen[ort.thema].elements[ort.block] = block
  return { ...s, chapters: themen }
}

export function loescheThema(s: Struktur, index: number): Struktur {
  if (!s.chapters[index]) return s
  return { ...s, chapters: s.chapters.filter((_, i) => i !== index) }
}

export function dupliziereThema(s: Struktur, index: number): Struktur {
  const t = s.chapters[index]
  if (!t) return s
  const neu = { ...kopie(t), title: `${t.title ?? 'Kapitel'} (Kopie)` }
  const themen = [...s.chapters]
  themen.splice(index + 1, 0, neu)
  return { ...s, chapters: themen }
}

export function neuesThema(s: Struktur, titel = 'Neues Kapitel'): Struktur {
  return { ...s, chapters: [...s.chapters, { title: titel, elements: [] }] }
}

export function setzeThemaTitel(s: Struktur, index: number, titel: string): Struktur {
  if (!s.chapters[index]) return s
  const themen = [...s.chapters]
  themen[index] = { ...themen[index], title: titel }
  return { ...s, chapters: themen }
}

export function setzeDeckblatt(s: Struktur, cover: Deckblatt): Struktur {
  return { ...s, cover }
}

export function setzeAbschluss(s: Struktur, abschluss: Abschluss | undefined): Struktur {
  const neu = { ...s }
  if (abschluss === undefined) delete neu.final_chapter
  else neu.final_chapter = abschluss
  return neu
}

// ── Befunde zuordnen ─────────────────────────────────────────────────────

export type BefundSchluessel = `k${number}` | `k${number}-e${number}` | 'abschluss'

export function stellenSchluessel(stelle: Stelle): BefundSchluessel {
  if ('abschluss' in stelle) return 'abschluss'
  return stelle.element === undefined ? `k${stelle.kapitel}` : `k${stelle.kapitel}-e${stelle.element}`
}

/** Wie viele Befunde hängen an welchem Thema/Block? (ein Befund kann mehrere Stellen haben) */
export function befundeJeStelle(befunde: EditorBefund[] | null): Map<BefundSchluessel, number> {
  const karte = new Map<BefundSchluessel, number>()
  for (const b of befunde ?? []) {
    for (const st of b.stellen) {
      const k = stellenSchluessel(st)
      karte.set(k, (karte.get(k) ?? 0) + 1)
    }
  }
  return karte
}

/** Sprungmarke in der Editor-Vorschau (data-wk im Kern) */
export function sprungmarke(ort: Ort | 'deckblatt' | 'abschluss' | { thema: number }): string {
  if (ort === 'deckblatt') return 'deckblatt'
  if (ort === 'abschluss') return 'abschluss'
  return 'block' in ort ? `k${ort.thema}-e${ort.block}` : `k${ort.thema}`
}

// ── Inhaltsgleich und „Passt so“ (PROJ-156) ────────────────────────────

/**
 * JSON mit sortierten Schlüsseln: Die Datenbank (jsonb) ordnet Schlüssel um, der Browser nicht.
 * Gleicher Inhalt ergibt so immer denselben Text. `undefined` fällt weg wie bei JSON.stringify.
 */
export function stabilesJson(wert: unknown): string {
  if (wert === null || typeof wert !== 'object') return JSON.stringify(wert) ?? 'null'
  if (Array.isArray(wert)) return `[${wert.map((w) => (w === undefined ? 'null' : stabilesJson(w))).join(',')}]`
  const o = wert as Record<string, unknown>
  const teile = Object.keys(o)
    .sort()
    .filter((k) => o[k] !== undefined && typeof o[k] !== 'function')
    .map((k) => `${JSON.stringify(k)}:${stabilesJson(o[k])}`)
  return `{${teile.join(',')}}`
}

/** Kurze Prüfsumme (cyrb53, 53 Bit, hex) – läuft im Browser und auf dem Server gleich */
export function kurzerAbdruck(text: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
}

/** Ein mit „Passt so“ ausgeblendeter Vorschlag: welcher Hinweis, wo, und wie die Stelle damals aussah */
export interface AusgeblendeterHinweis {
  /** Titel des Hinweises ohne Ort („Du-Form statt Sie-Form“) */
  titel: string
  /** Art der Stelle: `kapitel`, `element`, `abschluss` oder `ganz` (ganzes Material) */
  ort: 'kapitel' | 'element' | 'abschluss' | 'ganz'
  /** Abdruck des Inhalts der Stelle; leer beim ganzen Material (bleibt dann ausgeblendet) */
  abdruck: string
}

export const AUSGEBLENDET_MAX = 200

/** Titel eines Hinweises ohne den Ort davor („Kapitel 1 – Du-Form …“ → „Du-Form …“) */
export function hinweisTitel(text: string): string {
  const i = text.indexOf(' – ')
  return (i >= 0 ? text.slice(i + 3) : text).trim()
}

/**
 * Schlüssel eines Vorschlags für „Passt so“. Der Abgleich läuft über den Inhalt der Stelle, nicht über ihre
 * Nummer: Ein verschobenes, aber unverändertes Element bleibt ausgeblendet, ein geändertes kommt wieder.
 */
export function hinweisSchluessel(b: EditorBefund, s: Struktur): AusgeblendeterHinweis {
  const titel = hinweisTitel(b.text).slice(0, 300)
  const st = b.stellen[0]
  if (!st) return { titel, ort: 'ganz', abdruck: '' }
  if ('abschluss' in st) return { titel, ort: 'abschluss', abdruck: kurzerAbdruck(stabilesJson(s.final_chapter ?? null)) }
  const kapitel = s.chapters[st.kapitel]
  if (st.element === undefined) return { titel, ort: 'kapitel', abdruck: kurzerAbdruck(stabilesJson(kapitel ?? null)) }
  return { titel, ort: 'element', abdruck: kurzerAbdruck(stabilesJson(kapitel?.elements[st.element] ?? null)) }
}

export function gleicherHinweis(a: AusgeblendeterHinweis, b: AusgeblendeterHinweis): boolean {
  return a.titel === b.titel && a.ort === b.ort && a.abdruck === b.abdruck
}

/** Vorschläge ohne die mit „Passt so“ ausgeblendeten */
export function ohneAusgeblendete(befunde: EditorBefund[], s: Struktur, aus: AusgeblendeterHinweis[]): EditorBefund[] {
  if (!aus.length) return befunde
  return befunde.filter((b) => {
    const k = hinweisSchluessel(b, s)
    return !aus.some((a) => gleicherHinweis(a, k))
  })
}

// ── Eigene Seite ohne Skript (PROJ-94) ────────────────────────────────────

/** Schule, wie sie die Werkzeugkiste vorbelegt */
export const STANDARD_SCHULE = 'Berufsschule für Spedition und Touristik'

/** Höchstlänge des Untertitels beim Anlegen */
export const UNTERTITEL_MAX = 200

/**
 * Unter welchem Werkzeug-Namen der Kern eine Seite liest, prüft und baut. Er
 * kennt „Eigene Seite“ nicht und braucht es nicht: Als Seite gelten für jedes
 * Werkzeug dieselben Regeln, und ohne Skript fallen die Regeln für „Ganzes
 * Skript“ und „Kreativ“ weg. „Arbeitsblatt“ ist dafür das neutrale Werkzeug.
 */
export function kernWerkzeug(werkzeug: string): string {
  return werkzeug === EIGENE_SEITE ? 'arbeitsblatt' : werkzeug
}

/** Ist das Material eine selbst gebaute Seite (ohne Skript, ohne KI)? */
export function istEigeneSeite(werkzeug: string | null | undefined): boolean {
  return werkzeug === EIGENE_SEITE
}

/**
 * Eine eigene Seite, die noch nie veröffentlicht wurde: Es gibt weder eine
 * gespeicherte Fassung (Antwort) noch ein Ergebnis. Abgeleitet, nicht gespeichert
 * – so kann es nicht von der Wirklichkeit abweichen.
 */
export function nieVeroeffentlicht(m: { werkzeug: string; antwort?: string | null; hatAntwort?: boolean | null; ergebnis?: unknown }): boolean {
  return istEigeneSeite(m.werkzeug) && !m.antwort && !m.hatAntwort && !m.ergebnis
}

/**
 * Startinhalt einer eigenen Seite (E2): Deckblatt, ein Thema „Thema 1“ mit
 * Lernziele-Box und Kapitelbalken, eine leere Lernzielkontrolle. Boxen stehen
 * als Klasse (wie im aktuellen Master-Prompt), das Schuldesign setzt der Kern.
 */
export function grundgeruest(titel: string, untertitel?: string | null): Struktur {
  const unter = (untertitel ?? '').trim()
  return {
    cover: {
      title: titel.trim(),
      ...(unter ? { subtitle: unter } : {}),
      school: STANDARD_SCHULE,
      duration: '',
    },
    chapters: [
      {
        title: 'Kapitel 1',
        elements: [
          {
            type: 'text',
            content: '<div class="lernziele"><p>Nach diesem Kapitel können Sie …</p><ul><li></li></ul></div><h2>Kapitel 1</h2><p></p>',
          },
        ],
      },
    ],
    final_chapter: { title: 'Lernzielkontrolle' },
  }
}

/**
 * Hat die Seite schon Aufgaben? Ja, sobald ein Block kein reiner Text ist oder die
 * Lernzielkontrolle mehr als einen Titel hat (PROJ-94, Hinweis beim Veröffentlichen).
 */
export function hatAufgaben(struktur: Struktur): boolean {
  if (struktur.chapters.some((k) => k.elements.some((b) => b.type !== 'text'))) return true
  const abschluss = struktur.final_chapter ?? {}
  return Object.entries(abschluss).some(([schluessel, wert]) => {
    if (schluessel === 'title') return false
    if (Array.isArray(wert)) return wert.length > 0
    return wert !== null && wert !== undefined && wert !== ''
  })
}
