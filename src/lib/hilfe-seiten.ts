/**
 * PROJ-140: Welche Seite hat welchen Hilfetext? Diese kleine Zuordnung ist immer
 * geladen (der Seitenkopf braucht sie für den Knopf). Die Texte selbst stehen in
 * `hilfe-texte.ts` und werden erst beim ersten Öffnen geladen.
 *
 * Seiten ohne Eintrag zeigen keinen Hilfe-Knopf (nie ein leeres Feld): Seiten nur
 * für den Super-Admin und Druckansichten.
 */
export const HILFE_IDS = [
  'start',
  'nachweise',
  'nachweis-anlegen',
  'nachweis-detail',
  'notenschluessel',
  'uebungspruefungen',
  'lerninhalte',
  'werkzeuge',
  'materialien',
  'regal',
  'abwesenheiten',
  'nachschlagen',
  'schulrecht',
  'leitlinien',
  'lehrerzimmer',
  'nutzer',
  'bereich',
  'shop',
  'protokoll',
  'konto',
  'faecher',
] as const

export type HilfeId = (typeof HILFE_IDS)[number]

const NACHWEISE = '/admin/leistungsnachweise'

/** Genau diese Adresse */
const SEITEN: Record<string, HilfeId> = {
  '/admin': 'start',
  [NACHWEISE]: 'nachweise',
  [`${NACHWEISE}/neu`]: 'nachweis-anlegen',
  [`${NACHWEISE}/schluessel`]: 'notenschluessel',
  '/admin/exam-sets': 'uebungspruefungen',
  '/admin/inhalte': 'lerninhalte',
  // Die drei Reiter teilen sich eine Adresse: Die Seite nennt ihren Reiter selbst (AdminPageHeader `hilfe`)
  '/admin/werkzeugkiste': 'werkzeuge',
  '/admin/kalender': 'abwesenheiten',
  '/admin/nachschlagen': 'nachschlagen',
  '/admin/schulrecht': 'schulrecht',
  '/admin/leitlinien': 'leitlinien',
  '/admin/lehrerzimmer': 'lehrerzimmer',
  '/admin/users': 'nutzer',
  '/admin/department-settings': 'bereich',
  '/admin/shop-items': 'shop',
  '/admin/audit-log': 'protokoll',
  '/admin/konto': 'konto',
  '/admin/my-subjects': 'faecher',
}

/** Unterseiten, die die Hilfe ihrer Seite erben (einzelne Leitlinie und Checkliste, Beitrag im Lehrerzimmer) */
const ERBEN: readonly [string, HilfeId][] = [
  ['/admin/leitlinien/', 'leitlinien'],
  ['/admin/lehrerzimmer/', 'lehrerzimmer'],
]

export function hilfeIdFuer(pathname: string): HilfeId | null {
  if (Object.hasOwn(SEITEN, pathname)) return SEITEN[pathname]
  // Ein einzelner Nachweis und seine Fragen, nicht die Druckansichten
  if (/^\/admin\/leistungsnachweise\/[^/]+(\/fragen)?$/.test(pathname)) return 'nachweis-detail'
  return ERBEN.find(([anfang]) => pathname.startsWith(anfang))?.[1] ?? null
}
