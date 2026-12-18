import type { AblaufEinstellungen, PruefBefund } from '@/lib/werkzeugkiste'
import type { Struktur } from '@/lib/werkzeugkiste-editor'
import { FEHLER_MAX, FEHLER_MIN, FEHLER_STANDARD, fehlerEinbauen, pruefeBelege, type BelegBefund } from '@/lib/werkzeugkiste-belege'
import { kern } from '@/lib/werkzeugkiste-server'

/** Werkzeug-Schlüssel der Belege-Werkstatt (PROJ-164) */
export const BELEGE_WERKZEUG = 'belege'

interface KernUmwandlung {
  lesbar: boolean
  fehler: string | null
  struktur: Struktur | null
  umgewandelt: boolean
  nicht_geliefert: string[]
  ueberzaehlig: string[]
}

export type BelegeVorbereitung =
  | { lesbar: false; fehler: string }
  | { lesbar: true; antwort: string; struktur: Struktur; befunde: BelegBefund[]; eingebaut: number }

/** Bestellte Zahl der Fehler zum Finden aus den Einstellungen; 0 = Schalter aus */
export function fehlerSoll(e: Partial<AblaufEinstellungen> | null | undefined): number {
  if (e?.fehler !== 'an') return 0
  const n = Math.round(Number(e.fehlerzahl))
  return Number.isFinite(n) ? Math.min(FEHLER_MAX, Math.max(FEHLER_MIN, n)) : FEHLER_STANDARD
}

/**
 * Antwort der KI für die Belege-Werkstatt vorbereiten: Der Kern macht daraus eine Interaktive Seite
 * (Kapitel Ausgangssituation, Belege, Arbeitsaufträge), die App baut die Fehler zum Finden ein und prüft
 * die Belege. Zurück kommt die Antwort in Kapitel-Form (so wird sie gespeichert, gebaut und im Baukasten
 * geöffnet). Ist die Antwort schon in Kapitel-Form (erneut prüfen, Kopie aus dem Regal), bleibt sie
 * unverändert, und es werden keine weiteren Fehler eingebaut.
 *
 * `startwert` (die Ablauf-ID) macht den Einbau wiederholbar: Dieselbe Antwort ergibt dieselben Fehler.
 */
export async function belegeVorbereiten(antwort: string, einstellungen: Partial<AblaufEinstellungen>, startwert: string): Promise<BelegeVorbereitung> {
  const r = await kern<KernUmwandlung>('/api/belege-umwandeln', { antwort, einstellungen })
  if (!r.lesbar || !r.struktur) {
    return { lesbar: false, fehler: r.fehler || 'Die Antwort der KI ist nicht lesbar. Bitte fragen Sie die KI erneut.' }
  }
  let struktur = r.struktur
  let eingebaut = 0
  const soll = r.umgewandelt ? fehlerSoll(einstellungen) : 0
  if (soll > 0) {
    const einbau = fehlerEinbauen(struktur, soll, startwert)
    struktur = einbau.struktur
    eingebaut = einbau.eingebaut
  }
  const { antwort: yaml } = await kern<{ antwort: string }>('/api/editor/yaml', { struktur })
  const befunde = pruefeBelege(struktur, r.umgewandelt ? { fehlerSoll: soll } : {})
  return { lesbar: true, antwort: yaml, struktur, befunde, eingebaut }
}

/** Befunde der Belege für Schritt 4 (erst die wichtigen) */
export function belegBefundeFuerAblauf(befunde: BelegBefund[]): PruefBefund[] {
  return [...befunde.filter((b) => b.schwere === 'hoch'), ...befunde.filter((b) => b.schwere !== 'hoch')].map((b) => ({ text: b.text }))
}
