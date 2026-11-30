'use client'

import Link from 'next/link'
import { ChevronDown, ChevronUp, Printer, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SELECT_CHECKBOX_CLASS } from '@/components/admin/user-bulk-bar'
import { AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { AdminEmptyState } from '@/components/admin/admin-states'
import { FocusDetailPanel, FocusSummary, hasFocusDetail } from '@/components/admin/focus-detail'
import { useIsNarrowList } from '@/hooks/use-list-form'
import type { ParticipantFocus } from '@/lib/focus-tracking'
import { cn } from '@/lib/utils'

export type AssessmentParticipant = {
  sessionId: string
  name: string
  points: number
  totalPoints: number
  percent: number
  grade: number | null
  durationMinutes: number | null
  submittedAt: string | null
  excluded: boolean
  status: 'in_progress' | 'completed'
  /** PROJ-76 */
  group?: 'A' | 'B' | null
  /** PROJ-30: null, wenn der Nachweis das Verlassen nicht protokolliert */
  focus: ParticipantFocus | null
}

function resultColumns(showFocus: boolean): AdminListColumn<AssessmentParticipant>[] {
  return [
    {
      key: 'name',
      label: 'Name',
      role: 'title',
      cell: (p) => (
        <span className="line-clamp-2 break-words lg:min-w-48" title={p.name}>
          {p.name}
        </span>
      ),
    },
    {
      key: 'points',
      label: 'Punkte',
      role: 'detail',
      className: 'whitespace-nowrap',
      cell: (p) => `${p.points}/${p.totalPoints} · ${p.percent} %`,
    },
    {
      key: 'grade',
      label: 'Note',
      role: 'detail',
      cell: (p) => <span className="font-bold">{p.grade ?? '—'}</span>,
    },
    {
      key: 'submitted',
      label: 'Abgegeben',
      role: 'detail',
      cell: (p) => (p.submittedAt ? new Date(p.submittedAt).toLocaleString('de-DE') : 'Schreibt noch'),
    },
    ...(showFocus
      ? [
          {
            key: 'focus',
            label: 'Fokus',
            role: 'detail' as const,
            cell: (p: AssessmentParticipant) => <FocusSummary focus={p.focus} />,
          },
        ]
      : []),
  ]
}

/**
 * Ergebnisse eines Nachweises (PROJ-139, E4): fünf Spalten, am Handy Karten.
 * Gruppe, Dauer und die Fokus-Einzelheiten klappen je Person auf. Was
 * aufgeklappt ist, gehört der Seite und übersteht das automatische Nachladen.
 */
export function AssessmentResultsList({
  assessmentId,
  participants,
  groupsEnabled,
  showFocus,
  openRows,
  onToggleRow,
  onChangeGroup,
  onToggleExcluded,
}: {
  assessmentId: string
  participants: readonly AssessmentParticipant[]
  groupsEnabled: boolean
  showFocus: boolean
  openRows: ReadonlySet<string>
  onToggleRow: (sessionId: string) => void
  onChangeGroup: (sessionId: string, group: 'A' | 'B') => void
  onToggleExcluded: (sessionId: string, excluded: boolean) => void
}) {
  const narrow = useIsNarrowList()

  if (participants.length === 0) return <AdminEmptyState icon={Users} title="Noch niemand beigetreten." />

  return (
    <AdminList
      label="Ergebnisse"
      columns={resultColumns(showFocus)}
      rows={participants}
      rowKey={(p) => p.sessionId}
      rowLabel={(p) => p.name}
      isMuted={(p) => p.excluded}
      actions={(p) => {
        const open = openRows.has(p.sessionId)
        const Chevron = open ? ChevronUp : ChevronDown
        return (
          <>
            <label className="mr-auto flex min-h-11 cursor-pointer items-center gap-2 pr-1 text-sm text-ws-text lg:mr-0">
              <Checkbox
                checked={!p.excluded}
                onCheckedChange={(v) => onToggleExcluded(p.sessionId, !v)}
                aria-label={`${p.name} zählt in der Wertung`}
                className={SELECT_CHECKBOX_CLASS}
              />
              Zählt
            </label>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onToggleRow(p.sessionId)}
              aria-expanded={open}
              aria-label={`Details zu ${p.name}`}
              className="min-h-11 gap-1 rounded-xl px-2 text-ws-muted hover:text-ws-text focus-visible:ring-ws-green"
            >
              <Chevron className="size-4" aria-hidden />
              Details
            </Button>
            {p.status === 'completed' ? (
              <Link
                href={`/admin/leistungsnachweise/${assessmentId}/druck/einzeln?sessionId=${p.sessionId}`}
                aria-label={`Einzelauswertung von ${p.name} drucken`}
                title="Einzelauswertung drucken"
                className="inline-flex size-11 items-center justify-center rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
              >
                <Printer size={16} aria-hidden />
              </Link>
            ) : (
              // Platzhalter, damit die Knöpfe in der Tabelle untereinander stehen
              !narrow && <span className="size-11" aria-hidden />
            )}
          </>
        )
      }}
      expanded={(p) =>
        openRows.has(p.sessionId) ? (
          <div className={cn('space-y-3 py-1', p.excluded && 'opacity-60')}>
            <dl className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
              {groupsEnabled && (
                <div className="flex items-center gap-2">
                  <dt className="text-ws-muted">Gruppe</dt>
                  <dd className="text-ws-text">
                    {p.status === 'in_progress' ? (
                      <Select value={p.group ?? ''} onValueChange={(v) => onChangeGroup(p.sessionId, v as 'A' | 'B')}>
                        <SelectTrigger
                          aria-label={`Gruppe von ${p.name}`}
                          className="h-11 w-32 rounded-xl border-ws-line bg-ws-bg text-ws-text focus:ring-ws-green"
                        >
                          <SelectValue placeholder="—" />
                        </SelectTrigger>
                        <SelectContent className="border-ws-line bg-ws-surface text-ws-text">
                          <SelectItem value="A">Gruppe A</SelectItem>
                          <SelectItem value="B">Gruppe B</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="font-semibold">{p.group ?? '—'}</span>
                    )}
                  </dd>
                </div>
              )}
              <div className="flex items-center gap-2">
                <dt className="text-ws-muted">Dauer</dt>
                <dd className="text-ws-text">{p.durationMinutes != null ? `${p.durationMinutes} Min.` : '—'}</dd>
              </div>
            </dl>
            {showFocus && hasFocusDetail(p.focus) && <FocusDetailPanel assessmentId={assessmentId} sessionId={p.sessionId} />}
          </div>
        ) : null
      }
    />
  )
}
