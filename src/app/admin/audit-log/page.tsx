'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Info, Loader2, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { useAdminRole, useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminEmptyState, AdminErrorState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { useListFilters } from '@/hooks/use-list-filters'
import { AUDIT_ACTIONS, auditActionLabel, auditObjectLabel, isAuditAction } from '@/lib/audit-words'
import { parseId, type ListFilterDef } from '@/lib/list-filters'
import { ContentChangesPanel } from '@/components/admin/content-changes-panel'
import { auditChangeLines } from '@/components/admin/audit-details'
import { AdminTabs, AdminTabsContent, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'

type AuditEntry = {
  id: string
  created_at: string
  admin_id: string | null
  admin_name: string | null
  action_type: string
  object_type: string
  object_id: string | null
  object_label: string | null
  details: Record<string, unknown> | null
}

type AuditResponse = {
  entries: AuditEntry[]
  total: number
  page: number
  totalPages: number
}

const PERIODS = [
  { value: '7d', label: 'Letzte 7 Tage' },
  { value: '30d', label: 'Letzte 30 Tage' },
  { value: 'all', label: 'Alle Zeiträume' },
]

const ACTION_OPTIONS = [
  { value: 'all', label: 'Alle Aktionen' },
  ...Object.entries(AUDIT_ACTIONS).map(([value, label]) => ({ value, label })),
]

/** Der Reiter steht in der Adresse, damit Neuladen zu den Filtern passt (PROJ-139) */
const TAB_DEFS: readonly ListFilterDef[] = [
  {
    key: 'tab',
    param: 'reiter',
    label: 'Reiter',
    neutral: 'verwaltung',
    options: [],
    parse: (v) => (v === 'inhalte' ? v : null),
  },
]

/**
 * Filter des Protokolls (PROJ-139): der Zeitraum ist der Hauptfilter, die
 * Aktion der zweite. Die beiden Personen-Filter kommen nur über einen Link
 * (Nutzer-Detailseite) oder einen Klick auf den Namen und stehen als Marke da.
 */
function auditFilterDefs(personLink: boolean, personName: string | null, actorName: string | null): ListFilterDef[] {
  return [
    {
      key: 'period',
      param: 'zeitraum',
      label: 'Zeitraum',
      neutral: 'all',
      // Beim Link von einer Person gilt alles, sonst wirkt der Verlauf leer
      initial: personLink ? 'all' : '30d',
      options: PERIODS,
      mark: (v, label) => label ?? v,
      parse: (v) => (PERIODS.some((p) => p.value === v) ? v : null),
    },
    {
      key: 'action',
      param: 'aktion',
      label: 'Aktion',
      neutral: 'all',
      options: ACTION_OPTIONS,
      parse: (v) => (isAuditAction(v) ? v : null),
    },
    {
      key: 'person',
      param: 'person',
      label: 'Betrifft',
      neutral: '',
      options: [],
      markOnly: true,
      mark: () => (personName ? `Betrifft: ${personName}` : 'Nur eine Person'),
      parse: parseId,
    },
    {
      key: 'actor',
      param: 'wer',
      label: 'Wer',
      neutral: '',
      options: [],
      markOnly: true,
      mark: () => (actorName ? `Nur von ${actorName}` : 'Nur eine handelnde Person'),
      parse: parseId,
    },
  ]
}

type BatchPreview = { batchId: string; affectedCount: number; conflicts: { contentType: string; contentId: string }[] }

function AuditLogPageContent() {
  const { role } = useAdminRole()
  const isSuperAdmin = role === 'admin'
  // Bereichsleiste (PROJ-70): der Super-Admin sieht einen Bereich oder alle
  const scopeDepartment = useOptionalAdminRole()?.scope?.current ?? null
  const [data, setData] = useState<AuditResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  // Namen für die Marken; sie stehen nie in der Adresse
  const [clickedActor, setClickedActor] = useState<{ id: string; name: string } | null>(null)
  const searchParams = useSearchParams()
  const personId = parseId(searchParams?.get('person') ?? '')
  const actorId = parseId(searchParams?.get('wer') ?? '')
  const personName = (personId && data?.entries.find((e) => e.object_id === personId)?.object_label) || null
  const actorName =
    (actorId && clickedActor?.id === actorId && clickedActor.name) ||
    (actorId && data?.entries.find((e) => e.admin_id === actorId)?.admin_name) ||
    null
  const defs = useMemo(() => auditFilterDefs(personId !== null, personName, actorName), [personId, personName, actorName])
  const listFilters = useListFilters(defs)
  const tabs = useListFilters(TAB_DEFS, { search: false })
  const { period, action, person, actor } = listFilters.values

  // Jede Filteränderung springt auf Seite 1
  const filterKey = [period, action, person, actor, scopeDepartment].join('|')
  const [paging, setPaging] = useState({ key: filterKey, page: 1 })
  if (paging.key !== filterKey) setPaging({ key: filterKey, page: 1 })
  const page = paging.key === filterKey ? paging.page : 1
  const setPage = (next: number) => setPaging({ key: filterKey, page: next })
  const [preview, setPreview] = useState<BatchPreview | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [rollingBack, setRollingBack] = useState(false)

  // Nur die Antwort auf die letzte Anfrage zählt
  const latest = useRef(0)
  const load = useCallback(async () => {
    const request = ++latest.current
    setLoading(true)
    setLoadFailed(false)
    try {
      const params = new URLSearchParams()
      params.set('period', period)
      if (action !== 'all') params.set('action_type', action)
      if (person) params.set('object_id', person)
      if (actor) params.set('admin_id', actor)
      if (isSuperAdmin && scopeDepartment) params.set('department_id', scopeDepartment)
      params.set('page', String(page))

      const res = await fetch(`/api/admin/audit-log?${params.toString()}`)
      if (request !== latest.current) return
      if (!res.ok) {
        setLoadFailed(true)
        return
      }
      const json = (await res.json()) as AuditResponse
      if (request === latest.current) setData(json)
    } catch (err) {
      console.error(err)
      if (request === latest.current) setLoadFailed(true)
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [period, action, page, person, actor, isSuperAdmin, scopeDepartment])

  useEffect(() => {
    load()
  }, [load])

  async function openBatchPreview(batchId: string) {
    setPreviewLoading(true)
    try {
      const res = await fetch(`/api/admin/content-history/batches/${batchId}`)
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Vorgang konnte nicht geladen werden.')
        return
      }
      setPreview(json)
    } finally {
      setPreviewLoading(false)
    }
  }

  async function confirmRollback() {
    if (!preview) return
    setRollingBack(true)
    try {
      const res = await fetch(`/api/admin/content-history/batches/${preview.batchId}`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Zurücknehmen fehlgeschlagen.')
      } else {
        toast.success(`${json.restored} Inhalte zurückgenommen${json.skipped ? `, ${json.skipped} übersprungen` : ''}.`)
        setPreview(null)
        load()
      }
    } finally {
      setRollingBack(false)
    }
  }

  const entries = data?.entries ?? []
  const totalPages = data?.totalPages ?? 0
  const total = data?.total ?? 0

  const pageNumbers = useMemo(() => {
    if (totalPages <= 1) return []
    const result: number[] = []
    const maxVisible = 5
    let start = Math.max(1, page - 2)
    const end = Math.min(totalPages, start + maxVisible - 1)
    if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1)
    for (let i = start; i <= end; i++) result.push(i)
    return result
  }, [totalPages, page])

  const columns = auditColumns((id, name) => {
    setClickedActor({ id, name })
    listFilters.setValue('actor', id)
  })
  const batchOf = (e: AuditEntry) => (typeof e.details?.batchId === 'string' ? e.details.batchId : null)
  const canRollBack = isSuperAdmin && entries.some((e) => batchOf(e) !== null)
  // Ganz ohne Einschränkung und trotzdem leer: das Protokoll hat noch keine Einträge
  const nothingYet = !loading && total === 0 && period === 'all' && action === 'all' && !person && !actor

  const auditLogBody = (
    <>
      {!loadFailed && !nothingYet && (
        <AdminFilterBar
          defs={defs}
          filters={listFilters}
          resultCount={loading ? undefined : total}
        />
      )}

      {loadFailed ? (
        <AdminErrorState message="Das Änderungsprotokoll konnte gerade nicht geladen werden." onRetry={load} />
      ) : nothingYet ? (
        <AdminEmptyState icon={Info} title="Das Änderungsprotokoll füllt sich nach der ersten Admin-Aktion." />
      ) : !loading && entries.length === 0 ? (
        <AdminFilterEmpty
          onReset={listFilters.reset}
          extra={
            period !== 'all' && (
              <Button
                variant="outline"
                onClick={() => listFilters.setValue('period', 'all')}
                className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
              >
                Alle Zeiträume anzeigen
              </Button>
            )
          }
        />
      ) : (
        <AdminList
          label="Änderungsprotokoll"
          columns={columns}
          rows={entries}
          rowKey={(e) => e.id}
          rowLabel={(e) => auditActionLabel(e.action_type)}
          loading={loading}
          loadingRows={6}
          actions={
            canRollBack
              ? (e) => {
                  const batchId = batchOf(e)
                  return (
                    batchId && (
                      <Button
                        variant="outline"
                        disabled={previewLoading}
                        onClick={() => openBatchPreview(batchId)}
                        className="min-h-11 gap-1.5 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
                      >
                        <Undo2 className="size-3.5" aria-hidden />
                        Zurücknehmen
                      </Button>
                    )
                  )
                }
              : undefined
          }
        />
      )}

      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  if (page > 1) setPage(page - 1)
                }}
                className={page === 1 ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>
            {pageNumbers.map((n) => (
              <PaginationItem key={n}>
                <PaginationLink
                  href="#"
                  isActive={n === page}
                  onClick={(e) => {
                    e.preventDefault()
                    setPage(n)
                  }}
                >
                  {n}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  if (page < totalPages) setPage(page + 1)
                }}
                className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <AlertDialog open={preview !== null} onOpenChange={(v) => !v && setPreview(null)}>
        <AlertDialogContent className="bg-ws-surface border-ws-line text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Vorgang zurücknehmen?</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted space-y-2">
              <span className="block">
                {preview?.affectedCount} betroffene Inhalte werden auf den Stand vor diesem Vorgang zurückgesetzt.
              </span>
              {preview && preview.conflicts.length > 0 && (
                <span className="block text-ws-orange">
                  {preview.conflicts.length} davon wurden seither von jemand anderem weiter bearbeitet und werden
                  dabei übersprungen, statt überschrieben zu werden.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rollingBack}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                confirmRollback()
              }}
              disabled={rollingBack}
              className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent"
            >
              {rollingBack && <Loader2 className="size-4 mr-2 animate-spin" />}
              Zurücknehmen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Änderungsprotokoll" description={loading && total === 0 ? 'Wird geladen …' : `${total} ${total === 1 ? 'Eintrag' : 'Einträge'}`} />

      {isSuperAdmin ? (
        <AdminTabs value={tabs.values.tab} onValueChange={(v) => tabs.setValue('tab', v)}>
          <AdminTabsList>
            <AdminTabsTrigger value="verwaltung">Verwaltung</AdminTabsTrigger>
            <AdminTabsTrigger value="inhalte">Inhalte &amp; Personen</AdminTabsTrigger>
          </AdminTabsList>
          <AdminTabsContent value="inhalte" className="mt-4">
            <ContentChangesPanel />
          </AdminTabsContent>
          <AdminTabsContent value="verwaltung" className="mt-4 space-y-6">
            {auditLogBody}
          </AdminTabsContent>
        </AdminTabs>
      ) : (
        auditLogBody
      )}

    </div>
  )
}

export default function AdminAuditLogPage() {
  return (
    <Suspense fallback={null}>
      <AuditLogPageContent />
    </Suspense>
  )
}

/** Spalten des Protokolls (PROJ-139); in der Karte steht die Aktion oben */
function auditColumns(onActor: (id: string, name: string) => void): AdminListColumn<AuditEntry>[] {
  return [
    { key: 'time', label: 'Zeit', role: 'detail', cell: (e) => formatDateTime(e.created_at) },
    {
      key: 'who',
      label: 'Wer',
      role: 'detail',
      cell: (e) => {
        const id = e.admin_id
        // Ohne Konto: automatische Einträge tragen trotzdem einen Namen
        if (!id) return e.admin_name ?? 'Gelöschtes Konto'
        const name = e.admin_name ?? id.slice(0, 8)
        return (
          <button
            type="button"
            className="min-h-11 break-words rounded text-left underline underline-offset-2 hover:text-ws-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
            title="Nur Einträge dieser Person zeigen"
            onClick={() => onActor(id, name)}
          >
            {name}
          </button>
        )
      },
    },
    {
      key: 'action',
      label: 'Aktion',
      role: 'title',
      cell: (e) => <span title={e.action_type}>{auditActionLabel(e.action_type)}</span>,
    },
    {
      key: 'object',
      label: 'Objekt',
      role: 'detail',
      cell: (e) => {
        const name = e.object_label ?? e.object_id ?? '—'
        return (
          <>
            <span className="line-clamp-2 max-w-[18rem] [overflow-wrap:anywhere]" title={name}>
              {name}
            </span>
            <span className="block text-ws-muted" title={e.object_type}>
              {auditObjectLabel(e.object_type)}
            </span>
          </>
        )
      },
    },
    { key: 'change', label: 'Änderung (alt → neu)', role: 'detail', cell: (e) => <AuditChangeCell details={e.details} /> },
  ]
}

function AuditChangeCell({ details }: { details: Record<string, unknown> | null }) {
  const lines = auditChangeLines(details)
  if (lines.length === 0) return <span className="text-ws-faint">—</span>
  return (
    <ul className="max-w-[24rem] space-y-1 [overflow-wrap:anywhere]">
      {lines.map((l, i) => (
        <li key={`${l.label}-${i}`} className="text-ws-text">
          <span className="text-ws-muted">{l.label}: </span>
          {l.alt !== null && (
            <>
              <span className="text-ws-red line-through decoration-ws-red/60">{l.alt}</span>
              <span className="text-ws-muted"> → </span>
            </>
          )}
          <span className="text-ws-green">{l.neu}</span>
        </li>
      ))}
    </ul>
  )
}

function formatDateTime(value: string): string {
  try {
    return new Date(value).toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return value
  }
}
