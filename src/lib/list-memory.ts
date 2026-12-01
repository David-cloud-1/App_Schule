// PROJ-139 (A4): Merkt sich die Filter einer Liste, damit „Zurück“ auf der Detailseite wieder
// dort landet, wo man herkam. Nur pro Browser-Tab (sessionStorage) und nur bekannte Kürzel,
// nie der Suchtext. Ohne Speicher (privates Fenster) führt der Weg zur Liste ohne Filter.

export const LISTS = {
  nachweise: {
    path: '/admin/leistungsnachweise',
    key: 'nachweise-liste-filter',
    allowed: ['sj', 'klasse', 'fach', 'status', 'meine', 'bereich'],
  },
  nutzer: { path: '/admin/users', key: 'nutzer-liste-filter', allowed: ['rolle', 'aktiv', 'sort', 'dir'] },
  lehrerzimmer: {
    path: '/admin/lehrerzimmer',
    key: 'lehrerzimmer-liste-filter',
    allowed: ['category', 'department_id', 'subject_id', 'only_open', 'mine', 'sort'],
  },
} as const

export type ListName = keyof typeof LISTS

/** Nur bekannte Kürzel mit Wert; fremde Angaben (z. B. createFromSet) kommen nie mit */
function known(list: ListName, search: string): URLSearchParams {
  const source = new URLSearchParams(search)
  const kept = new URLSearchParams()
  for (const key of LISTS[list].allowed) {
    const value = source.get(key)
    if (value) kept.set(key, value)
  }
  return kept
}

export function saveListQuery(list: ListName, search: string): void {
  try {
    sessionStorage.setItem(LISTS[list].key, known(list, search).toString())
  } catch {
    // Speicher nicht verfügbar — kein Problem, nur ohne Merkfunktion
  }
}

/** Adresse der Liste mit den zuletzt gemerkten Filtern */
export function listHref(list: ListName): string {
  const { path, key } = LISTS[list]
  try {
    // Beim Lesen erneut prüfen
    const qs = known(list, sessionStorage.getItem(key) ?? '').toString()
    if (qs) return `${path}?${qs}`
  } catch {
    // siehe oben
  }
  return path
}

// ---------------------------------------------------------------------------
// Bereich gewechselt (A5)
// ---------------------------------------------------------------------------

/** Kürzel, deren Werte zu einem Bereich gehören. Status, Schuljahr und Rolle gelten überall. */
export const DEPARTMENT_PARAMS = ['fach', 'thema', 'klasse']

export const DEPARTMENT_HINT = 'Filter für Fach und Klasse aufgehoben'
const HINT_KEY = 'ws-bereich-hinweis'

/** Entfernt die Bereichs-Kürzel aus einer Adresse; `true`, wenn welche gesetzt waren */
export function dropDepartmentParams(params: URLSearchParams): boolean {
  let dropped = false
  for (const key of DEPARTMENT_PARAMS) {
    if (!params.has(key)) continue
    params.delete(key)
    dropped = true
  }
  return dropped
}

/** Vor dem Neuladen: auch die gemerkten Listen dürfen kein Fach des alten Bereichs mehr nennen */
export function forgetDepartmentFilters(): void {
  for (const list of Object.keys(LISTS) as ListName[]) {
    const href = listHref(list)
    const params = new URLSearchParams(href.split('?')[1] ?? '')
    if (dropDepartmentParams(params)) saveListQuery(list, params.toString())
  }
}

/** Den Hinweis für nach dem Neuladen vormerken */
export function rememberDepartmentHint(): void {
  try {
    sessionStorage.setItem(HINT_KEY, '1')
  } catch {
    // ohne Speicher entfällt nur der Hinweis
  }
}

/** Liefert den vorgemerkten Hinweis genau einmal */
export function takeDepartmentHint(): boolean {
  try {
    if (!sessionStorage.getItem(HINT_KEY)) return false
    sessionStorage.removeItem(HINT_KEY)
    return true
  } catch {
    return false
  }
}
