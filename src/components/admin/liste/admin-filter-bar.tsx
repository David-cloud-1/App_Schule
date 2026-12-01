'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { AdminSegmented, SEGMENTED_MAX_OPTIONS } from '@/components/admin/admin-segmented'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { ListFilters } from '@/hooks/use-list-filters'
import { useIsNarrowList } from '@/hooks/use-list-form'
import { countChanged, filterMarks, initialOf, splitFilters, type ListFilterDef } from '@/lib/list-filters'
import { cn } from '@/lib/utils'

const OUTLINE = 'min-h-11 rounded-xl border-ws-line bg-ws-surface text-ws-text hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green'

/** Auswahl eines Filters: bis 4 kurze Werte ein Segment, sonst ein Dropdown (PROJ-83) */
function FilterControl({
  def,
  value,
  onChange,
  labelId,
  className,
}: {
  def: ListFilterDef
  value: string
  onChange: (value: string) => void
  /** Sichtbare Beschriftung (im Fenster); ohne sie trägt das Feld den Namen selbst */
  labelId?: string
  className?: string
}) {
  // Ein Wert aus der Adresse, den es nicht mehr gibt, bleibt sichtbar und aufhebbar
  const known = def.options.some((o) => o.value === value)
  const options = known ? def.options : [...def.options, { value, label: def.mark?.(value, undefined) ?? 'Nicht mehr vorhanden' }]

  // Passt nicht alles nebeneinander ins Fenster (320 px), ist das Dropdown ruhiger
  if (options.length <= SEGMENTED_MAX_OPTIONS && options.map((o) => o.label).join('').length <= 24) {
    return <AdminSegmented ariaLabel={def.label} value={value} onChange={onChange} options={options} className={className} />
  }
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={labelId ? undefined : def.label}
        aria-labelledby={labelId}
        className={cn('h-11 rounded-xl border-ws-line bg-ws-surface text-ws-text focus:ring-ws-green', className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72 border-ws-line bg-ws-surface text-ws-text">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="min-h-11 focus:bg-ws-raised focus:text-ws-text">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Filterleiste (PROJ-139): Suche, Hauptfilter und der Rest hinter „Filter (n)“.
 * Laptop: Fenster am Knopf, Handy: Schublade von unten. Darunter steht, welche
 * Filter gerade wirken. Die Reihenfolge in `defs` entscheidet: der erste ist
 * der Hauptfilter.
 */
export function AdminFilterBar({
  defs,
  filters,
  search,
  resultCount,
  resultNoun = ['Eintrag', 'Einträge'],
  sort,
}: {
  defs: readonly ListFilterDef[]
  filters: ListFilters
  search?: { placeholder: string; label: string; maxLength?: number }
  /** Treffer nach Filtern, sobald geladen */
  resultCount?: number
  resultNoun?: readonly [string, string]
  /** Sortierung, wenn es keine Spaltenüberschriften gibt; zählt nicht als Filter */
  sort?: React.ReactNode
}) {
  const narrow = useIsNarrowList()
  const [open, setOpen] = useState(false)
  const marksRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)
  /** Gesetzt, wenn gerade über die Marken-Zeile etwas aufgehoben wurde */
  const refocus = useRef(false)
  const id = useId()

  const { open: openDefs, hidden } = splitFilters(defs, narrow)
  // Reine Marken-Filter zählen wie verdeckte mit
  const hiddenCount = countChanged([...hidden, ...defs.filter((d) => d.markOnly)], filters.values)
  const marks = filterMarks(defs, filters.values)
  const changed = countChanged(defs, filters.values) > 0 || filters.query !== ''
  const hasPanel = hidden.length > 0 || !!sort

  const buttonText = hiddenCount > 0 ? `Filter (${hiddenCount})` : 'Filter'
  const trigger = (
    <Button type="button" variant="outline" className={cn(OUTLINE, 'shrink-0 gap-2 px-4')}>
      <SlidersHorizontal className="size-4" aria-hidden />
      {buttonText}
    </Button>
  )

  const panel = (
    <div className="space-y-4">
      {hidden.map((d) => (
        <div key={d.key} className="space-y-1.5">
          <Label id={`${id}-${d.key}`} className="text-sm text-ws-muted">
            {d.label}
          </Label>
          <div>
            <FilterControl
              def={d}
              value={filters.values[d.key] ?? initialOf(d)}
              onChange={(v) => filters.setValue(d.key, v)}
              labelId={`${id}-${d.key}`}
              className="max-w-full [&[role=combobox]]:w-full"
            />
          </div>
        </div>
      ))}
      {sort && (
        <div className="space-y-1.5">
          <p className="text-sm text-ws-muted">Sortieren</p>
          {sort}
        </div>
      )}
    </div>
  )

  const showMarks = marks.length > 0 || filters.query !== ''

  // Verschwindet mit der letzten Marke die ganze Zeile, geht der Fokus zum Hauptfilter oder Knopf (nie auf BODY)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    if (showMarks) return
    for (const selector of ['[role=radio][aria-checked="true"]', '[role=combobox]', 'button', 'input']) {
      const target = controlsRef.current?.querySelector<HTMLElement>(selector)
      if (target) return target.focus()
    }
  }, [marks.length, showMarks])

  /** Die Marke verschwindet: Fokus bleibt in der Zeile, solange es sie gibt */
  function keepFocus() {
    refocus.current = true
    marksRef.current?.focus()
  }

  function clearMark(key: string) {
    keepFocus()
    filters.clear(key)
  }

  return (
    <section aria-label="Suche und Filter" className="space-y-3 print:hidden">
      <div ref={controlsRef} className={cn('flex flex-wrap gap-x-2 gap-y-3', !narrow && 'items-center gap-x-3')}>
        {search && (
          <div className={cn('relative min-w-0', narrow ? 'w-full' : 'min-w-56 max-w-md flex-1')}>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ws-muted" aria-hidden />
            <Input
              type="search"
              value={filters.query}
              onChange={(e) => filters.setQuery(e.target.value)}
              placeholder={search.placeholder}
              aria-label={search.label}
              maxLength={search.maxLength ?? 100}
              className="h-11 rounded-xl border-ws-line bg-ws-surface pl-9 text-ws-text focus-visible:ring-ws-green"
            />
          </div>
        )}
        {openDefs.map((d) => (
          <FilterControl
            key={d.key}
            def={d}
            value={filters.values[d.key] ?? initialOf(d)}
            onChange={(v) => filters.setValue(d.key, v)}
            className={cn('min-w-0', narrow ? '[&>[role=radio]]:px-3 [&[role=combobox]]:flex-1' : 'shrink-0 [&[role=combobox]]:w-52')}
          />
        ))}
        {hasPanel &&
          (narrow ? (
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>{trigger}</SheetTrigger>
              <SheetContent
                side="bottom"
                className="flex max-h-[85dvh] flex-col gap-4 rounded-t-2xl border-ws-line bg-ws-surface p-4 text-ws-text"
              >
                <SheetHeader className="text-left">
                  <SheetTitle className="text-ws-text">Filter</SheetTitle>
                  <SheetDescription className="sr-only">Änderungen wirken sofort.</SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-y-auto">{panel}</div>
                <div className="flex gap-2 border-t border-ws-line pt-3">
                  <Button type="button" variant="outline" disabled={!changed} onClick={filters.reset} className={cn(OUTLINE, 'flex-1')}>
                    Zurücksetzen
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-h-11 flex-1 rounded-xl bg-ws-green text-ws-on-accent hover:bg-ws-green-hover"
                  >
                    {resultCount === undefined ? 'Anzeigen' : `${resultCount.toLocaleString('de-DE')} anzeigen`}
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          ) : (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>{trigger}</PopoverTrigger>
              <PopoverContent
                align="end"
                aria-label="Filter"
                collisionPadding={16}
                className="max-h-[var(--radix-popover-content-available-height)] w-80 overflow-y-auto rounded-2xl border-ws-line bg-ws-surface text-ws-text"
              >
                {panel}
              </PopoverContent>
            </Popover>
          ))}
      </div>

      {showMarks && (
        <div
          ref={marksRef}
          tabIndex={-1}
          role="group"
          aria-label="Aktive Filter"
          className="flex flex-wrap items-center gap-2 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
        >
          {marks.length > 0 && <span className="text-ws-muted">Filter aktiv:</span>}
          {marks.map((m) => (
            <span
              key={m.key}
              className="inline-flex h-9 max-w-full items-center rounded-full border border-ws-line bg-ws-surface pl-3 text-ws-text"
            >
              <span className="truncate" title={m.text}>
                {m.text}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => clearMark(m.key)}
                aria-label={`Filter aufheben: ${m.text}`}
                className="-my-1 size-11 shrink-0 rounded-full text-ws-muted hover:bg-transparent hover:text-ws-text focus-visible:ring-ws-green"
              >
                <X className="size-4" aria-hidden />
              </Button>
            </span>
          ))}
          {changed && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                keepFocus()
                filters.reset()
              }}
              className="min-h-11 px-3 text-ws-blue hover:bg-transparent hover:text-ws-blue-hover focus-visible:ring-ws-green"
            >
              Zurücksetzen
            </Button>
          )}
        </div>
      )}

      <p role="status" className="sr-only">
        {resultCount === undefined
          ? ''
          : `${resultCount.toLocaleString('de-DE')} ${resultCount === 1 ? resultNoun[0] : resultNoun[1]}`}
      </p>
    </section>
  )
}
