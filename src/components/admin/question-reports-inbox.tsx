'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Eye, Flag, Loader2, UserCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { AdminTabs, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AdminEmptyState, AdminErrorState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList } from '@/components/admin/liste/admin-list'
import { useListFilters } from '@/hooks/use-list-filters'
import { keepVisible, type ListFilterDef } from '@/lib/list-filters'
import { QuestionReportReviewDialog } from '@/components/admin/question-report-review-dialog'
import {
  REPORT_REASONS,
  REPORT_REASON_LABEL,
  REPORT_REASON_SHORT,
  REPORT_RESPONSE_TEMPLATES,
  type ReportReason,
  type ReportStatus,
} from '@/lib/question-reports'

type TabValue = 'offen' | 'korrigiert' | 'nicht_uebernommen' | 'entfaellt'

interface Group {
  question_id: string | null
  status: ReportStatus
  question_text: string
  department_id: string | null
  report_count: number
  reasons: ReportReason[]
  oldest_at: string
  newest_at: string
  handled_by_name: string | null
  claimed_at: string | null
  claimed_by_me: boolean
  changed_since_report: boolean
  in_trash?: boolean
}

interface ListResponse {
  items: Group[]
  total: number
  page: number
  pageSize: number
}

const CLAIM_HINT_HOURS = 24

/** Der Grund steht offen (PROJ-139); Fach und Thema wählt der Baum */
const REPORT_FILTERS: readonly ListFilterDef[] = [
  {
    key: 'reason',
    param: 'grund',
    label: 'Grund',
    neutral: 'alle',
    options: [{ value: 'alle', label: 'Alle Gründe' }, ...REPORT_REASONS.map((r) => ({ value: r, label: REPORT_REASON_LABEL[r] }))],
    parse: (v) => ((REPORT_REASONS as readonly string[]).includes(v) ? v : null),
  },
]

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Einschränkung auf das im Baum gewählte Fach bzw. Thema (PROJ-131) */
export type ListRestriction = {
  subjectId: string
  /** Thema-ID oder `ohne`; fehlt = das ganze Fach */
  topicId?: string
  /** z. B. „LOP › Lagerlogistik“ */
  label: string
}

/**
 * Inbox der gemeldeten Fragen (PROJ-73): gebündelt je Frage, mit Übernehmen,
 * Abschließen und Sammel-Schließen. Belohnung und Rückmeldung an die Melder
 * löst die Datenbank beim Abschließen aus. Seit PROJ-131 Reiter „Gemeldet“
 * auf „Lerninhalte“; Fach und Thema wählt der Baum.
 */
export function QuestionReportsInbox({
  restriction = null,
  onShowAll,
  onChanged,
}: {
  restriction?: ListRestriction | null
  onShowAll?: () => void
  /** Nach dem Abschließen oder Wiederherstellen: Zahlen an den Reitern neu laden */
  onChanged?: () => void
} = {}) {
  const [tab, setTab] = useState<TabValue>('offen')
  // Kein Suchfeld: das `q` auf „Lerninhalte“ gehört dem Reiter „Fragen“
  const listFilters = useListFilters(REPORT_FILTERS, { search: false })
  const { reason } = listFilters.values
  const subject = restriction?.subjectId
  const topic = restriction?.topicId
  // Jede Filteränderung und jede neue Auswahl im Baum: wieder auf Seite 1
  const filterKey = [reason, subject, topic].join('|')
  const [paging, setPaging] = useState({ key: filterKey, page: 1 })
  if (paging.key !== filterKey) setPaging({ key: filterKey, page: 1 })
  const page = paging.key === filterKey ? paging.page : 1
  const setPage = (next: number) => setPaging({ key: filterKey, page: next })
  const [data, setData] = useState<ListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const [selected, setSelected] = useState<Set<string>>(new Set())

  const [review, setReview] = useState<{ queue: string[]; index: number } | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      const params = new URLSearchParams({ status: tab, page: String(page) })
      if (reason !== 'alle') params.set('reason', reason)
      if (subject) params.set('subject', subject)
      if (topic) params.set('topic', topic)
      const res = await fetch(`/api/admin/question-reports?${params}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('load')
      const next = (await res.json()) as ListResponse
      setData(next)
      // Abgeschlossene Meldungen fallen aus der Auswahl
      setSelected((prev) =>
        keepVisible(
          prev,
          next.items.flatMap((g) => (g.question_id && g.status !== 'korrigiert' ? [g.question_id] : [])),
        ),
      )
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [tab, reason, subject, topic, page])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setSelected(new Set())
  }, [tab, reason, subject, topic, page])

  /** Prüf-Dialog öffnen (PROJ-82). Im Reiter „Offen“ als Durchlauf über alle offenen Zeilen der Seite. */
  function openReview(g: Group) {
    if (!g.question_id) return
    if (!isOpenTab) {
      setReview({ queue: [g.question_id], index: 0 })
      return
    }
    const queue = items
      .filter((x) => x.question_id && (x.status === 'offen' || x.status === 'in_pruefung'))
      .map((x) => x.question_id as string)
    setReview({ queue, index: Math.max(0, queue.indexOf(g.question_id)) })
  }

  async function restore(questionId: string) {
    try {
      const res = await fetch(`/api/admin/trash/question/${questionId}`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error ?? 'Wiederherstellen fehlgeschlagen.')
        return
      }
      toast.success('Frage wiederhergestellt.')
      onChanged?.()
      void load()
    } catch {
      toast.error('Netzwerkfehler')
    }
  }

  async function onReviewClosed() {
    const next = review ? review.index + 1 : 0
    await load()
    onChanged?.()
    setReview((r) => (r && next < r.queue.length ? { queue: r.queue, index: next } : null))
  }

  const items = useMemo(() => data?.items ?? [], [data])
  const rowKey = (g: Group) => `${g.question_id ?? 'weg'}:${g.status}`
  const selectable = useMemo(() => items.filter((g) => g.question_id && g.status !== 'korrigiert'), [items])
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const isOpenTab = tab === 'offen'
  const reasonSet = reason !== 'alle'
  const filtersActive = reasonSet || !!restriction
  // Ganz ohne Einschränkung und leer: keine Filterleiste vor der leeren Liste
  const nothingThere = !loading && !failed && !!data && items.length === 0 && !filtersActive

  function claimedByOther(g: Group): boolean {
    if (!g.claimed_at || g.claimed_by_me || g.status !== 'in_pruefung') return false
    return Date.now() - new Date(g.claimed_at).getTime() < CLAIM_HINT_HOURS * 3_600_000
  }

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const showAllButton = (
    <Button
      variant="outline"
      onClick={onShowAll}
      className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
    >
      Alle Meldungen zeigen
    </Button>
  )

  const selectAll = (
    <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 text-sm text-ws-muted">
      <Checkbox
        aria-label="Alle auswählen"
        checked={selectable.length > 0 && selected.size === selectable.length}
        onCheckedChange={(checked) =>
          setSelected(checked ? new Set(selectable.map((g) => g.question_id as string)) : new Set())
        }
      />
      <span className="lg:sr-only">Alle auswählen</span>
    </label>
  )

  const reviewGroup = review ? items.find((g) => g.question_id === review.queue[review.index]) : undefined
  const reviewClaimedBy =
    reviewGroup && claimedByOther(reviewGroup)
      ? (reviewGroup.handled_by_name ?? 'einer Kollegin oder einem Kollegen')
      : null

  return (
    <div className="space-y-4">
      {restriction && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-ws-text">
            Nur Meldungen zu <span className="font-semibold">{restriction.label}</span>
          </p>
          {showAllButton}
        </div>
      )}
      <div className="flex flex-col gap-3">
        <AdminTabs
          value={tab}
          onValueChange={(v) => {
            setTab(v as TabValue)
            setPage(1)
          }}
        >
          <AdminTabsList>
            <AdminTabsTrigger value="offen">Zu prüfen</AdminTabsTrigger>
            <AdminTabsTrigger value="korrigiert">Korrigiert</AdminTabsTrigger>
            <AdminTabsTrigger value="nicht_uebernommen">Nicht übernommen</AdminTabsTrigger>
            <AdminTabsTrigger value="entfaellt">Frage entfällt</AdminTabsTrigger>
          </AdminTabsList>
        </AdminTabs>

        {!nothingThere && (
          <AdminFilterBar
            defs={REPORT_FILTERS}
            filters={listFilters}
            resultCount={loading || !data ? undefined : data.total}
            resultNoun={['gemeldete Frage', 'gemeldete Fragen']}
          />
        )}
      </div>

      {isOpenTab && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ws-line bg-ws-surface px-4 py-3">
          <span className="text-sm text-ws-text">{selected.size} ausgewählt</span>
          <Button
            variant="outline"
            onClick={() => setBulkOpen(true)}
            className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
          >
            Als „Nicht übernommen“ schließen
          </Button>
        </div>
      )}

      {failed ? (
        <AdminErrorState onRetry={() => void load()} />
      ) : data && !loading && items.length === 0 ? (
        filtersActive ? (
          // Filter und Baum schreiben beide in die Adresse: nie beides in einem Klick
          <AdminFilterEmpty
            onReset={reasonSet ? listFilters.reset : () => onShowAll?.()}
            extra={reasonSet && restriction ? showAllButton : undefined}
          />
        ) : (
          <AdminEmptyState
            icon={isOpenTab ? CheckCircle2 : Flag}
            title={isOpenTab ? 'Alles erledigt' : 'Hier ist nichts'}
            description={
              isOpenTab
                ? 'Keine offenen Meldungen. Azubis melden Fragen direkt nach dem Beantworten.'
                : 'In dieser Ansicht gibt es keine Einträge.'
            }
          />
        )
      ) : (
        <AdminList
          label="Gemeldete Fragen"
          rows={items}
          rowKey={rowKey}
          rowLabel={(g) => g.question_text}
          loading={!data}
          loadingRows={5}
          isSelected={(g) => !!g.question_id && selected.has(g.question_id)}
          leading={
            isOpenTab
              ? {
                  head: selectAll,
                  cell: (g) => {
                    const id = g.question_id
                    return (
                      id && (
                        <label className="flex size-11 cursor-pointer items-center justify-center">
                          <Checkbox
                            aria-label="Zeile auswählen"
                            checked={selected.has(id)}
                            onCheckedChange={(checked) => toggle(id, checked === true)}
                          />
                        </label>
                      )
                    )
                  },
                }
              : undefined
          }
          columns={[
            {
              key: 'question',
              label: 'Gemeldete Frage',
              role: 'title',
              cell: (g) => (
                <ReportCell group={g} claimedByOther={claimedByOther(g)} onRestore={(id) => void restore(id)} />
              ),
            },
          ]}
          actions={(g) =>
            g.question_id && (
              <Button
                variant="outline"
                onClick={() => openReview(g)}
                className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
              >
                {!isOpenTab && <Eye className="mr-1.5 size-4" aria-hidden />}
                {isOpenTab ? 'Prüfen' : 'Ansehen'}
              </Button>
            )
          }
        />
      )}

      {data && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
            className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
          >
            Zurück
          </Button>
          <span className="text-sm text-ws-muted">
            Seite {page} von {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= totalPages || loading}
            onClick={() => setPage(page + 1)}
            className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
          >
            Weiter
          </Button>
        </div>
      )}

      <QuestionReportReviewDialog
        questionId={review ? review.queue[review.index] : null}
        position={review ? { index: review.index, total: review.queue.length } : null}
        readOnly={!isOpenTab}
        claimedByOther={reviewClaimedBy}
        onClosed={() => void onReviewClosed()}
        onExit={() => {
          setReview(null)
          void load()
        }}
      />
      <BulkCloseDialog
        open={bulkOpen}
        questionIds={[...selected]}
        onClose={() => setBulkOpen(false)}
        onDone={() => {
          setBulkOpen(false)
          setSelected(new Set())
          onChanged?.()
          void load()
        }}
      />
    </div>
  )
}

/** Fragetext mit einer ruhigen Zeile darunter: Grund, Anzahl, Datum, Bearbeiter */
function ReportCell({
  group: g,
  claimedByOther: other,
  onRestore,
}: {
  group: Group
  claimedByOther: boolean
  onRestore: (questionId: string) => void
}) {
  const id = g.question_id
  return (
    <div className="max-w-3xl whitespace-normal">
      {g.in_trash && id && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge className="border-ws-orange/30 bg-ws-orange/15 text-ws-orange">Frage liegt im Papierkorb</Badge>
          <Button
            variant="outline"
            onClick={() => onRestore(id)}
            className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
          >
            Wiederherstellen
          </Button>
        </div>
      )}
      <p className="line-clamp-2 text-sm font-medium text-ws-text [overflow-wrap:anywhere]" title={g.question_text}>
        {g.question_text}
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-ws-muted">
        {g.reasons.map((r) => (
          <span key={r}>{REPORT_REASON_SHORT[r]} ·</span>
        ))}
        <span className="text-ws-text">
          {g.report_count === 1 ? '1 Meldung' : `${g.report_count} Meldungen`} · seit {formatDate(g.oldest_at)}
        </span>
        {other && (
          <span className="inline-flex items-center text-ws-blue">
            <UserCheck className="mr-1 size-3" aria-hidden />
            {g.handled_by_name ?? 'Jemand'} prüft gerade
          </span>
        )}
        {g.changed_since_report && g.status !== 'korrigiert' && (
          <Badge className="border-ws-orange/30 bg-ws-orange/15 text-ws-orange">Seit der Meldung geändert</Badge>
        )}
      </div>
    </div>
  )
}

function BulkCloseDialog({
  open,
  questionIds,
  onClose,
  onDone,
}: {
  open: boolean
  questionIds: string[]
  onClose: () => void
  onDone: () => void
}) {
  const [sending, setSending] = useState(false)

  async function submit() {
    setSending(true)
    try {
      const res = await fetch('/api/admin/question-reports/bulk-close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question_ids: questionIds, response: REPORT_RESPONSE_TEMPLATES[2] }),
      })
      const body = (await res.json().catch(() => null)) as { error?: string; closed?: number } | null
      if (!res.ok) {
        toast.error(body?.error ?? 'Das hat nicht geklappt. Bitte versuche es erneut.')
        return
      }
      toast.success(`${body?.closed ?? 0} Meldungen als „Nicht übernommen“ geschlossen.`)
      onDone()
    } catch {
      toast.error('Keine Verbindung. Bitte versuche es erneut.')
    } finally {
      setSending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !sending && onClose()}>
      <AlertDialogContent className="border-ws-line bg-ws-surface text-ws-text">
        <AlertDialogHeader>
          <AlertDialogTitle>{questionIds.length} Fragen als „Nicht übernommen“ schließen?</AlertDialogTitle>
          <AlertDialogDescription className="text-ws-muted">
            Die Melder erhalten die Rückmeldung „{REPORT_RESPONSE_TEMPLATES[2]}“ und keine Belohnung. Das lässt sich nicht
            zurücknehmen.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={sending} className="min-h-11 rounded-xl">
            Abbrechen
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              void submit()
            }}
            disabled={sending}
            className="min-h-11 rounded-xl bg-ws-red text-ws-on-accent hover:bg-ws-red-hover"
          >
            {sending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Schließen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
