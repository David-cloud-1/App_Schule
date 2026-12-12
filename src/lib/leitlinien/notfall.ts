/**
 * Notfall-Ansicht „Erste Hilfe im Unterricht“ (PROJ-124). Die Schritte kommen **nicht** aus einem
 * zweiten, neu geschriebenen Text, sondern werden aus dem Wortlaut der Leitlinie gelesen (E3: wortgleich).
 * Nur die Nummern stehen als feste Angaben hier: 112, Sekretariat und die Handynummer der THV
 * (Stand der Leitlinie 07.10.2025; die THV-Nummer darf laut Nutzer in die App, E5).
 */
export const NOTRUF_NUMMER = '112'
export const SEKRETARIAT_NUMMER = '089 233 32601'
export const THV_NUMMER = '0152 5794 6576'
/** So steht die THV-Nummer in der Momentaufnahme (dort ohne Nummer) */
export const THV_PLATZHALTER = '[Handynummer: siehe Original-PDF]'

export interface NotfallInhalt {
  einleitung: string
  schritte: string[]
  chronisch: string[]
  medikamente: string[]
  epilepsie: string[]
}

const UEBERSCHRIFTEN = {
  akut: 'Akute Notfälle',
  chronisch: 'Schwere chronische Erkrankungen',
  medikamente: 'Abgabe Medikamente',
  epilepsie: 'Erste Hilfe bei epileptischem Anfall',
} as const

function punkte(abschnitt: string): string[] {
  return abschnitt
    .split('•')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/** `tel:`-Adresse ohne Leerzeichen */
export function telHref(nummer: string): string {
  return `tel:${nummer.replace(/[^\d+]/g, '')}`
}

/** Liest die vier Abschnitte aus dem Text; fehlt einer (Leitlinie umgebaut), gibt es keine Notfall-Ansicht (nur den Originaltext). */
export function leseNotfall(text: string): NotfallInhalt | null {
  const flach = text.replace(/\s+/g, ' ')
  const pos = {
    akut: flach.indexOf(UEBERSCHRIFTEN.akut),
    chronisch: flach.indexOf(UEBERSCHRIFTEN.chronisch),
    medikamente: flach.indexOf(UEBERSCHRIFTEN.medikamente),
    epilepsie: flach.indexOf(UEBERSCHRIFTEN.epilepsie),
  }
  if (Object.values(pos).some((p) => p < 0)) return null
  if (!(pos.akut < pos.chronisch && pos.chronisch < pos.medikamente && pos.medikamente < pos.epilepsie)) return null
  const teil = (von: number, ueberschrift: string, bis: number) => flach.slice(von + ueberschrift.length, bis)
  const schritte = punkte(teil(pos.akut, UEBERSCHRIFTEN.akut, pos.chronisch)).flatMap((s) => {
    // „… Zielkrankenhaus fragen. Bei Minderjährigen …“: zwei Schritte, Wortlaut unverändert
    const m = /^(.*? fragen\.) (Bei Minderjährigen .*)$/.exec(s)
    return m ? [m[1], m[2]] : [s]
  })
  // Diese Schritte stehen im Wortlaut der Leitlinie; die THV-Nummer fehlt dort, sie wird eingesetzt
  const mitNummer = schritte.map((s) => s.replace(THV_PLATZHALTER, THV_NUMMER))
  return {
    einleitung: flach.slice(0, pos.akut).trim(),
    schritte: mitNummer,
    chronisch: punkte(teil(pos.chronisch, UEBERSCHRIFTEN.chronisch, pos.medikamente)),
    medikamente: punkte(teil(pos.medikamente, UEBERSCHRIFTEN.medikamente, pos.epilepsie)),
    epilepsie: punkte(flach.slice(pos.epilepsie + UEBERSCHRIFTEN.epilepsie.length)),
  }
}
