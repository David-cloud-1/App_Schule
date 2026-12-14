'use client'

import { Fragment, type ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import { AdminEmptyState, AdminLoadingState } from '@/components/admin/admin-states'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useIsNarrowList } from '@/hooks/use-list-form'
import { cn } from '@/lib/utils'

/** Häkchen- und Aktionsspalte zählen nicht mit (docs/DESIGN.md, „Listen“) */
export const MAX_COLUMNS = 5

export interface AdminListColumn<T> {
  key: string
  /** Überschrift der Spalte und Beschriftung in der Karte */
  label: string
  /** Überschrift mit Bedienung (Sortieren): ersetzt die ganze Kopfzelle */
  head?: ReactNode
  /** Was es ist, sein Stand oder eine Angabe dazu. Die Karte ordnet danach. */
  role: 'title' | 'status' | 'detail'
  cell: (row: T) => ReactNode
  /** Nur Tabelle, z. B. Breite oder `whitespace-nowrap` */
  className?: string
  /** Nur Tabelle: Platzhalter, wenn die Zelle leer ist (z. B. „—“). Die Karte lässt leere Angaben weg. */
  emptyTable?: ReactNode
}

/**
 * Liste des Lehrkräfte-Bereichs (PROJ-139). Die Seite beschreibt ihre Spalten
 * einmal: ab 1024 px entsteht daraus eine Tabelle mit fester Aktionsspalte
 * rechts, darunter Karten. Es wird immer nur eine Form gebaut. Auswahl und
 * Aufgeklapptes gehören der Seite und bleiben beim Wechsel der Form erhalten.
 */
export function AdminList<T>({
  label,
  columns,
  rows,
  rowKey,
  rowLabel,
  actions,
  leading,
  isSelected,
  isMuted,
  expanded,
  loading = false,
  loadingRows = 4,
  groupOf,
}: {
  /** Name der Liste für Screenreader */
  label: string
  columns: readonly AdminListColumn<T>[]
  rows: readonly T[]
  rowKey: (row: T) => string
  /** Kurzer Name der Zeile für Screenreader (Karte) */
  rowLabel?: (row: T) => string
  /** Ohne Angabe entfällt die Aktionsspalte ganz */
  actions?: (row: T) => ReactNode
  /** Häkchenspalte */
  leading?: { head: ReactNode; cell: (row: T) => ReactNode }
  isSelected?: (row: T) => boolean
  /** Zeile blass zeigen (zählt nicht, ausgeblendet) */
  isMuted?: (row: T) => boolean
  /** Inhalt unter der Zeile; `null` = zugeklappt */
  expanded?: (row: T) => ReactNode
  loading?: boolean
  loadingRows?: number
  /**
   * Zwischenüberschrift je Gruppe (z. B. Gebiet). Die Zeilen müssen schon nach Gruppen geordnet sein;
   * es bleibt eine Tabelle mit einem Kopf, die Spalten stehen überall gleich.
   */
  groupOf?: (row: T) => string
}) {
  const narrow = useIsNarrowList()

  // Fällt beim Bauen und in jedem Test auf; in der App bleibt die Liste benutzbar
  if (process.env.NODE_ENV !== 'production' && columns.length > MAX_COLUMNS) {
    throw new Error(`AdminList „${label}“: höchstens ${MAX_COLUMNS} Spalten, es sind ${columns.length}.`)
  }

  if (loading) return <AdminLoadingState variant={narrow ? 'list' : 'table'} rows={loadingRows} />

  if (narrow) {
    const of = (role: AdminListColumn<T>['role']) => columns.filter((c) => c.role === role)
    return (
      <div className="space-y-3">
        {leading && <div className="px-4">{leading.head}</div>}
        <ul aria-label={label} className="space-y-3">
          {rows.map((row, index) => {
            const gruppe = groupOf?.(row)
            const neueGruppe = gruppe !== undefined && (index === 0 || gruppe !== groupOf?.(rows[index - 1]))
            const below = expanded?.(row)
            const statuses = of('status').map((c) => ({ c, content: c.cell(row) })).filter(({ content }) => hasContent(content))
            const details = of('detail').map((c) => ({ c, content: c.cell(row) })).filter(({ content }) => hasContent(content))
            return (
              <Fragment key={rowKey(row)}>
                {neueGruppe && (
                  <li role="presentation" className="list-none px-1 pt-3 text-sm font-semibold text-ws-muted first:pt-0">
                    {gruppe}
                  </li>
                )}
              <li
                aria-label={rowLabel?.(row)}
                data-state={isSelected?.(row) ? 'selected' : undefined}
                className="rounded-2xl border border-ws-line bg-ws-surface p-4 data-[state=selected]:border-ws-muted data-[state=selected]:bg-ws-raised"
              >
                <div className={cn('space-y-3', isMuted?.(row) && 'opacity-60')}>
                  <div className="flex items-start gap-3">
                    {leading && <div className="shrink-0">{leading.cell(row)}</div>}
                    <div className="min-w-0 flex-1 text-base font-medium text-ws-text">
                      {of('title').map((c) => (
                        <div key={c.key}>{c.cell(row)}</div>
                      ))}
                    </div>
                  </div>
                  {statuses.map(({ c, content }) => (
                    <div key={c.key}>{content}</div>
                  ))}
                  {details.length > 0 && (
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                      {details.map(({ c, content }) => (
                        <Fragment key={c.key}>
                          <dt className="text-ws-muted">{c.label}</dt>
                          <dd className="min-w-0 break-words text-ws-text">{content}</dd>
                        </Fragment>
                      ))}
                    </dl>
                  )}
                </div>
                {actions && <div className="mt-2 flex flex-wrap items-center justify-end gap-2">{actions(row)}</div>}
                {hasContent(below) && <div className="mt-3 border-t border-ws-line pt-3">{below}</div>}
              </li>
              </Fragment>
            )
          })}
        </ul>
      </div>
    )
  }

  const span = columns.length + (leading ? 1 : 0) + (actions ? 1 : 0)
  return (
    <div
      className={cn(
        'ws-table-scroll overflow-hidden rounded-2xl border border-ws-line bg-ws-surface',
        actions && 'ws-table-actions',
      )}
    >
      <Table aria-label={label}>
        <TableHeader>
          <TableRow className="border-ws-line bg-ws-bg hover:bg-ws-bg">
            {leading && <TableHead className="w-12 p-0">{leading.head}</TableHead>}
            {columns.map((c) =>
              c.head ? (
                <Fragment key={c.key}>{c.head}</Fragment>
              ) : (
                <TableHead key={c.key} className="text-ws-muted">
                  {c.label}
                </TableHead>
              ),
            )}
            {actions && (
              <TableHead className="w-px">
                <span className="sr-only">Aktionen</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const gruppe = groupOf?.(row)
            const neueGruppe = gruppe !== undefined && (index === 0 || gruppe !== groupOf?.(rows[index - 1]))
            const below = expanded?.(row)
            const muted = isMuted?.(row) ? 'opacity-60' : undefined
            return (
              <Fragment key={rowKey(row)}>
                {neueGruppe && (
                  <TableRow className="border-ws-line bg-ws-bg hover:bg-ws-bg">
                    <TableCell colSpan={span} className="py-2 text-sm font-semibold text-ws-muted">
                      {gruppe}
                    </TableCell>
                  </TableRow>
                )}
                <TableRow
                  data-state={isSelected?.(row) ? 'selected' : undefined}
                  className="border-ws-line hover:bg-ws-bg/40 data-[state=selected]:bg-ws-raised"
                >
                  {leading && <TableCell className="p-0 align-middle">{leading.cell(row)}</TableCell>}
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn('text-sm text-ws-text', c.role === 'title' && 'font-medium', muted, c.className)}>
                      {tableCell(c, row)}
                    </TableCell>
                  ))}
                  {actions && (
                    <TableCell className="w-px py-1">
                      <div className="flex items-center justify-end gap-2">{actions(row)}</div>
                    </TableCell>
                  )}
                </TableRow>
                {hasContent(below) && (
                  <TableRow className="border-ws-line bg-ws-bg/60 hover:bg-ws-bg/60">
                    <TableCell colSpan={span}>{below}</TableCell>
                  </TableRow>
                )}
              </Fragment>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

const hasContent = (node: ReactNode) => node !== null && node !== undefined && node !== false && node !== ''

function tableCell<T>(c: AdminListColumn<T>, row: T): ReactNode {
  const inhalt = c.cell(row)
  return hasContent(inhalt) || c.emptyTable === undefined ? inhalt : <span className="text-ws-muted">{c.emptyTable}</span>
}

/** Leer wegen Filter: überall gleich. Leer ohne Filter zeigt weiter `AdminEmptyState` mit der Hauptaktion. */
export function AdminFilterEmpty({
  onReset,
  hint,
  extra,
  title = 'Keine Einträge zu diesen Filtern',
}: {
  onReset: () => void
  hint?: string
  extra?: ReactNode
  /** Eigener Satz, wenn die Seite auch eine Suche hat (z. B. Leitlinien) */
  title?: string
}) {
  return (
    <AdminEmptyState
      icon={SearchX}
      title={title}
      description={hint}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {extra}
          <Button
            variant="outline"
            onClick={onReset}
            className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
          >
            Filter zurücksetzen
          </Button>
        </div>
      }
    />
  )
}
