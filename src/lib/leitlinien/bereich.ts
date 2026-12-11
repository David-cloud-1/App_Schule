/**
 * Bereich einer Leitlinie für die Anzeige (PROJ-151): die Gliederungsnummer aus dem
 * Qualitätshandbuch fällt weg, zu lange Namen sind gekürzt.
 */
const KURZ: Record<string, string> = {
  '2.1 HLL - Voraussetzungen Klassenfahrt': 'Klassenfahrten',
  '3.2 Kommunikation und Kooperation mit den (Ausbildungs-/ Praktikums-) Betrieben, Kammern und Innungen':
    'Zusammenarbeit mit Betrieben und Kammern',
}

export function bereichName(roh: string): string {
  if (KURZ[roh]) return KURZ[roh]
  return roh.replace(/^\d+(\.\d+)*\s+/, '').trim() || roh
}
