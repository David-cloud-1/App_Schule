import { CONTENT_HREF, MY_SUBJECTS_HREF, MY_SUBJECTS_LABEL } from '@/lib/admin-nav'
import { WERKZEUGKISTE_HREF } from '@/lib/werkzeugkiste'

/**
 * PROJ-140: „Erste Schritte“ auf dem Start. Typen und reine Logik, die
 * Oberfläche und Schnittstelle teilen.
 *
 * `GET  /api/admin/erste-schritte` → `ErsteSchritteStand`
 * `POST /api/admin/erste-schritte` mit `{ aktion: ErsteSchritteAktion }`
 */
export const ERSTE_SCHRITTE_API = '/api/admin/erste-schritte'

export const SCHRITT_IDS = ['faecher', 'fragen', 'nachweis', 'ausprobieren', 'material'] as const
export type SchrittId = (typeof SCHRITT_IDS)[number]

export const ERSTE_SCHRITTE_AKTIONEN = ['ausblenden', 'einblenden', 'fragen-angesehen'] as const
export type ErsteSchritteAktion = (typeof ERSTE_SCHRITTE_AKTIONEN)[number]

/** Warum es eigene Nachweise gibt, aber gerade keinen Testlauf */
export const TESTLAUF_HINDERNISSE = ['geschlossen', 'ohne-fragen'] as const
export type TestlaufHindernis = (typeof TESTLAUF_HINDERNISSE)[number]

export interface ErsteSchritteStand {
  ausgeblendet: boolean
  /** In Anzeige-Reihenfolge; „Fächer“ nur für die Rolle Lehrkraft */
  schritte: { id: SchrittId; erledigt: boolean }[]
  /** Ziel von Schritt 4: neuester eigener Nachweis mit Testlauf, bei „ohne-fragen“ der neueste ohne */
  testlaufNachweisId: string | null
  /** `null` = ein Testlauf geht, oder es gibt keinen eigenen Nachweis */
  testlaufHindernis: TestlaufHindernis | null
}

/** Nur ein vollständig lesbarer Stand zählt; sonst `null` (nie ein falscher Stand) */
export function parseErsteSchritte(wert: unknown): ErsteSchritteStand | null {
  if (typeof wert !== 'object' || wert === null) return null
  const { ausgeblendet, schritte, testlaufNachweisId, testlaufHindernis } = wert as Record<string, unknown>
  if (typeof ausgeblendet !== 'boolean' || !Array.isArray(schritte) || schritte.length === 0) return null
  if (testlaufNachweisId !== null && typeof testlaufNachweisId !== 'string') return null
  if (testlaufHindernis !== null && !TESTLAUF_HINDERNISSE.includes(testlaufHindernis as TestlaufHindernis)) return null
  const gelesen: ErsteSchritteStand['schritte'] = []
  for (const s of schritte as { id?: unknown; erledigt?: unknown }[]) {
    if (!SCHRITT_IDS.includes(s?.id as SchrittId) || typeof s.erledigt !== 'boolean') return null
    gelesen.push({ id: s.id as SchrittId, erledigt: s.erledigt })
  }
  return {
    ausgeblendet,
    schritte: gelesen,
    testlaufNachweisId,
    testlaufHindernis: testlaufHindernis as TestlaufHindernis | null,
  }
}

export interface SchrittZeile {
  id: SchrittId
  titel: string
  satz: string
  /** Beschriftung des Knopfs */
  knopf: string
  /** `null` = nicht anklickbar, dann sagt `hinweis` warum */
  href: string | null
  /** Was dem Testlauf noch fehlt */
  hinweis: string | null
  erledigt: boolean
  /** Der nächste offene Schritt, den man auch machen kann */
  naechster: boolean
}

const TEXTE: Record<SchrittId, { titel: string; satz: string; knopf: string }> = {
  faecher: {
    titel: 'Deine Fächer eintragen',
    satz: 'Trag ein, was du unterrichtest. Dann stehen deine Fächer auf dem Start.',
    knopf: MY_SUBJECTS_LABEL,
  },
  fragen: {
    titel: 'Fragen ansehen',
    satz: 'Schau dir an, womit die Azubis in der App lernen.',
    knopf: 'Lerninhalte',
  },
  nachweis: {
    titel: 'Ersten Leistungsnachweis anlegen',
    satz: 'Ein Entwurf genügt. Azubis sehen ihn erst, wenn du ihn öffnest.',
    knopf: 'Nachweis anlegen',
  },
  ausprobieren: {
    titel: 'Als Azubi ausprobieren',
    satz: 'Der Testlauf zählt nirgends mit, und Azubis sehen nichts davon. Du startest ihn beim Nachweis im Menü ⋯.',
    knopf: 'Zum Nachweis',
  },
  material: {
    titel: 'Material mit der Werkzeugkiste machen',
    satz: 'Aus einem Skript wird zum Beispiel ein Arbeitsblatt.',
    knopf: 'Werkzeugkiste',
  },
}

const ZIELE: Record<Exclude<SchrittId, 'ausprobieren'>, string> = {
  faecher: MY_SUBJECTS_HREF,
  fragen: CONTENT_HREF,
  nachweis: '/admin/leistungsnachweise/neu',
  material: WERKZEUGKISTE_HREF,
}

export function schrittZeilen(stand: ErsteSchritteStand): SchrittZeile[] {
  const nachweisDa = stand.schritte.some((s) => s.id === 'nachweis' && s.erledigt)
  const zeilen = stand.schritte.map(({ id, erledigt }): SchrittZeile => {
    let href: string | null
    let hinweis: string | null = null
    if (id !== 'ausprobieren') href = ZIELE[id]
    else if (stand.testlaufNachweisId) {
      href = `/admin/leistungsnachweise/${encodeURIComponent(stand.testlaufNachweisId)}`
      if (!erledigt && stand.testlaufHindernis === 'ohne-fragen') {
        hinweis = 'Dein Nachweis braucht zuerst mindestens eine Frage.'
      }
    } else if (erledigt) href = '/admin/leistungsnachweise'
    else {
      href = null
      const nummer = stand.schritte.findIndex((s) => s.id === 'nachweis') + 1
      if (stand.testlaufHindernis === 'geschlossen') {
        hinweis = 'Bei geschlossenen Nachweisen geht kein Testlauf. Lege einen neuen an.'
      } else hinweis = nachweisDa || nummer === 0 ? 'Lege erst einen Nachweis an.' : `Erst nach Schritt ${nummer}.`
    }
    return { id, ...TEXTE[id], href, hinweis, erledigt, naechster: false }
  })
  const naechster = zeilen.find((z) => !z.erledigt && z.href)
  if (naechster) naechster.naechster = true
  return zeilen
}

export function fortschritt(stand: ErsteSchritteStand): { erledigt: number; gesamt: number; fertig: boolean } {
  const erledigt = stand.schritte.filter((s) => s.erledigt).length
  return { erledigt, gesamt: stand.schritte.length, fertig: erledigt === stand.schritte.length }
}
