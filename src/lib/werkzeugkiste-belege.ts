import VORLAGEN_ROH from './werkzeugkiste-belege-vorlagen.json'
import type { Block, EditorBefund, Struktur } from './werkzeugkiste-editor'

/**
 * Belege-Werkstatt (PROJ-164) — die Belege-Regeln an einer Stelle, ohne Oberfläche:
 * Vorwahl der Belege, Zahlen und Daten in deutscher Schreibweise, Prüfung („passt alles
 * zusammen?“) und die Fehler zum Finden (einbauen und entfernen).
 *
 * Die Felder der Vorlagen stehen in `werkzeugkiste-belege-vorlagen.json`, einer Kopie von
 * `belege_vorlagen.json` im Kern (der Test vergleicht beide). Gezeichnet werden die Belege
 * nur im Kern (`belege.py`).
 *
 * Fehler baut die App ein, nicht die KI: So ist jeder Fehler eindeutig (genau ein Feld,
 * ein klar richtiger Wert), die Zahl stimmt genau, und die Lösung stimmt immer.
 */

// ── Vorlagen ────────────────────────────────────────────────────────────────

export type BelegArt = 'speditionsauftrag' | 'cmr' | 'lieferschein' | 'packliste' | 'rechnung' | 'email'

export interface VorlagenFeld {
  key: string
  label: string
  pflicht: boolean
  breite: number
  max: number
  art?: 'text' | 'zahl' | 'betrag' | 'datum' | 'unterschrift'
  hinweis?: string
  unter_tabelle?: boolean
}

export interface VorlagenSpalte {
  key: string
  label: string
  art?: 'zahl' | 'betrag'
}

export interface Vorlage {
  name: string
  titel: string
  untertitel?: string
  fuss?: string
  felder: VorlagenFeld[]
  positionen?: VorlagenSpalte[]
}

export const VORLAGEN = (VORLAGEN_ROH as unknown as { arten: Record<BelegArt, Vorlage> }).arten

export const BELEG_ARTEN = Object.keys(VORLAGEN) as BelegArt[]

export const FEHLER_MIN = 1
export const FEHLER_MAX = 5
export const FEHLER_STANDARD = 3
export const FALL_MIN_ZEICHEN = 20
export const FALL_MAX_ZEICHEN = 1_000

export function istBelegArt(x: unknown): x is BelegArt {
  return typeof x === 'string' && (BELEG_ARTEN as string[]).includes(x)
}

export function belegName(art: string): string {
  return istBelegArt(art) ? VORLAGEN[art].name : 'Beleg'
}

/** „f11“ → „11 Bruttogewicht in kg“; „positionen.2.betrag“ → „Position 3, Betrag €“ (wie `belege.feld_name` im Kern) */
export function feldName(art: string, pfad: string): string {
  if (!istBelegArt(art)) return pfad
  const m = /^positionen\.(\d+)\.(\w+)$/.exec(pfad)
  if (m) {
    const spalte = VORLAGEN[art].positionen?.find((s) => s.key === m[2])
    return `Position ${Number(m[1]) + 1}, ${spalte?.label ?? m[2]}`
  }
  return VORLAGEN[art].felder.find((f) => f.key === pfad)?.label ?? pfad
}

// ── Eingabe „Fall“ und Vorwahl ──────────────────────────────────────────────

export type Verkehrstraeger = 'strasse' | 'schiene' | 'luft' | 'see' | 'binnenschiff'
export type Raum = 'national' | 'grenzueberschreitend'

export const VERKEHRSTRAEGER: { key: Verkehrstraeger; label: string }[] = [
  { key: 'strasse', label: 'Straße' },
  { key: 'schiene', label: 'Schiene' },
  { key: 'luft', label: 'Luft' },
  { key: 'see', label: 'See' },
  { key: 'binnenschiff', label: 'Binnenschiff' },
]

export function pruefeFall(text: string): string | null {
  const t = text.trim()
  if (t.length < FALL_MIN_ZEICHEN) return `Bitte beschreib den Fall in ein, zwei Sätzen (mindestens ${FALL_MIN_ZEICHEN} Zeichen).`
  if (t.length > FALL_MAX_ZEICHEN) return `Der Fall ist zu lang (höchstens ${FALL_MAX_ZEICHEN.toLocaleString('de-DE')} Zeichen).`
  return null
}

const PACKSTUECK_WORT = /(paletten|europaletten|gitterboxen|kartons|kisten|colli|packstücke|fässer|säcke|rollen|ballen|stück)\b/i

/** Mehr als ein Packstück? „18 Paletten“ ja, „1 Kiste“ nein, „Paletten“ ohne Zahl ja (Mehrzahl) */
export function mehrerePackstuecke(fall: string): boolean {
  const m = /(\d[\d.]*)\s*(?:x\s*)?([a-zäöüß-]+)/gi
  for (const treffer of fall.matchAll(m)) {
    if (PACKSTUECK_WORT.test(treffer[2]) && Number(treffer[1].replace(/\./g, '')) >= 2) return true
  }
  return /\b(paletten|gitterboxen|kartons|kisten|packstücke|fässer|säcke)\b/i.test(fall) && !/\b(eine?|1)\s+(palette|kiste|karton)\b/i.test(fall)
}

/** Vorwahl nach der Tabelle der Spec: Auftrag, Lieferschein, Rechnung, E-Mail immer; CMR bei Straße grenzüberschreitend; Packliste bei mehreren Packstücken */
export function vorwahl(e: { verkehrstraeger: string; raum: string; fall: string }): BelegArt[] {
  return BELEG_ARTEN.filter((art) => {
    if (art === 'cmr') return e.verkehrstraeger === 'strasse' && e.raum === 'grenzueberschreitend'
    if (art === 'packliste') return mehrerePackstuecke(e.fall)
    return true
  })
}

/** Hinweise zu gewählten Belegen, die nicht zum Fall passen. Die Lehrkraft darf trotzdem weitermachen. */
export function unpassendeBelege(arten: BelegArt[], e: { verkehrstraeger: string; raum: string }): string[] {
  const aus: string[] = []
  if (arten.includes('cmr') && e.verkehrstraeger !== 'strasse') aus.push('CMR gilt für den Straßengüterverkehr.')
  else if (arten.includes('cmr') && e.raum !== 'grenzueberschreitend') {
    aus.push('Der CMR-Frachtbrief gilt für grenzüberschreitende Transporte. National genügt ein Frachtbrief nach HGB.')
  }
  return aus
}

/** Gewählte Belege aus den Einstellungen („cmr,rechnung“), in fester Reihenfolge */
export function belegeAusEinstellung(wert: string | undefined): BelegArt[] {
  const gewaehlt = new Set((wert ?? '').split(',').map((s) => s.trim()))
  return BELEG_ARTEN.filter((a) => gewaehlt.has(a))
}

// ── Zahlen, Beträge und Daten ───────────────────────────────────────────────

/** Leerzeichen, geschütztes und schmales geschütztes Leerzeichen als Tausendertrenner (DIN 5008: „12 600 kg“) */
const LEER_TRENNER = /[ \u00A0\u202F]/
const ZAHL_TOKEN = /-?\d{1,3}(?:[ \u00A0\u202F]\d{3})+(?:,\d+)?|-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?(?:\.\d+)?/

/**
 * Erste Zahl im Text in deutscher Schreibweise lesen: „12.600 kg“ → 12600, „1.850,00 €“ → 1850,
 * „12,5“ → 12,5, „12 600 kg“ → 12600. Englische Schreibweise wird umgerechnet, wo sie eindeutig ist: „1,850.00“ → 1850,
 * „1850.5“ → 1850,5. Ohne Zahl → null.
 */
export function leseZahl(text: string | undefined | null): number | null {
  const m = ZAHL_TOKEN.exec(String(text ?? '').replace(/−/g, '-'))
  if (!m) return null
  const roh = m[0]
  if (LEER_TRENNER.test(roh)) {
    const n = Number(roh.replace(/[ \u00A0\u202F]/g, '').replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  if (/^-?\d{1,3}(?:,\d{3})+\.\d+$/.test(roh)) return Number(roh.replace(/,/g, '')) // englisch: 1,850.00
  if (/^-?\d+\.\d+$/.test(roh) && !/^-?\d{1,3}\.\d{3}$/.test(roh)) return Number(roh) // englischer Dezimalpunkt: 1850.5
  const n = Number(roh.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** Stellen nach dem Komma der ersten Zahl im Text (für gleiches Aussehen beim Ersetzen) */
function nachkomma(text: string): number {
  const m = ZAHL_TOKEN.exec(text)
  const k = m ? /,(\d+)$/.exec(m[0]) : null
  return k ? k[1].length : 0
}

export function formatZahl(n: number, stellen = 0): string {
  return n.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen })
}

/** Ersetzt die erste Zahl im Text durch `neu` und behält Einheit, Nachkommastellen und Tausendertrenner („12 600 kg“ → „12 900 kg“) */
export function ersetzeZahl(text: string, neu: number): string {
  const stellen = nachkomma(text)
  const token = ZAHL_TOKEN.exec(text)?.[0] ?? ''
  const trenner = LEER_TRENNER.exec(token)?.[0]
  const formatiert = trenner ? formatZahl(neu, stellen).replace(/\./g, trenner) : formatZahl(neu, stellen)
  return token ? text.replace(ZAHL_TOKEN, formatiert) : formatiert
}

const DATUM = /(\d{1,2})\.(\d{1,2})\.(\d{4})/

/** Erstes Datum „TT.MM.JJJJ“ als Tageszahl (UTC), sonst null */
export function leseDatum(text: string | undefined | null): number | null {
  const m = DATUM.exec(String(text ?? ''))
  if (!m) return null
  const t = Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  const d = new Date(t)
  if (d.getUTCDate() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1) return null
  return t / 86_400_000
}

function datumText(tag: number): string {
  const d = new Date(tag * 86_400_000)
  return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`
}

export function ersetzeDatum(text: string, tag: number): string {
  return DATUM.test(text) ? text.replace(DATUM, datumText(tag)) : datumText(tag)
}

// ── Belege einer Seite ─────────────────────────────────────────────────────

export interface BelegFehler {
  /** „f11“ oder „positionen.2.betrag“ */
  feld: string
  falsch: string
  richtig: string
  begruendung: string
  regel: string
}

export interface BelegBlock extends Block {
  type: 'beleg'
  art: BelegArt
  felder: Record<string, string>
  positionen?: Record<string, string>[]
  fehler?: BelegFehler[]
  nicht_geliefert?: boolean
}

export interface BelegStelle {
  kapitel: number
  element: number
  block: BelegBlock
}

export function istBeleg(b: unknown): b is BelegBlock {
  return !!b && typeof b === 'object' && (b as Block).type === 'beleg' && istBelegArt((b as Block).art)
}

export function belegeDer(struktur: Struktur): BelegStelle[] {
  const aus: BelegStelle[] = []
  struktur.chapters.forEach((k, ki) =>
    (k.elements ?? []).forEach((b, ei) => {
      if (istBeleg(b)) aus.push({ kapitel: ki, element: ei, block: b })
    }),
  )
  return aus
}

export function leseFeld(b: BelegBlock, pfad: string): string {
  const m = /^positionen\.(\d+)\.(\w+)$/.exec(pfad)
  if (m) return String(b.positionen?.[Number(m[1])]?.[m[2]] ?? '')
  return String(b.felder?.[pfad] ?? '')
}

function setzeFeld(b: BelegBlock, pfad: string, wert: string): void {
  const m = /^positionen\.(\d+)\.(\w+)$/.exec(pfad)
  if (m) {
    const zeile = b.positionen?.[Number(m[1])]
    if (zeile) zeile[m[2]] = wert
    return
  }
  b.felder = { ...(b.felder ?? {}), [pfad]: wert }
}

function klon<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T
}

/** Sicht ohne die absichtlichen Fehler: steht noch der falsche Wert, gilt der richtige */
function bereinigt(b: BelegBlock): BelegBlock {
  const c = klon(b)
  for (const f of b.fehler ?? []) if (leseFeld(b, f.feld) === f.falsch) setzeFeld(c, f.feld, f.richtig)
  delete c.fehler
  return c
}

/** Seitenweite Nummer jedes absichtlichen Fehlers („Absichtlicher Fehler 2 von 3“), in Seitenreihenfolge wie im Kern */
export function fehlerNummern(struktur: Struktur): { stelle: BelegStelle; fehler: BelegFehler; nr: number }[] {
  const aus: { stelle: BelegStelle; fehler: BelegFehler; nr: number }[] = []
  for (const s of belegeDer(struktur)) for (const f of s.block.fehler ?? []) aus.push({ stelle: s, fehler: f, nr: aus.length + 1 })
  return aus
}

// ── Prüfung ─────────────────────────────────────────────────────────────────

export interface BelegBefund extends EditorBefund {
  /** Feld im Beleg, zu dem der Befund gehört (für den Sprung in der Schublade) */
  feld?: string
}

export const HINWEIS_ECHTE_FIRMEN = 'Bitte prüf, dass keine echten Firmen oder Personen vorkommen.'

function stelleVon(s: BelegStelle) {
  return [{ kapitel: s.kapitel, element: s.element }]
}

function nameZeile(text: string): string {
  return text
    .split(/\n|,/)[0]
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function gleicheNamen(a: string, b: string): boolean {
  const x = nameZeile(a)
  const y = nameZeile(b)
  return !!x && !!y && (x === y || x.includes(y) || y.includes(x))
}

const EURO = (n: number) => `${formatZahl(n, 2)} €`
const CENT = 0.005

/**
 * Prüft alle Belege einer Seite: fehlende Pflichtfelder, zu lange Felder, unlesbare Zahlen,
 * Widersprüche zwischen den Belegen und Rechenfehler der Rechnung. Die absichtlichen Fehler
 * zählen dabei nicht als Widerspruch. `fehlerSoll` = bestellte Zahl der Fehler (sonst keine Prüfung der Zahl).
 */
export function pruefeBelege(struktur: Struktur, optionen: { fehlerSoll?: number } = {}): BelegBefund[] {
  const stellen = belegeDer(struktur)
  if (stellen.length === 0) return []
  const befunde: BelegBefund[] = []
  const hoch = (text: string, s: BelegStelle | BelegStelle[], feld?: string) =>
    befunde.push({ text, schwere: 'hoch', stellen: (Array.isArray(s) ? s : [s]).flatMap(stelleVon), ...(feld ? { feld } : {}) })
  const mittel = (text: string, s: BelegStelle | BelegStelle[], feld?: string) =>
    befunde.push({ text, schwere: 'mittel', stellen: (Array.isArray(s) ? s : [s]).flatMap(stelleVon), ...(feld ? { feld } : {}) })

  // Je Beleg: Vollständigkeit, Länge, Zahlen; absichtliche Fehler, die inzwischen geändert wurden
  const sicht = new Map<BelegArt, { s: BelegStelle; b: BelegBlock }>()
  for (const s of stellen) {
    const name = belegName(s.block.art)
    if (s.block.nicht_geliefert) hoch(`${name}: von der KI nicht geliefert – bitte ausfüllen oder abwählen.`, s)
    const absichtlichLeer = new Set((s.block.fehler ?? []).filter((f) => f.falsch === '').map((f) => f.feld))
    for (const f of VORLAGEN[s.block.art].felder) {
      const wert = leseFeld(s.block, f.key)
      if (f.pflicht && !wert.trim() && !absichtlichLeer.has(f.key) && !s.block.nicht_geliefert) {
        mittel(`${name}: „${f.label}“ fehlt.`, s, f.key)
      }
      if (wert.length > f.max) mittel(`${name}: „${f.label}“ ist zu lang für den Beleg.`, s, f.key)
      if ((f.art === 'zahl' || f.art === 'betrag') && wert.trim() && leseZahl(wert) === null) {
        mittel(`${name}: „${f.label}“ ist keine eindeutige Zahl. Bitte in deutscher Schreibweise angeben (z. B. 1.850,00).`, s, f.key)
      }
    }
    for (const f of s.block.fehler ?? []) {
      if (leseFeld(s.block, f.feld) !== f.falsch) {
        mittel(`${name}: Der absichtliche Fehler in „${feldName(s.block.art, f.feld)}“ wurde geändert. Fehler entfernen oder Wert zurücksetzen.`, s, f.feld)
      }
    }
    if (!sicht.has(s.block.art)) sicht.set(s.block.art, { s, b: bereinigt(s.block) })
  }

  const wert = (art: BelegArt, feld: string) => {
    const x = sicht.get(art)
    return x ? { s: x.s, art, feld, text: leseFeld(x.b, feld) } : null
  }
  type Quelle = NonNullable<ReturnType<typeof wert>>
  const vorhanden = (...q: (Quelle | null)[]) => q.filter((x): x is Quelle => !!x && !!x.text.trim())

  // Gleiche Zahl in allen Belegen
  const zahlGleich = (was: string, einheit: string, quellen: Quelle[]) => {
    const lesbar = quellen.map((q) => ({ ...q, n: leseZahl(q.text) })).filter((q) => q.n !== null)
    if (new Set(lesbar.map((q) => q.n)).size > 1) {
      const liste = lesbar.map((q) => `${belegName(q.art)} ${formatZahl(q.n!)}${einheit}`).join(', ')
      hoch(`${was} passt nicht zusammen: ${liste}.`, lesbar.map((q) => q.s), lesbar[0].feld)
    }
  }
  zahlGleich('Bruttogewicht', ' kg', vorhanden(wert('speditionsauftrag', 'bruttogewicht'), wert('cmr', 'f11'), wert('lieferschein', 'bruttogewicht'), wert('packliste', 'summe_brutto')))
  zahlGleich('Anzahl Packstücke', '', vorhanden(wert('speditionsauftrag', 'packstuecke'), wert('cmr', 'f7'), wert('lieferschein', 'packstuecke'), wert('packliste', 'summe_packstuecke')))

  // Gleiche Namen von Absender und Empfänger
  const namenGleich = (was: string, quellen: Quelle[]) => {
    const [erste, ...rest] = quellen
    const anders = rest.filter((q) => !gleicheNamen(erste.text, q.text))
    if (erste && anders.length) {
      hoch(`${was} passt nicht zusammen: ${[erste, ...anders].map((q) => `${belegName(q.art)} „${q.text.split(/\n|,/)[0].trim()}“`).join(', ')}.`, [erste, ...anders].map((q) => q.s), anders[0].feld)
    }
  }
  namenGleich('Absender', vorhanden(wert('speditionsauftrag', 'auftraggeber'), wert('cmr', 'f1'), wert('lieferschein', 'lieferant'), wert('packliste', 'absender')))
  namenGleich('Empfänger', vorhanden(wert('speditionsauftrag', 'empfaenger'), wert('cmr', 'f2'), wert('lieferschein', 'empfaenger'), wert('packliste', 'empfaenger')))

  // Postleitzahl des Empfängers
  const plz = vorhanden(wert('speditionsauftrag', 'empfaenger'), wert('cmr', 'f2'), wert('lieferschein', 'empfaenger'), wert('packliste', 'empfaenger'))
    .map((q) => ({ ...q, plz: /\b\d{5}\b/.exec(q.text)?.[0] ?? null }))
    .filter((q) => q.plz)
  if (new Set(plz.map((q) => q.plz)).size > 1) {
    hoch(`Postleitzahl des Empfängers passt nicht zusammen: ${plz.map((q) => `${belegName(q.art)} ${q.plz}`).join(', ')}.`, plz.map((q) => q.s), plz[0].feld)
  }

  // Daten in der richtigen Reihenfolge
  const tag = (q: Quelle | null) => (q ? leseDatum(q.text) : null)
  const auftrag = wert('speditionsauftrag', 'auftragsdatum')
  const laden = wert('speditionsauftrag', 'ladedatum')
  const uebernahme = wert('cmr', 'f4')
  const rechnung = wert('rechnung', 'rechnungsdatum')
  const lieferschein = wert('lieferschein', 'lieferdatum')
  const vor = (a: Quelle | null, b: Quelle | null, satz: string) => {
    const x = tag(a)
    const y = tag(b)
    if (a && b && x !== null && y !== null && x > y) hoch(satz, [a.s, b.s], b.feld)
  }
  vor(auftrag, laden, 'Das Ladedatum liegt vor dem Auftragsdatum.')
  vor(auftrag, uebernahme, 'Die Übernahme im CMR (Feld 4) liegt vor dem Auftragsdatum.')
  vor(auftrag, lieferschein, 'Das Lieferdatum im Lieferschein liegt vor dem Auftragsdatum.')
  vor(laden, rechnung, 'Die Rechnung ist vor der Leistung (Ladedatum) ausgestellt.')
  vor(uebernahme, rechnung, 'Die Rechnung ist vor der Übernahme des Gutes (CMR Feld 4) ausgestellt.')
  if (laden && uebernahme && tag(laden) !== null && tag(uebernahme) !== null && tag(laden) !== tag(uebernahme)) {
    hoch('Ladedatum im Speditionsauftrag und Übernahme im CMR (Feld 4) sind verschieden.', [laden.s, uebernahme.s], 'f4')
  }

  // Packliste in sich
  const pl = sicht.get('packliste')
  if (pl && (pl.b.positionen?.length ?? 0) > 0) {
    for (const [spalte, summe, was] of [['brutto', 'summe_brutto', 'Bruttogewicht'], ['netto', 'summe_netto', 'Nettogewicht']] as const) {
      const werte = pl.b.positionen!.map((z) => leseZahl(z[spalte]))
      const soll = leseZahl(pl.b.felder[summe])
      if (soll !== null && werte.every((w) => w !== null)) {
        const ist = werte.reduce((a, w) => a + w!, 0)
        if (Math.abs(ist - soll) > CENT) hoch(`Packliste: Die Summe ${was} (${formatZahl(soll)} kg) passt nicht zu den Zeilen (${formatZahl(ist)} kg).`, pl.s, summe)
      }
    }
  }

  // Rechnung: Positionen, Summe, Umsatzsteuer
  const re = sicht.get('rechnung')
  if (re) {
    const name = belegName('rechnung')
    const zeilen = re.b.positionen ?? []
    let summe = 0
    let alleLesbar = zeilen.length > 0
    zeilen.forEach((z, i) => {
      const menge = leseZahl(z.menge)
      const preis = leseZahl(z.einzelpreis)
      const betrag = leseZahl(z.betrag)
      if (betrag === null) alleLesbar = false
      else summe += betrag
      if (menge !== null && preis !== null && betrag !== null && Math.abs(menge * preis - betrag) > CENT) {
        hoch(`${name}: In Position ${i + 1} ist Menge × Einzelpreis ${EURO(menge * preis)}, nicht ${EURO(betrag)}.`, re.s, `positionen.${i}.betrag`)
      }
    })
    const netto = leseZahl(re.b.felder.netto)
    const satz = leseZahl(re.b.felder.ust_satz)
    const ust = leseZahl(re.b.felder.ust_betrag)
    const brutto = leseZahl(re.b.felder.brutto)
    if (alleLesbar && netto !== null && Math.abs(summe - netto) > CENT) {
      hoch(`${name}: Summe netto ${EURO(netto)} passt nicht zur Summe der Positionen (${EURO(summe)}).`, re.s, 'netto')
    }
    if (satz !== null && ![0, 7, 19].includes(satz)) mittel(`${name}: Ein Umsatzsteuersatz von ${formatZahl(satz)} % gibt es in Deutschland nicht.`, re.s, 'ust_satz')
    if (netto !== null && satz !== null && ust !== null && Math.abs(Math.round(netto * satz) / 100 - ust) > CENT) {
      hoch(`${name}: ${formatZahl(satz)} % von ${EURO(netto)} sind ${EURO(Math.round(netto * satz) / 100)}, nicht ${EURO(ust)}.`, re.s, 'ust_betrag')
    }
    if (netto !== null && ust !== null && brutto !== null && Math.abs(netto + ust - brutto) > CENT) {
      hoch(`${name}: Rechnungsbetrag ${EURO(brutto)} ist nicht netto plus Umsatzsteuer (${EURO(netto + ust)}).`, re.s, 'brutto')
    }
    if (satz === 0 && !re.b.felder.steuerhinweis?.trim()) {
      mittel(`${name}: Ohne Umsatzsteuer braucht die Rechnung einen Hinweis auf die Steuerbefreiung (§ 14 Abs. 4 Nr. 8 UStG).`, re.s, 'steuerhinweis')
    }
  }

  // Zahl der Fehler zum Finden
  const ist = fehlerNummern(struktur).length
  if (optionen.fehlerSoll !== undefined && optionen.fehlerSoll !== ist) {
    mittel(`Bestellt waren ${optionen.fehlerSoll} Fehler zum Finden, eingebaut sind ${ist}.`, stellen)
  }

  mittel(HINWEIS_ECHTE_FIRMEN, stellen)
  return befunde
}

// ── Fehler zum Finden ───────────────────────────────────────────────────────

/** Kleiner, fester Zufall: derselbe Startwert ergibt immer dieselben Fehler (erneut prüfen ändert nichts) */
function zufall(startwert: string): () => number {
  let h = 2166136261
  for (let i = 0; i < startwert.length; i++) h = Math.imul(h ^ startwert.charCodeAt(i), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Belegsicht = Map<BelegArt, BelegBlock>

interface Vorschlag {
  art: BelegArt
  feld: string
  falsch: string
  begruendung: string
  regel: string
  /** Felder („art:feld“), die den richtigen Wert belegen. Sie dürfen keinen weiteren Fehler bekommen, sonst wäre der Fehler nicht mehr eindeutig. */
  beweis: string[]
}

const ort = (art: BelegArt, feld: string) => `${art}:${feld}`

/** Eine Regel nennt alle Stellen, an denen sie einen eindeutigen Fehler setzen könnte */
type Regel = (b: Belegsicht, z: () => number) => Vorschlag[]

const waehle = <T>(liste: T[], z: () => number): T | undefined => liste[Math.floor(z() * liste.length)]

function gemischt<T>(liste: T[], z: () => number): T[] {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(z() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Andere Zahl, die plausibel aussieht und sicher abweicht */
function verschoben(n: number, z: () => number, schritte: number[]): number {
  const kandidaten = schritte.map((s) => n + s).filter((x) => x > 0 && x !== n)
  return waehle(kandidaten, z) ?? n + schritte[0]
}

const GEWICHT_QUELLEN: [BelegArt, string][] = [
  ['cmr', 'f11'],
  ['lieferschein', 'bruttogewicht'],
  ['speditionsauftrag', 'bruttogewicht'],
  ['packliste', 'summe_brutto'],
]
const PACKSTUECK_QUELLEN: [BelegArt, string][] = [
  ['cmr', 'f7'],
  ['lieferschein', 'packstuecke'],
  ['speditionsauftrag', 'packstuecke'],
  ['packliste', 'summe_packstuecke'],
]
const EMPFAENGER_QUELLEN: [BelegArt, string][] = [
  ['cmr', 'f2'],
  ['lieferschein', 'empfaenger'],
  ['packliste', 'empfaenger'],
  ['speditionsauftrag', 'empfaenger'],
]

/**
 * Ein Wert, der in mehreren Belegen gleich steht, weicht in einem ab. Eindeutig ist das nur,
 * wenn mindestens zwei andere Belege den richtigen Wert nennen (Mehrheit) – bei zwei Belegen
 * wüsste niemand, welcher stimmt.
 */
function abweichung(quellen: [BelegArt, string][], was: string, regel: string, schritte: (n: number) => number[]): Regel {
  return (b, z) => {
    const da = quellen.filter(([art, feld]) => b.has(art) && leseZahl(leseFeld(b.get(art)!, feld)) !== null)
    if (da.length < 3 || new Set(da.map(([a, f]) => leseZahl(leseFeld(b.get(a)!, f)))).size !== 1) return []
    return da.map(([art, feld]) => {
      const text = leseFeld(b.get(art)!, feld)
      const n = leseZahl(text)!
      const andere = da.filter(([a]) => a !== art)
      return {
        art,
        feld,
        falsch: ersetzeZahl(text, verschoben(n, z, schritte(n))),
        regel,
        beweis: andere.map(([a, f]) => ort(a, f)),
        begruendung: `${was} muss in allen Belegen gleich sein. ${andere.map(([a]) => belegName(a)).join(' und ')} nennen ${formatZahl(n)}.`,
      }
    })
  }
}

const REGELN: Record<string, Regel> = {
  gewicht: abweichung(GEWICHT_QUELLEN, 'Das Bruttogewicht', 'gewicht', (n) => {
    const s = Math.max(10, Math.round((n * 0.03) / 10) * 10)
    return [s, -s, 2 * s, -2 * s]
  }),
  packstuecke: abweichung(PACKSTUECK_QUELLEN, 'Die Anzahl der Packstücke', 'packstuecke', () => [1, -1, 2, -2]),
  rechenfehler: (b, z) => {
    const re = b.get('rechnung')
    const zeilen = (re?.positionen ?? [])
      .map((zeile, i) => ({ i, menge: leseZahl(zeile.menge), preis: leseZahl(zeile.einzelpreis), betrag: zeile.betrag }))
      .filter((x) => x.menge !== null && x.preis !== null && leseZahl(x.betrag) !== null && x.menge * x.preis > 0)
    const x = waehle(zeilen, z)
    if (!re || !x) return []
    const richtig = x.menge! * x.preis!
    const falscherWert = verschoben(richtig, z, [100, -100, 10, 90].map((s) => (richtig >= 1000 ? s : s / 10)))
    return [
      {
        art: 'rechnung',
        feld: `positionen.${x.i}.betrag`,
        falsch: ersetzeZahl(x.betrag, falscherWert),
        regel: 'rechenfehler',
        beweis: [ort('rechnung', `positionen.${x.i}.menge`), ort('rechnung', `positionen.${x.i}.einzelpreis`), ort('rechnung', 'netto')],
        begruendung: `Menge × Einzelpreis ergibt ${EURO(richtig)}. Die Summe netto ist richtig gerechnet.`,
      },
    ]
  },
  umsatzsteuer: (b, z) => {
    const re = b.get('rechnung')
    const netto = re ? leseZahl(re.felder.netto) : null
    const satz = re ? leseZahl(re.felder.ust_satz) : null
    const ust = re ? re.felder.ust_betrag : ''
    if (!re || netto === null || !satz || leseZahl(ust) === null) return []
    const falscherSatz = waehle([16, 7, 17].filter((s) => s !== satz), z)!
    return [
      {
        art: 'rechnung',
        feld: 'ust_betrag',
        falsch: ersetzeZahl(ust, Math.round(netto * falscherSatz) / 100),
        regel: 'umsatzsteuer',
        beweis: [ort('rechnung', 'netto'), ort('rechnung', 'ust_satz'), ort('rechnung', 'brutto')],
        begruendung: `${formatZahl(satz)} % von ${EURO(netto)} sind ${EURO(Math.round(netto * satz) / 100)}. Der Rechnungsbetrag ist richtig.`,
      },
    ]
  },
  datum: (b) => {
    const aus: Vorschlag[] = []
    const auftrag = b.get('speditionsauftrag')
    const auftragTag = auftrag ? leseDatum(auftrag.felder.auftragsdatum) : null
    const laden = auftrag ? leseDatum(auftrag.felder.ladedatum) : null
    const cmr = b.get('cmr')
    if (cmr && auftragTag !== null && leseDatum(cmr.felder.f4) !== null) {
      aus.push({
        art: 'cmr',
        feld: 'f4',
        falsch: ersetzeDatum(cmr.felder.f4, auftragTag - 2),
        regel: 'datum',
        beweis: [ort('speditionsauftrag', 'auftragsdatum'), ort('speditionsauftrag', 'ladedatum')],
        begruendung: 'Das Gut kann nicht vor der Erteilung des Speditionsauftrags übernommen worden sein. Es gilt das Ladedatum aus dem Speditionsauftrag.',
      })
    }
    const re = b.get('rechnung')
    if (re && laden !== null && leseDatum(re.felder.rechnungsdatum) !== null) {
      aus.push({
        art: 'rechnung',
        feld: 'rechnungsdatum',
        falsch: ersetzeDatum(re.felder.rechnungsdatum, laden - 3),
        regel: 'datum',
        beweis: [ort('speditionsauftrag', 'ladedatum')],
        begruendung: 'Eine Rechnung über eine Beförderung kann erst nach der Leistung (Ladedatum) ausgestellt werden.',
      })
    }
    return aus
  },
  pflichtfeld: (b) => {
    const aus: Vorschlag[] = []
    if (b.get('rechnung')?.felder.steuernummer?.trim()) {
      aus.push({
        art: 'rechnung',
        feld: 'steuernummer',
        falsch: '',
        regel: 'pflichtfeld',
        beweis: [],
        begruendung: 'Eine Rechnung muss die Steuernummer oder USt-IdNr. des leistenden Unternehmers enthalten (§ 14 Abs. 4 Nr. 2 UStG).',
      })
    }
    if (b.get('cmr')?.felder.f22?.trim()) {
      aus.push({
        art: 'cmr',
        feld: 'f22',
        falsch: '',
        regel: 'pflichtfeld',
        beweis: [],
        begruendung: 'Der Frachtbrief wird vom Absender unterzeichnet (Feld 22, Art. 5 CMR).',
      })
    }
    return aus
  },
  // Diese beiden Regeln gehen auch mit wenigen Belegen (nationaler Fall ohne CMR und Packliste)
  lieferdatum: (b) => {
    const auftrag = b.get('speditionsauftrag')
    const ls = b.get('lieferschein')
    const auftragTag = auftrag ? leseDatum(auftrag.felder.auftragsdatum) : null
    const laden = auftrag ? leseDatum(auftrag.felder.ladedatum) : null
    if (!ls || auftragTag === null || laden === null || leseDatum(ls.felder.lieferdatum) !== laden) return []
    return [
      {
        art: 'lieferschein',
        feld: 'lieferdatum',
        falsch: ersetzeDatum(ls.felder.lieferdatum, auftragTag - 2),
        regel: 'lieferdatum',
        beweis: [ort('speditionsauftrag', 'auftragsdatum'), ort('speditionsauftrag', 'ladedatum')],
        begruendung: 'Die Ware wird am Ladetag übergeben (Ladedatum im Speditionsauftrag). Vor der Erteilung des Auftrags kann sie nicht geliefert worden sein.',
      },
    ]
  },
  ladedatum: (b) => {
    const auftrag = b.get('speditionsauftrag')
    const auftragTag = auftrag ? leseDatum(auftrag.felder.auftragsdatum) : null
    const laden = auftrag ? leseDatum(auftrag.felder.ladedatum) : null
    if (!auftrag || auftragTag === null || laden === null) return []
    const zeugen: [BelegArt, string][] = (
      [
        ['lieferschein', 'lieferdatum'],
        ['cmr', 'f4'],
      ] as [BelegArt, string][]
    ).filter(([art, feld]) => b.has(art) && leseDatum(b.get(art)!.felder[feld]) === laden)
    if (zeugen.length === 0) return []
    return [
      {
        art: 'speditionsauftrag',
        feld: 'ladedatum',
        falsch: ersetzeDatum(auftrag.felder.ladedatum, auftragTag - 1),
        regel: 'ladedatum',
        beweis: [ort('speditionsauftrag', 'auftragsdatum'), ...zeugen.map(([a, f]) => ort(a, f))],
        begruendung: `Geladen werden kann erst nach der Erteilung des Auftrags. ${zeugen.map(([a]) => belegName(a)).join(' und ')} nennen den richtigen Ladetag.`,
      },
    ]
  },
  empfaenger_fehlt: (b) => {
    // Der Empfänger fehlt in einem Beleg; ein anderer Beleg nennt ihn (Name in der ersten Zeile gleich)
    const da = EMPFAENGER_QUELLEN.filter(([art, feld]) => b.has(art) && leseFeld(b.get(art)!, feld).trim())
    return da
      .filter(([art]) => art === 'lieferschein' || art === 'speditionsauftrag')
      .flatMap(([art, feld]) => {
        const text = leseFeld(b.get(art)!, feld)
        const zeugen = da.filter(([a, f]) => a !== art && gleicheNamen(text, leseFeld(b.get(a)!, f)))
        if (zeugen.length === 0) return []
        return [
          {
            art,
            feld,
            falsch: '',
            regel: 'empfaenger_fehlt',
            beweis: zeugen.map(([a, f]) => ort(a, f)),
            begruendung: `Ohne Empfänger kann die Sendung nicht zugestellt werden. ${zeugen.map(([a]) => belegName(a)).join(' und ')} nennen ihn.`,
          },
        ]
      })
  },
  postleitzahl: (b, z) => {
    const quellen = EMPFAENGER_QUELLEN.filter(([art]) => b.has(art))
      .map(([art, feld]) => ({ art, feld, text: leseFeld(b.get(art)!, feld) }))
      .map((q) => ({ ...q, plz: /\b\d{5}\b/.exec(q.text)?.[0] }))
      .filter((q) => q.plz)
    if (quellen.length < 3 || new Set(quellen.map((q) => q.plz)).size !== 1) return []
    const plz = quellen[0].plz!
    const getauscht = plz.slice(0, 3) + plz[4] + plz[3]
    const neu = getauscht !== plz ? getauscht : plz.slice(0, 4) + String((Number(plz[4]) + 1 + Math.floor(z() * 8)) % 10)
    return quellen.map((q) => ({
      art: q.art,
      feld: q.feld,
      falsch: q.text.replace(plz, neu),
      regel: 'postleitzahl',
      beweis: quellen.filter((x) => x.art !== q.art).map((x) => ort(x.art, x.feld)),
      begruendung: `Die Postleitzahl des Empfängers lautet in den anderen Belegen ${plz}.`,
    }))
  },
}

export const FEHLER_REGELN = Object.keys(REGELN)

export interface Einbau {
  struktur: Struktur
  eingebaut: number
  /** so viele ließen sich mit diesen Belegen nicht einbauen */
  fehlend: number
}

export const FEHLER_AUFTRAG_MARKE = 'belege_fehlerauftrag'
/** Fingerabdruck der Fehler, aus denen Zahl und Lösung des Auftrags zuletzt geschrieben wurden */
export const FEHLER_STAND = 'belege_fehlerstand'

/** Nur eine Prüfsumme, damit keine Lösung im Klartext an einem weiteren Ort steht */
function fehlerStand(struktur: Struktur): string {
  const roh = JSON.stringify(fehlerNummern(struktur).map(({ stelle, fehler, nr }) => [nr, stelle.block.art, fehler.feld, fehler.falsch, fehler.richtig, fehler.begruendung]))
  let h = 2166136261
  for (let i = 0; i < roh.length; i++) h = Math.imul(h ^ roh.charCodeAt(i), 16777619)
  return `${roh.length}-${(h >>> 0).toString(36)}`
}

/**
 * Baut `anzahl` Fehler zum Finden in die Belege ein. Jede Regel höchstens einmal, möglichst
 * auf verschiedene Belege verteilt, jeder Fehler in genau einem Feld. Fester Startwert →
 * dieselben Fehler. Ergänzt den Arbeitsauftrag „Fehler finden“ mit der Lösung.
 */
export function fehlerEinbauen(struktur: Struktur, anzahl: number, startwert: string): Einbau {
  const s = klon(struktur)
  const soll = Math.max(0, Math.min(FEHLER_MAX, Math.floor(anzahl)))
  const stellen = belegeDer(s).filter((x) => !x.block.nicht_geliefert)
  const sicht: Belegsicht = new Map()
  for (const x of stellen) if (!sicht.has(x.block.art)) sicht.set(x.block.art, x.block)
  const z = zufall(startwert)
  // Ein Fehler darf weder auf einem Feld liegen, das einen anderen Fehler beweist, noch seinen eigenen Beweis verfälschen
  const vertraeglich = (v: Vorschlag, gewaehlt: Vorschlag[]) =>
    !gewaehlt.some((g) => (g.art === v.art && g.feld === v.feld) || g.beweis.includes(ort(v.art, v.feld)) || v.beweis.includes(ort(g.art, g.feld)))
  // Vorschläge einmal berechnen (auf den unveränderten Belegen); die Reihenfolge mischt jeder Versuch neu
  const alleRegeln = FEHLER_REGELN.map((name) => REGELN[name](sicht, z))
  /** Ein Versuch: jede Regel höchstens einmal; erst Belege, die noch keinen Fehler haben, dann der Rest */
  const versuch = (): Vorschlag[] => {
    const kandidaten = gemischt(alleRegeln.map((liste, i) => ({ i, liste: gemischt(liste, z) })), z)
    const gewaehlt: Vorschlag[] = []
    const benutzt = new Set<number>()
    for (const nurNeueBelege of [true, false]) {
      for (const { i, liste } of kandidaten) {
        if (gewaehlt.length >= soll || benutzt.has(i)) continue
        const v = liste.find((x) => vertraeglich(x, gewaehlt) && (!nurNeueBelege || !gewaehlt.some((g) => g.art === x.art)))
        if (!v) continue
        gewaehlt.push(v)
        benutzt.add(i)
      }
    }
    return gewaehlt
  }
  // Mehrere feste Versuche, der beste gewinnt: erst die bestellte Zahl, dann möglichst viele verschiedene Belege
  const guete = (g: Vorschlag[]) => g.length * 10 + new Set(g.map((v) => v.art)).size
  let gewaehlt: Vorschlag[] = []
  for (let n = 0; n < 24 && (gewaehlt.length < soll || new Set(gewaehlt.map((v) => v.art)).size < Math.min(soll, sicht.size)); n++) {
    const g = versuch()
    if (guete(g) > guete(gewaehlt)) gewaehlt = g
  }

  for (const v of gewaehlt) {
    const block = sicht.get(v.art)!
    const richtig = leseFeld(block, v.feld)
    setzeFeld(block, v.feld, v.falsch)
    block.fehler = [...(block.fehler ?? []), { feld: v.feld, falsch: v.falsch, richtig, begruendung: v.begruendung, regel: v.regel }]
  }
  fehlerAuftragAktualisieren(s)
  return { struktur: s, eingebaut: gewaehlt.length, fehlend: soll - gewaehlt.length }
}

/** Entfernt einen absichtlichen Fehler: der richtige Wert kommt zurück, die Zahl und die Lösung passen sich an */
export function fehlerEntfernen(struktur: Struktur, kapitel: number, element: number, index: number): Struktur {
  const s = klon(struktur)
  const block = s.chapters[kapitel]?.elements?.[element]
  if (!istBeleg(block) || !block.fehler?.[index]) return s
  const f = block.fehler[index]
  if (leseFeld(block, f.feld) === f.falsch) setzeFeld(block, f.feld, f.richtig)
  block.fehler = block.fehler.filter((_, i) => i !== index)
  if (block.fehler.length === 0) delete block.fehler
  fehlerAuftragAktualisieren(s)
  return s
}

function fehlerLoesung(struktur: Struktur): string {
  const zeilen = fehlerNummern(struktur).map(({ stelle, fehler, nr }) => {
    const ort = `${belegName(stelle.block.art)}, ${feldName(stelle.block.art, fehler.feld)}`
    const falsch = fehler.falsch.trim() ? `„${fehler.falsch}“` : 'leer'
    return `<li value="${nr}"><b>${esc(ort)}:</b> steht ${esc(falsch)}, richtig ist „${esc(fehler.richtig)}“. ${esc(fehler.begruendung)}</li>`
  })
  return `<ol>${zeilen.join('')}</ol>`
}

function esc(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function fehlerFrage(n: number): string {
  return `<p>Prüfen Sie die Belege sorgfältig. In den Belegen ${n === 1 ? 'ist ein Fehler' : `sind ${n} Fehler`} versteckt. Nennen Sie jeweils den Beleg, das Feld und den richtigen Wert, und begründen Sie kurz.</p>`
}

function findeFehlerAuftrag(struktur: Struktur): { k: number; e: number } | null {
  let ort: { k: number; e: number } | null = null
  for (let ki = 0; ki < struktur.chapters.length; ki++) {
    const ei = (struktur.chapters[ki].elements ?? []).findIndex((b) => b[FEHLER_AUFTRAG_MARKE] === true)
    if (ei >= 0) ort = { k: ki, e: ei }
  }
  return ort
}

/**
 * Hält den Arbeitsauftrag „Fehler finden“ passend zur Zahl der Fehler: legt ihn an (erster Auftrag
 * im Kapitel „Arbeitsaufträge“, sonst im letzten Kapitel), schreibt Zahl und Lösung neu, entfernt ihn bei 0.
 */
export function fehlerAuftragAktualisieren(struktur: Struktur): void {
  const n = fehlerNummern(struktur).length
  const ort = findeFehlerAuftrag(struktur)
  if (n === 0) {
    if (ort) struktur.chapters[ort.k].elements.splice(ort.e, 1)
    return
  }
  if (ort) {
    const alt = struktur.chapters[ort.k].elements[ort.e]
    struktur.chapters[ort.k].elements[ort.e] = { ...alt, question: fehlerFrage(n), solution: fehlerLoesung(struktur), nur_lehrkraft: true, [FEHLER_STAND]: fehlerStand(struktur) }
    return
  }
  const auftrag: Block = {
    type: 'freitext',
    question: fehlerFrage(n),
    solution: fehlerLoesung(struktur),
    rows: 6,
    nur_lehrkraft: true,
    [FEHLER_AUFTRAG_MARKE]: true,
    [FEHLER_STAND]: fehlerStand(struktur),
  }
  let ki = struktur.chapters.findIndex((k) => k.title === 'Arbeitsaufträge')
  if (ki < 0) {
    struktur.chapters.push({ title: 'Arbeitsaufträge', elements: [] })
    ki = struktur.chapters.length - 1
  }
  struktur.chapters[ki].elements = [auftrag, ...(struktur.chapters[ki].elements ?? [])]
}

/**
 * Nach jeder Änderung im Baukasten (Beleg gelöscht, dupliziert, verschoben, Fehler geändert): Zahl und
 * Lösung im Auftrag „Fehler finden“ nachziehen. Gibt es keinen solchen Auftrag (nie angelegt oder von der
 * Lehrkraft gelöscht), bleibt alles, wie es ist. Ohne Änderung kommt dieselbe Struktur zurück.
 */
export function fehlerAuftragAbgleichen(struktur: Struktur): Struktur {
  const ort = findeFehlerAuftrag(struktur)
  if (!ort) return struktur
  // Eigene Änderungen der Lehrkraft am Text bleiben, solange sich die Fehler nicht ändern
  if (fehlerNummern(struktur).length > 0 && struktur.chapters[ort.k].elements[ort.e][FEHLER_STAND] === fehlerStand(struktur)) return struktur
  const s = klon(struktur)
  fehlerAuftragAktualisieren(s)
  return s
}
