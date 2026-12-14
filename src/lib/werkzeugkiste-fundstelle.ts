/**
 * PROJ-156: Wo genau steckt ein Verbesserungsvorschlag, und was ist zu tun?
 *
 * Der Kern nennt meist nur das Kapitel („Kapitel 1 – Du-Form statt Sie-Form“). Die App sucht die Stelle
 * selbst, aber nur in dem Kapitel, das der Kern nennt. Sie erfindet keine neuen Prüfungen: Findet sie nichts,
 * springt der Klick zum Kapitel. Reine Funktionen, kein Browser.
 */
import { ortKlartext, uebersetzeHinweis } from '@/lib/werkzeugkiste-hinweise'
import { hinweisTitel, type Block, type EditorBefund, type Struktur } from '@/lib/werkzeugkiste-editor'

/** Ziel eines Sprungs in der Seite */
export type FundZiel = { art: 'block'; thema: number; block: number } | { art: 'thema'; thema: number } | { art: 'abschluss' } | null

export interface Fundstelle {
  ziel: FundZiel
  /** Gefundenes Wort, das die Seite hervorhebt (z. B. „Dein“) */
  wort: string | null
  /** Ein Satz, was zu tun ist */
  satz: string
}

/** Schlüssel, deren Werte kein sichtbarer Text sind */
const KEIN_TEXT = new Set(['type', 'src', 'image', 'images', 'url', 'id', 'alt_src', 'pfad', 'breite', 'width', 'align', 'ausrichtung'])

/** Sichtbare Texte eines Blocks in Lesereihenfolge (HTML ohne Tags) */
export function texteVon(wert: unknown, schluessel = ''): string[] {
  if (typeof wert === 'string') {
    if (KEIN_TEXT.has(schluessel)) return []
    return [wert.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()].filter(Boolean)
  }
  if (Array.isArray(wert)) return wert.flatMap((w) => texteVon(w, schluessel))
  if (wert && typeof wert === 'object') return Object.entries(wert as Record<string, unknown>).flatMap(([k, w]) => texteVon(w, k))
  return []
}

// ── Du-Form → Sie-Form ───────────────────────────────────────────────────

const SIE: Record<string, string> = {
  du: 'Sie',
  dir: 'Ihnen',
  dich: 'Sie',
  dein: 'Ihr',
  deine: 'Ihre',
  deinen: 'Ihren',
  deinem: 'Ihrem',
  deiner: 'Ihrer',
  deines: 'Ihres',
}

/** Typische Du-Wörter als ganzes Wort (nicht „Dubai“, „dirigieren“, „Dichte“) */
const DU_WORT = /(?<![\p{L}\p{N}])(du|dir|dich|dein|deine|deinen|deinem|deiner|deines)(?![\p{L}\p{N}])/iu

/** Erstes Du-Wort im Text mit dem folgenden Wort (für einen verständlichen Satz) */
export function findeDuWort(text: string): { wort: string; zitat: string; ersatz: string } | null {
  const m = DU_WORT.exec(text)
  if (!m) return null
  const wort = m[1]
  const rest = text.slice(m.index + wort.length)
  const naechstes = /^\s+([\p{L}\p{N}-]+)/u.exec(rest)?.[1] ?? ''
  const sie = SIE[wort.toLowerCase()] ?? 'Sie'
  const zitat = naechstes ? `${wort} ${naechstes}` : wort
  const ersatz = naechstes ? `${sie} ${naechstes}` : sie
  return { wort, zitat, ersatz }
}

// ── Platzhalter ──────────────────────────────────────────────────────────

const PLATZHALTER = /\[[^\]\n]{1,40}\]|\bTODO\b|\bXXX\b|Lorem ipsum|\.\.\.\s*$/i

// ── Regeln je Hinweis ────────────────────────────────────────────────────

interface Regel {
  /** Findet im Text eines Blocks die Stelle */
  suche: (text: string) => { wort: string; satz: string } | null
}

const REGELN: Record<string, Regel> = {
  'Du-Form statt Sie-Form': {
    suche: (text) => {
      const f = findeDuWort(text)
      return f ? { wort: f.wort, satz: `Hier steht ‚${f.zitat}‘. Schülermaterial siezt: ‚${f.ersatz}‘.` } : null
    },
  },
  'Platzhalter im Text': {
    suche: (text) => {
      const m = PLATZHALTER.exec(text)
      return m ? { wort: m[0].trim(), satz: `Hier steht noch ‚${m[0].trim()}‘. Ersetze es durch deinen Inhalt.` } : null
    },
  },
}

/** Ohne gefundene Stelle: der allgemeine Satz (bei Du/Sie mit klarer Richtung) */
const OHNE_FUND: Record<string, string> = {
  'Du-Form statt Sie-Form': 'Schülermaterial siezt. Setze die Du-Form in die Sie-Form (du → Sie, dein → Ihr).',
}

function kapitelZiel(thema: number, s: Struktur): FundZiel {
  return s.chapters[thema] ? { art: 'thema', thema } : null
}

/**
 * Stelle und Satz zu einem Vorschlag. Reihenfolge: genaues Element vom Kern → Suche im genannten Element →
 * Suche im genannten Kapitel → Kapitel. Zeigt der Kern auf eine Stelle, die es nicht mehr gibt, bleibt das Kapitel.
 */
export function findeFundstelle(b: EditorBefund, s: Struktur): Fundstelle {
  const titel = hinweisTitel(b.text)
  const regel = REGELN[titel]
  const allgemein = uebersetzeHinweis(b.text)
  const ohne = OHNE_FUND[titel]
  const ort = b.text.indexOf(' – ') >= 0 ? b.text.slice(0, b.text.indexOf(' – ')) : ''
  const mitOrt = (satz: string) => (ort ? `${ortKlartext(ort)} – ${satz}` : satz)
  const st = b.stellen[0]

  if (!st) return { ziel: null, wort: null, satz: ohne ? mitOrt(ohne) : allgemein }
  if ('abschluss' in st) return { ziel: { art: 'abschluss' }, wort: null, satz: ohne ? mitOrt(ohne) : allgemein }

  const kapitel = s.chapters[st.kapitel]
  if (!kapitel) return { ziel: null, wort: null, satz: ohne ? mitOrt(ohne) : allgemein }

  const kandidaten: { block: Block; nr: number }[] =
    st.element !== undefined
      ? kapitel.elements[st.element]
        ? [{ block: kapitel.elements[st.element], nr: st.element }]
        : []
      : kapitel.elements.map((block, nr) => ({ block, nr }))

  if (regel) {
    for (const k of kandidaten) {
      for (const text of texteVon(k.block)) {
        const f = regel.suche(text)
        if (f) return { ziel: { art: 'block', thema: st.kapitel, block: k.nr }, wort: f.wort, satz: mitOrt(f.satz) }
      }
    }
  }
  // Genaues Element vom Kern, aber kein Wort gefunden: trotzdem dorthin
  if (st.element !== undefined && kapitel.elements[st.element]) {
    return { ziel: { art: 'block', thema: st.kapitel, block: st.element }, wort: null, satz: ohne ? mitOrt(ohne) : allgemein }
  }
  return { ziel: kapitelZiel(st.kapitel, s), wort: null, satz: ohne ? mitOrt(ohne) : allgemein }
}
