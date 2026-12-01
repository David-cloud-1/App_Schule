'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Loader2, MessagesSquare, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AdminTabs, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'
import { TrashDialog } from '@/components/admin/trash-dialog'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty } from '@/components/admin/liste/admin-list'
import { useAdminRole } from '@/components/admin/admin-role-provider'
import { ForumPostCard } from '@/components/admin/forum-post-card'
import { ForumReportsPanel } from '@/components/admin/forum-reports-panel'
import { refreshForumNavCounts, useForumNavCounts } from '@/components/admin/use-forum-nav-counts'
import { useForumCatalog, type ForumCatalog } from '@/components/admin/use-forum-catalog'
import { useListFilters, type ListFilters } from '@/hooks/use-list-filters'
import { LEHRERZIMMER_HREF } from '@/lib/admin-nav'
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABEL,
  FORUM_SORTS,
  FORUM_SORT_LABEL,
  listQuerySchema,
  type ForumListItem,
  type ForumSort,
} from '@/lib/forum'
import { forumJson, forumRequest } from '@/lib/forum-client'
import type { ListFilterDef } from '@/lib/list-filters'
import { saveListQuery } from '@/lib/list-memory'

const ALL = 'all'
const triggerClass = 'h-11 w-full rounded-xl border-ws-line bg-ws-surface text-ws-text focus:ring-ws-green'
const contentClass = 'border-ws-line bg-ws-surface text-ws-text'
const SEARCH_MAX = 100

const validId = (v: string) => (listQuerySchema.shape.department_id.safeParse(v).success ? v : null)
const flag = (v: string) => (v === '1' || v === 'true' ? '1' : null)

/**
 * Filter (PROJ-139): Kategorie ist der Hauptfilter. Der Bereich bleibt hier ein
 * Filter, weil das Lehrerzimmer nicht am Umschalter hängt.
 */
function forumFilters(catalog: ForumCatalog | null, departmentId: string): readonly ListFilterDef[] {
  const subjects = (catalog?.subjects ?? []).filter((s) => departmentId === ALL || s.department_id === departmentId)
  // Solange die Namen fehlen, ist der Wert nicht „weg“
  const nameOr = (label: string) => (_: string, option: string | undefined) =>
    option ? `${label}: ${option}` : catalog?.subjects.length ? `${label}: nicht mehr vorhanden` : label
  return [
    {
      key: 'category',
      param: 'category',
      label: 'Kategorie',
      neutral: ALL,
      options: [{ value: ALL, label: 'Alle' }, ...FORUM_CATEGORIES.map((c) => ({ value: c, label: FORUM_CATEGORY_LABEL[c] }))],
      parse: (v) => ((FORUM_CATEGORIES as readonly string[]).includes(v) ? v : null),
    },
    {
      key: 'department_id',
      param: 'department_id',
      label: 'Bereich',
      neutral: ALL,
      options: [{ value: ALL, label: 'Alle Bereiche' }, ...(catalog?.departments ?? []).map((d) => ({ value: d.id, label: d.name }))],
      mark: nameOr('Bereich'),
      parse: validId,
    },
    {
      key: 'subject_id',
      param: 'subject_id',
      label: 'Fach',
      neutral: ALL,
      options: [{ value: ALL, label: 'Alle Fächer' }, ...subjects.map((s) => ({ value: s.id, label: s.name }))],
      mark: nameOr('Fach'),
      parse: validId,
    },
    {
      key: 'only_open',
      param: 'only_open',
      label: 'Fragen',
      neutral: ALL,
      options: [
        { value: ALL, label: 'Alle' },
        { value: '1', label: 'Nur offene Fragen' },
      ],
      mark: () => 'Nur offene Fragen',
      parse: flag,
    },
    {
      key: 'mine',
      param: 'mine',
      label: 'Von wem',
      neutral: ALL,
      options: [
        { value: ALL, label: 'Alle' },
        { value: '1', label: 'Meine Beiträge' },
      ],
      mark: () => 'Meine Beiträge',
      parse: flag,
    },
  ]
}
/** Für die Adresse zählen nur Kürzel und Prüfung, nicht die Werte */
const ADDRESS_FILTERS = forumFilters(null, ALL)

/** Übersicht des Lehrerzimmers (PROJ-63): Filter stehen in der Adresszeile, der Suchtext nie. */
export function LehrerzimmerOverview() {
  const pathname = usePathname()
  const listFilters = useListFilters(ADDRESS_FILTERS)
  const { values, searchTerm, paramString, setParams } = listFilters
  const { role } = useAdminRole()
  const isModerator = role === 'admin' || role === 'department_admin'
  const catalog = useForumCatalog()
  const nav = useForumNavCounts(pathname)

  const params = useMemo(() => new URLSearchParams(paramString), [paramString])
  const view = isModerator && params.get('ansicht') === 'gemeldet' ? 'reports' : 'all'
  const sortParam = params.get('sort')
  const sort: ForumSort = FORUM_SORTS.find((s) => s === sortParam) ?? 'activity'
  const q = searchTerm?.trim() ?? ''
  const hasFilters = listFilters.filterParams !== '' || q !== ''
  const ready = searchTerm !== null
  const queryString = useMemo(() => {
    const qs = new URLSearchParams(listFilters.filterParams)
    if (sort !== 'activity') qs.set('sort', sort)
    if (q) qs.set('q', q)
    return qs.toString()
  }, [listFilters.filterParams, sort, q])

  // Für „Zurück“ aus einem Beitrag (A4): nie der Suchtext
  useEffect(() => {
    saveListQuery('lehrerzimmer', paramString)
  }, [paramString])

  const [items, setItems] = useState<ForumListItem[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reportsCount, setReportsCount] = useState<number | null>(null)
  // PROJ-131: gelöschte Beiträge als Fenster hier; die alte Adresse leitet mit ?papierkorb=1 her
  const [trashOpen, setTrashOpen] = useState(false)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('papierkorb') === '1') setTrashOpen(true)
  }, [])
  const requestId = useRef(0)
  const visited = useRef(false)

  const setParam = useCallback(
    (key: string, value: string | null) =>
      setParams((current) => {
        if (value === null) current.delete(key)
        else current.set(key, value)
        return current
      }),
    [setParams],
  )

  const load = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true)
    setFailed(false)
    const res = await forumRequest<{ items: ForumListItem[]; hasMore: boolean }>(
      `/api/admin/lehrerzimmer/posts${queryString ? `?${queryString}` : ''}`,
    )
    if (id !== requestId.current) return // eine neuere Anfrage ist schon unterwegs
    if (!res.ok) {
      setFailed(true)
    } else {
      setItems(res.data.items)
      setHasMore(res.data.hasMore)
    }
    setLoading(false)
  }, [queryString])

  useEffect(() => {
    if (view === 'all' && ready) void load()
  }, [load, view, ready])

  // Der Besuch der Übersicht setzt „neue Beiträge“ in der Seitenleiste zurück
  useEffect(() => {
    if (visited.current || loading || failed || view !== 'all') return
    visited.current = true
    void forumRequest('/api/admin/lehrerzimmer/visit', forumJson('POST')).then(() => refreshForumNavCounts())
  }, [loading, failed, view])

  async function loadMore() {
    setLoadingMore(true)
    const qs = new URLSearchParams(queryString)
    qs.set('offset', String(items.length))
    const res = await forumRequest<{ items: ForumListItem[]; hasMore: boolean }>(`/api/admin/lehrerzimmer/posts?${qs}`)
    setLoadingMore(false)
    if (!res.ok) {
      setFailed(true)
      return
    }
    setItems((prev) => [...prev, ...res.data.items.filter((n) => !prev.some((p) => p.id === n.id))])
    setHasMore(res.data.hasMore)
  }

  // Ein Filter ohne Werte (Katalog nicht geladen) fehlt; ein gesetzter bleibt sichtbar und aufhebbar
  const barDefs = useMemo(
    () => forumFilters(catalog, values.department_id).filter((d) => d.options.length > 1 || values[d.key] !== ALL),
    [catalog, values],
  )
  // Ein anderer Bereich: ein Fach, das nicht dazugehört, fällt weg
  const barFilters: ListFilters = {
    ...listFilters,
    setValue: (key, value) => {
      listFilters.setValue(key, value)
      if (key !== 'department_id' || value === ALL || values.subject_id === ALL) return
      const subject = catalog.subjects.find((s) => s.id === values.subject_id)
      if (subject?.department_id !== value) listFilters.setValue('subject_id', ALL)
    },
  }
  const isEmptyForum = view === 'all' && !loading && !failed && items.length === 0 && !hasFilters
  const reportsLabel = reportsCount ?? nav.reports

  const newPostButton = (
    <Button asChild className="min-h-11 rounded-xl bg-ws-green font-semibold text-ws-on-accent hover:bg-ws-green-hover">
      <Link href={`${LEHRERZIMMER_HREF}/neu`}>
        <Plus className="mr-2 size-4" aria-hidden />
        Neuer Beitrag
      </Link>
    </Button>
  )

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <TrashDialog
        open={trashOpen}
        onOpenChange={setTrashOpen}
        type="forum"
        title="Papierkorb – Lehrerzimmer"
        description="Gelöschte Beiträge und Antworten bleiben 30 Tage und lassen sich wiederherstellen."
        onChanged={() => void load()}
      />
      <AdminPageHeader
        title="Lehrerzimmer"
        description="Tipps, Fragen und Ideen für den Austausch im Kollegium."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => setTrashOpen(true)}
              className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
            >
              <Trash2 className="mr-2 size-4" aria-hidden />
              Papierkorb
            </Button>
            {!isEmptyForum && newPostButton}
          </>
        }
      />

      {isModerator && (
        <AdminTabs value={view} onValueChange={(v) => setParam('ansicht', v === 'reports' ? 'gemeldet' : null)}>
          <AdminTabsList>
            <AdminTabsTrigger value="all">Alle Beiträge</AdminTabsTrigger>
            <AdminTabsTrigger value="reports">
              Gemeldet{reportsLabel > 0 ? ` (${reportsLabel})` : ''}
            </AdminTabsTrigger>
          </AdminTabsList>
        </AdminTabs>
      )}

      {view === 'reports' ? (
        <ForumReportsPanel onCount={setReportsCount} />
      ) : (
        <>
          {!isEmptyForum && (
            <AdminFilterBar
              defs={barDefs}
              filters={barFilters}
              search={{ placeholder: 'Beiträge durchsuchen', label: 'Beiträge durchsuchen', maxLength: SEARCH_MAX }}
              resultCount={loading || failed || hasMore ? undefined : items.length}
              resultNoun={['Beitrag', 'Beiträge']}
              sort={
                <Select value={sort} onValueChange={(v) => setParam('sort', v === 'activity' ? null : v)}>
                  <SelectTrigger className={triggerClass} aria-label="Sortierung"><SelectValue /></SelectTrigger>
                  <SelectContent className={contentClass}>
                    {FORUM_SORTS.map((s) => (
                      <SelectItem key={s} value={s} className="min-h-11">{FORUM_SORT_LABEL[s]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              }
            />
          )}

          {failed ? (
            <AdminErrorState message="Die Beiträge konnten gerade nicht geladen werden." onRetry={load} />
          ) : loading ? (
            <AdminLoadingState variant="list" rows={4} label="Beiträge werden geladen …" />
          ) : isEmptyForum ? (
            <AdminEmptyState
              icon={MessagesSquare}
              title="Noch keine Beiträge"
              description="Teile den ersten Tipp mit dem Kollegium."
              action={newPostButton}
            />
          ) : items.length === 0 ? (
            <AdminFilterEmpty onReset={listFilters.reset} hint="Prüfe bei einer Suche auch die Schreibweise." />
          ) : (
            <>
              <ul className="space-y-3" aria-label="Beiträge">
                {items.map((item) => (
                  <ForumPostCard key={item.id} item={item} subjectCode={catalog.subjects.find((s) => s.id === item.subject_id)?.code} />
                ))}
              </ul>
              {hasMore && (
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    disabled={loadingMore}
                    onClick={loadMore}
                    className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
                  >
                    {loadingMore && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                    Mehr laden
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
