/**
 * Filter-Muster des Lehrkräfte-Bereichs (PROJ-139), rein und ohne React:
 * Eine Seite beschreibt ihre Filter einmal. Zählung „Filter (n)“, Marken,
 * Zurücksetzen und die Adresse entstehen daraus.
 */

export interface ListFilterOption {
  value: string
  label: string
}

export interface ListFilterDef {
  /** Schlüssel in den Werten */
  key: string
  /** Kürzel in der Adresse */
  param: string
  /** Name des Filters („Klasse“) */
  label: string
  options: readonly ListFilterOption[]
  /** Wert ohne Einschränkung („alle“) */
  neutral: string
  /** Vorgabe beim Öffnen der Seite, falls nicht neutral (z. B. laufendes Schuljahr) */
  initial?: string
  /** Text der Marke; ohne Angabe „Label: Wert“ */
  mark?: (value: string, optionLabel: string | undefined) => string
  /** Wert aus der Adresse prüfen oder angleichen; `null` = gab es nie, fällt weg. Ohne Angabe ist jeder Wert erlaubt. */
  parse?: (value: string) => string | null
  /** Kommt nur über einen Link oder Klick (Person im Protokoll): kein Feld, nur Marke */
  markOnly?: boolean
}

export type ListFilterValues = Record<string, string>

export interface ListFilterMark {
  key: string
  text: string
}

/** Kennung aus der Adresse (Form 8-4-4-4-12); alles andere fällt weg */
export const parseId = (value: string): string | null =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null

/** Auswahl auf die sichtbaren Einträge beschneiden; unverändert bleibt dasselbe Set */
export function keepVisible(selected: Set<string>, visibleIds: Iterable<string>): Set<string> {
  const visible = new Set(visibleIds)
  const next = new Set(Array.from(selected).filter((id) => visible.has(id)))
  return next.size === selected.size ? selected : next
}

export const initialOf = (def: ListFilterDef): string => def.initial ?? def.neutral

export function initialValues(defs: readonly ListFilterDef[]): ListFilterValues {
  return Object.fromEntries(defs.map((d) => [d.key, initialOf(d)]))
}

export function readFilters(defs: readonly ListFilterDef[], params: URLSearchParams): ListFilterValues {
  return Object.fromEntries(
    defs.map((d) => {
      const raw = params.get(d.param)
      const value = raw ? (d.parse ? d.parse(raw) : raw) : null
      return [d.key, value ?? initialOf(d)]
    }),
  )
}

/** Nur von der Vorgabe abweichende Werte in die Adresse schreiben; fremde Angaben bleiben stehen */
export function writeFilters(defs: readonly ListFilterDef[], values: ListFilterValues, into: URLSearchParams): URLSearchParams {
  const params = new URLSearchParams(into)
  for (const d of defs) {
    params.delete(d.param)
    if (values[d.key] !== undefined && values[d.key] !== initialOf(d)) params.set(d.param, values[d.key])
  }
  return params
}

/** Wie viele dieser (verdeckten) Filter von der Vorgabe abweichen */
export function countChanged(defs: readonly ListFilterDef[], values: ListFilterValues): number {
  return defs.filter((d) => values[d.key] !== initialOf(d)).length
}

/** Eine Marke je Filter, der etwas einschränkt oder von der Vorgabe abweicht */
export function filterMarks(defs: readonly ListFilterDef[], values: ListFilterValues): ListFilterMark[] {
  return defs
    .filter((d) => values[d.key] !== d.neutral || values[d.key] !== initialOf(d))
    .map((d) => {
      const value = values[d.key]
      const optionLabel = d.options.find((o) => o.value === value)?.label
      return { key: d.key, text: d.mark ? d.mark(value, optionLabel) : `${d.label}: ${optionLabel ?? 'nicht mehr vorhanden'}` }
    })
}

/** Wert nach dem × einer Marke: ohne Einschränkung; stand er schon dort, zurück zur Vorgabe */
export function clearedValue(def: ListFilterDef, value: string): string {
  return value === def.neutral ? initialOf(def) : def.neutral
}

/** Am Laptop stehen bis zu zwei Filter offen, sonst nur der erste (Hauptfilter). Am Handy immer nur er. */
export function splitFilters<D extends ListFilterDef>(defs: readonly D[], narrow: boolean): { open: D[]; hidden: D[] } {
  const fields = defs.filter((d) => !d.markOnly)
  const count = !narrow && fields.length <= 2 ? 2 : 1
  return { open: fields.slice(0, count), hidden: fields.slice(count) }
}
