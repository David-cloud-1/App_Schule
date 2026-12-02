// PROJ-39: Filterlogik der Leistungsnachweis-Liste (rein, ohne React/Netz)
import { passtWoerter } from '@/lib/schnellsuche'
import { isJoinEnded } from '@/lib/graded-assessments'
import type { ListFilterDef, ListFilterValues } from '@/lib/list-filters'

export const FILTER_ALL = 'alle'
export const FILTER_NONE = 'none'

/**
 * Eine echte Klasse trägt im Filter ein Präfix, damit sie nie mit FILTER_ALL/FILTER_NONE
 * verwechselt wird, auch wenn jemand eine Klasse „alle“ oder „none“ nennt.
 */
const CLASS_PREFIX = 'k:'

export function classFilterValue(name: string): string {
  return CLASS_PREFIX + name
}

/** Klassenname hinter einem Filterwert; ältere Links ohne Präfix gelten weiter */
export function classFromFilter(value: string): string {
  return value.startsWith(CLASS_PREFIX) ? value.slice(CLASS_PREFIX.length) : value
}

export type CategorizedAssessment = {
  title: string
  accessCode: string
  status: 'draft' | 'open' | 'closed'
  /** „Beitritt bis“; ist er vorbei, gilt der Nachweis als beendet (F2) */
  closesAt?: string | null
  /** Anzahl Abgaben, falls bekannt */
  submittedCount?: number
  /** PROJ-86: Zeitpunkt der Freigabe der Ergebnisse, null = noch nicht freigegeben */
  resultsReleasedAt?: string | null
  schoolYear: string
  className: string | null
  subjectId: string | null
  subjectName: string | null
  createdAt: string
  /** PROJ-46: Zielbereich */
  departmentId?: string | null
  departmentName?: string | null
  /** PROJ-46: nur für den Super-Admin befüllt */
  createdBy?: string | null
  createdByName?: string | null
  createdByFormer?: boolean
  /** PROJ-134: vom Server berechnet, gilt für alle Rollen */
  createdByMe?: boolean
}

export type AssessmentFilters = {
  /** Schuljahr, FILTER_ALL für alle */
  schoolYear: string
  /** Klasse, FILTER_ALL für alle, FILTER_NONE für „Ohne Zuordnung“ */
  className: string
  /** Fach-ID, FILTER_ALL für alle, FILTER_NONE für „Ohne Zuordnung“ */
  subjectId: string
  /** Status, FILTER_ALL für alle; 'unreleased' = Beitritt beendet, mit Abgaben, noch nicht freigegeben (PROJ-86) */
  status: string
  /** Zielbereich-ID, FILTER_ALL für alle (PROJ-46) */
  departmentId: string
  /** Ersteller-ID, FILTER_ALL für alle, 'deleted' für gelöschte Konten; nur für den Super-Admin wirksam (PROJ-46) */
  createdBy: string
  /** PROJ-134: nur meine Nachweise (gilt für alle Rollen) */
  onlyMine: boolean
  /** Suche in Titel und Code */
  query: string
}

export function defaultFilters(currentSchoolYear: string): AssessmentFilters {
  return {
    schoolYear: currentSchoolYear,
    className: FILTER_ALL,
    subjectId: FILTER_ALL,
    status: FILTER_ALL,
    departmentId: FILTER_ALL,
    createdBy: FILTER_ALL,
    onlyMine: false,
    query: '',
  }
}

export const FILTER_UNRELEASED = 'unreleased'

const STATUS_OPTIONS = [
  { value: FILTER_ALL, label: 'Alle Status' },
  { value: 'draft', label: 'Entwurf' },
  { value: 'open', label: 'Offen' },
  { value: 'closed', label: 'Geschlossen' },
  { value: FILTER_UNRELEASED, label: 'Nicht freigegeben' },
]

export interface AssessmentFilterOptions {
  schoolYears: string[]
  classes: string[]
  subjects: { id: string; name: string }[]
  hasUnassignedClass: boolean
  hasUnassignedSubject: boolean
  /** Nur ohne Bereichs-Umschalter; sonst gilt der Bereich oben (PROJ-139) */
  departments?: { id: string; name: string }[]
}

/** Filter der Nachweis-Liste (PROJ-139): der Status ist der Hauptfilter, der Rest steht hinter „Filter“ */
export function assessmentFilterDefs(currentSchoolYear: string, options: AssessmentFilterOptions): ListFilterDef[] {
  const { schoolYears, classes, subjects, hasUnassignedClass, hasUnassignedSubject, departments = [] } = options
  return [
    {
      key: 'status',
      param: 'status',
      label: 'Status',
      neutral: FILTER_ALL,
      options: STATUS_OPTIONS,
      parse: (v) => (STATUS_OPTIONS.some((o) => o.value === v) ? v : null),
    },
    {
      key: 'schoolYear',
      param: 'sj',
      label: 'Schuljahr',
      neutral: FILTER_ALL,
      initial: currentSchoolYear,
      options: [{ value: FILTER_ALL, label: 'Alle Schuljahre' }, ...schoolYears.map((y) => ({ value: y, label: y }))],
      mark: (v) => (v === FILTER_ALL ? 'Alle Schuljahre' : `Schuljahr ${v}`),
    },
    {
      key: 'className',
      param: 'klasse',
      label: 'Klasse',
      neutral: FILTER_ALL,
      options: [
        { value: FILTER_ALL, label: 'Alle Klassen' },
        ...(hasUnassignedClass ? [{ value: FILTER_NONE, label: 'Ohne Klasse' }] : []),
        ...classes.map((c) => ({ value: classFilterValue(c), label: c })),
      ],
      // Ältere Links nennen die Klasse ohne Präfix
      parse: (v) => (v === FILTER_ALL || v === FILTER_NONE ? v : classFilterValue(classFromFilter(v))),
      mark: (v) => (v === FILTER_NONE ? 'Ohne Klasse' : `Klasse ${classFromFilter(v)}`),
    },
    {
      key: 'subjectId',
      param: 'fach',
      label: 'Fach',
      neutral: FILTER_ALL,
      options: [
        { value: FILTER_ALL, label: 'Alle Fächer' },
        ...(hasUnassignedSubject ? [{ value: FILTER_NONE, label: 'Ohne Fach' }] : []),
        ...subjects.map((s) => ({ value: s.id, label: s.name })),
      ],
      mark: (v, label) => (v === FILTER_NONE ? 'Ohne Fach' : `Fach: ${label ?? 'ohne Nachweise'}`),
    },
    // PROJ-134: „Nur meine“ gilt für alle Rollen
    {
      key: 'mine',
      param: 'meine',
      label: 'Erstellt von',
      neutral: FILTER_ALL,
      options: [
        { value: FILTER_ALL, label: 'Alle' },
        { value: '1', label: 'Nur meine' },
      ],
      parse: (v) => (v === '1' ? v : null),
      mark: () => 'Nur meine',
    },
    ...(departments.length > 1
      ? [
          {
            key: 'departmentId',
            param: 'bereich',
            label: 'Bereich',
            neutral: FILTER_ALL,
            options: [{ value: FILTER_ALL, label: 'Alle Bereiche' }, ...departments.map((d) => ({ value: d.id, label: d.name }))],
          },
        ]
      : []),
  ]
}

export function assessmentFiltersOf(values: ListFilterValues, query: string): AssessmentFilters {
  return {
    schoolYear: values.schoolYear,
    className: values.className,
    subjectId: values.subjectId,
    status: values.status,
    departmentId: values.departmentId ?? FILTER_ALL,
    createdBy: FILTER_ALL,
    onlyMine: values.mine === '1',
    query,
  }
}

function normalizeSearch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9äöüß]/g, '')
}

/**
 * Suche wie in der Schnellsuche (PROJ-141): jedes Wort in Titel oder Klasse (ä = ae), der
 * Zugangscode auch ohne Bindestrich und klein geschrieben.
 */
function matchesSearch(a: CategorizedAssessment, query: string): boolean {
  if (!query.trim()) return true
  if (passtWoerter(query, a.title, a.className)) return true
  const code = normalizeSearch(query)
  return code.length > 0 && normalizeSearch(a.accessCode).includes(code)
}

export function filterAssessments<T extends CategorizedAssessment>(items: T[], filters: AssessmentFilters): T[] {
  return items
    .filter((a) => {
      if (filters.schoolYear !== FILTER_ALL && a.schoolYear !== filters.schoolYear) return false
      if (filters.className === FILTER_NONE ? a.className !== null : filters.className !== FILTER_ALL && a.className !== classFromFilter(filters.className)) return false
      if (filters.subjectId === FILTER_NONE ? a.subjectId !== null : filters.subjectId !== FILTER_ALL && a.subjectId !== filters.subjectId) return false
      if (filters.status === FILTER_UNRELEASED) {
        // Gleiche Regel wie die Aufgabenkarte: beendet, mindestens eine Abgabe, nicht freigegeben
        if (!isJoinEnded(a.status, a.closesAt) || a.resultsReleasedAt || a.submittedCount === 0) return false
      } else if (filters.status !== FILTER_ALL) {
        const status = isJoinEnded(a.status, a.closesAt) ? 'closed' : a.status
        if (status !== filters.status) return false
      }
      if (filters.departmentId !== FILTER_ALL && a.departmentId !== filters.departmentId) return false
      if (filters.createdBy !== FILTER_ALL) {
        const wantDeleted = filters.createdBy === 'deleted'
        if (wantDeleted ? a.createdBy !== null : a.createdBy !== filters.createdBy) return false
      }
      if (filters.onlyMine && !a.createdByMe) return false
      if (!matchesSearch(a, filters.query)) return false
      return true
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Vorkommende Schuljahre plus das aktuelle, neueste zuerst */
export function schoolYearOptions(used: string[], currentSchoolYear: string): string[] {
  return Array.from(new Set([...used, currentSchoolYear])).sort().reverse()
}

/** Schuljahre zum Auswählen beim Anlegen/Ändern: vorkommende plus Vorjahr, aktuelles und nächstes */
export function schoolYearChoices(used: string[], currentSchoolYear: string): string[] {
  const start = Number(currentSchoolYear.slice(0, 4))
  const around = [start - 1, start, start + 1].map((y) => `${y}/${String((y + 1) % 100).padStart(2, '0')}`)
  return Array.from(new Set([...used, ...around])).sort().reverse()
}

export function classOptions(items: { className: string | null }[]): string[] {
  const names = new Set<string>()
  for (const a of items) if (a.className) names.add(a.className)
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))
}

export function subjectOptions(items: { subjectId: string | null; subjectName: string | null }[]): { id: string; name: string }[] {
  const byId = new Map<string, string>()
  for (const a of items) if (a.subjectId && a.subjectName) byId.set(a.subjectId, a.subjectName)
  return Array.from(byId, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

/** PROJ-46: vorkommende Zielbereiche für die Filterleiste */
export function departmentOptions(items: { departmentId?: string | null; departmentName?: string | null }[]): { id: string; name: string }[] {
  const byId = new Map<string, string>()
  for (const a of items) if (a.departmentId && a.departmentName) byId.set(a.departmentId, a.departmentName)
  return Array.from(byId, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

/**
 * PROJ-46: vorkommende Erstellerinnen für die Filterleiste des Super-Admins.
 * „Ehemalige / ohne Rolle“ steht als Zusatz hinter dem Namen, „Gelöschtes
 * Konto“ ist ein eigener Sammeleintrag (dort gibt es keinen Namen mehr).
 */
export function creatorOptions(
  items: { createdBy?: string | null; createdByName?: string | null; createdByFormer?: boolean }[],
): { id: string; name: string }[] {
  const byId = new Map<string, string>()
  let hasDeleted = false
  for (const a of items) {
    if (a.createdBy === undefined) continue // Feld nicht befüllt (keine Super-Admin-Sicht)
    if (a.createdBy === null) {
      hasDeleted = true
      continue
    }
    const name = a.createdByFormer ? `${a.createdByName ?? 'Unbekannt'} (ehemalige Lehrkraft)` : (a.createdByName ?? 'Unbekannt')
    byId.set(a.createdBy, name)
  }
  const list = Array.from(byId, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  if (hasDeleted) list.push({ id: 'deleted', name: 'Gelöschtes Konto' })
  return list
}
