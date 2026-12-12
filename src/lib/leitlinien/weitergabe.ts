/**
 * Entscheidungshilfe „Darf ich weitergeben?“ (PROJ-124) zur Leitlinie „Weitergabe von Informationen
 * an Ausbildungsbetriebe“. Die Antworten sind von Hand aus dem Wortlaut hergeleitet, jede mit
 * Fundstelle und einem wörtlichen Zitat (ein Test prüft, dass das Zitat im Original steht).
 * Was hier nicht steht, ist „nicht geregelt“. Hier wird nichts hinzugedacht und nichts abgeschwächt.
 */
export type Empfaenger = 'betrieb' | 'eltern' | 'andere'
export type AntwortArt = 'pflicht' | 'nicht-vorgesehen' | 'mit-einwilligung' | 'auf-verlangen' | 'nicht-geregelt'

export interface Antwort {
  art: AntwortArt
  /** Ein Satz, was gilt */
  text: string
  /** Wo im Original, z. B. „BSO § 25“ */
  fundstelle: string
  /** Wörtlich aus der Leitlinie, steht in einem Absatz; die Seite springt dorthin */
  zitat: string
}

export interface Weg {
  id: string
  label: string
  antwort: Antwort
}

export interface Angelegenheit {
  id: string
  label: string
  empfaenger: Empfaenger
  /** Entweder gilt die Antwort für jeden Weg … */
  antwort?: Antwort
  /** … oder es kommt auf den Weg an (dritter Schritt „Wie?“) */
  wege?: Weg[]
}

export const EMPFAENGER: { id: Empfaenger; label: string }[] = [
  { id: 'betrieb', label: 'Ausbildungsbetrieb' },
  { id: 'eltern', label: 'Erziehungsberechtigte' },
  { id: 'andere', label: 'Jemand anderes' },
]

export const ANTWORT_TITEL: Record<AntwortArt, string> = {
  pflicht: 'Pflicht: baldmöglichst informieren',
  'nicht-vorgesehen': 'Nicht vorgesehen',
  'mit-einwilligung': 'Nur mit vorheriger schriftlicher Einwilligung',
  'auf-verlangen': 'Auf Verlangen des Betriebs möglich',
  'nicht-geregelt': 'In der Leitlinie nicht geregelt, bitte Schulleitung fragen',
}

const BSO25 = 'BSO § 25 (Leitlinie „Weitergabe von Informationen“)'
const RECHT = 'Stellungnahme der Rechtsabteilung (Sch-RA 812/09)'

function pflicht(zitat: string): Antwort {
  return {
    art: 'pflicht',
    text: 'Die Schule muss den Ausbildungsbetrieb baldmöglichst informieren. Zum Weg (telefonisch oder schriftlich) sagt die Leitlinie hier nichts.',
    fundstelle: BSO25,
    zitat,
  }
}

const NICHT_GEREGELT: Antwort = {
  art: 'nicht-geregelt',
  text: 'Dazu sagt die Leitlinie nichts. Bitte die Schulleitung fragen; für Einzelfälle die Rechtsabteilung.',
  fundstelle: 'Leitlinie „Weitergabe von Informationen“',
  zitat: 'BSO § 25 regelt die Weitergabe von Informationen an Dritte.',
}

export const ANGELEGENHEITEN: Angelegenheit[] = [
  {
    id: 'b-ausbildung',
    label: 'Ausbildungsbedeutsame Angelegenheiten',
    empfaenger: 'betrieb',
    antwort: pflicht('Alle ausbildungsbedeutsamen Angelegenheiten'),
  },
  { id: 'b-fehltage', label: 'Fehltage', empfaenger: 'betrieb', antwort: pflicht('Fehltage') },
  {
    id: 'b-massnahmen',
    label: 'Erziehungs- und Ordnungsmaßnahmen',
    empfaenger: 'betrieb',
    antwort: pflicht('Erziehungs- und Ordnungsmaßnahmen'),
  },
  {
    id: 'b-leistung',
    label: 'Deutlicher Abfall der schulischen Leistungen',
    empfaenger: 'betrieb',
    antwort: pflicht('Ein deutlicher Abfall der schulischen Leistungen'),
  },
  {
    id: 'b-noten',
    label: 'Noten',
    empfaenger: 'betrieb',
    wege: [
      {
        id: 'telefon',
        label: 'Telefonisch',
        antwort: {
          art: 'mit-einwilligung',
          text: 'Nur, wenn die Auszubildende oder der Auszubildende (bei Minderjährigen auch die Erziehungsberechtigten) vorher schriftlich zugestimmt hat. Ohne Zustimmung ist eine Auskunft am Telefon nicht möglich, auch nicht bei persönlich bekanntem Betrieb.',
          fundstelle: `${RECHT}, Frage 1`,
          zitat:
            'nur dann möglich, wenn der Auszubildende und dessen Erziehungsberechtigte (bei Minderjährigkeit) dieser beabsichtigten Auskunft vorher(!) schriftlich(!) zugestimmt haben',
        },
      },
      {
        id: 'schriftlich',
        label: 'Schriftlich (Brief, E-Mail)',
        antwort: {
          art: 'nicht-vorgesehen',
          text: 'Eine Weitergabe von Noten an die Betriebe, besonders in schriftlicher Form, ist nicht vorgesehen. Die Ausnahme ist das Notenblatt mit vorheriger schriftlicher Einwilligung (siehe „Notenblatt“).',
          fundstelle: `${BSO25}, Absatz zu Noten`,
          zitat: 'insbesondere in schriftlicher Form ist nicht vorgesehen',
        },
      },
      {
        id: 'notenblatt',
        label: 'Notenblatt',
        antwort: {
          art: 'mit-einwilligung',
          text: 'Nur, wenn die Auszubildende oder der Auszubildende (gegebenenfalls auch die Eltern) der Übermittlung des Notenblattes vorher schriftlich eingewilligt hat.',
          fundstelle: `${BSO25}, Absatz zu Noten; ${RECHT}, Frage 2`,
          zitat:
            'es sei denn, der/die Auszubildende (ggf. auch dessen/deren Eltern) haben einer Übermittlung des Notenblattes vorher schriftlich eingewilligt',
        },
      },
    ],
  },
  {
    id: 'b-abschluss',
    label: 'Ergebnisse der Abschlussprüfung',
    empfaenger: 'betrieb',
    antwort: {
      art: 'auf-verlangen',
      text: 'Wenn der Ausbildungsbetrieb die Ergebnisse der Abschlussprüfung verlangt, können sie übermittelt werden. Empfohlen wird die schriftliche Übermittlung unter Umschlag.',
      fundstelle: `${RECHT}, Frage 1`,
      zitat: 'Sofern die Ausbildungsbetriebe jedoch die Ergebnisse der Abschlussprüfung „verlangen“, können diese „übermittelt“ werden.',
    },
  },
  {
    id: 'e-fehltage',
    label: 'Fehltage',
    empfaenger: 'eltern',
    antwort: {
      art: 'pflicht',
      text: 'Die Schule muss die Erziehungsberechtigten baldmöglichst informieren. Zum Weg sagt die Leitlinie hier nichts.',
      fundstelle: BSO25,
      zitat: 'Die Erziehungsberechtigten über:',
    },
  },
  {
    id: 'e-beurlaubungen',
    label: 'Beurlaubungen',
    empfaenger: 'eltern',
    antwort: {
      art: 'pflicht',
      text: 'Die Schule muss die Erziehungsberechtigten baldmöglichst informieren. Zum Weg sagt die Leitlinie hier nichts.',
      fundstelle: BSO25,
      zitat: 'Die Erziehungsberechtigten über:',
    },
  },
  { id: 'e-sonst', label: 'Etwas anderes (z. B. Noten)', empfaenger: 'eltern', antwort: NICHT_GEREGELT },
  { id: 'a-sonst', label: 'Etwas, das ich weitergeben möchte', empfaenger: 'andere', antwort: NICHT_GEREGELT },
  { id: 'b-sonst', label: 'Etwas anderes', empfaenger: 'betrieb', antwort: NICHT_GEREGELT },
]

export function angelegenheitenFuer(empfaenger: Empfaenger): Angelegenheit[] {
  return ANGELEGENHEITEN.filter((a) => a.empfaenger === empfaenger)
}

/** Alle Zitate (für den Test gegen den Originaltext) */
export function alleZitate(): string[] {
  const z: string[] = []
  for (const a of ANGELEGENHEITEN) {
    if (a.antwort) z.push(a.antwort.zitat)
    for (const w of a.wege ?? []) z.push(w.antwort.zitat)
  }
  return z
}
