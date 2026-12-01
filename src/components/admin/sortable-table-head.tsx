'use client'

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TableHead } from '@/components/ui/table'
import { cn } from '@/lib/utils'

interface SortableTableHeadProps<K extends string> {
  /** Eine Spalte kann mehrere Angaben enthalten (PROJ-139): jede bleibt einzeln sortierbar */
  sorts: readonly { key: K; label: string }[]
  activeKey: K
  dir: 'asc' | 'desc'
  onSort: (key: K) => void
  /** Knöpfe untereinander, wenn die Spalte schmal bleiben soll */
  stacked?: boolean
  className?: string
}

/** Spaltenüberschrift als Button mit Pfeil und aria-sort (PROJ-57) */
export function SortableTableHead<K extends string>({
  sorts,
  activeKey,
  dir,
  onSort,
  stacked = false,
  className,
}: SortableTableHeadProps<K>) {
  const anyActive = sorts.some((s) => s.key === activeKey)
  return (
    <TableHead aria-sort={anyActive ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-1', className)}>
      <div className={cn('flex', stacked ? 'flex-col items-start' : 'items-center')}>
        {sorts.map(({ key, label }) => {
          const active = key === activeKey
          const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
          return (
            <Button
              key={key}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onSort(key)}
              className={cn(
                'min-h-11 gap-1 px-2 font-medium hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green',
                active ? 'text-ws-text' : 'text-ws-muted',
              )}
            >
              {label}
              {/* Teilen sich mehrere Sortierungen eine Spalte, sagt `aria-sort` nicht, welche gilt */}
              {active && sorts.length > 1 && (
                <span className="sr-only">, {dir === 'asc' ? 'aufsteigend' : 'absteigend'} sortiert</span>
              )}
              <Icon className={cn('size-3.5', !active && 'opacity-50')} aria-hidden="true" />
            </Button>
          )
        })}
      </div>
    </TableHead>
  )
}
