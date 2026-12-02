'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { AlertTriangle, ChevronDown, Download, FolderPlus, FolderTree, MoreHorizontal, Plus } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminSegmented } from '@/components/admin/admin-segmented'
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { ContentTree } from '@/components/admin/content-tree'
import {
  INHALTE_BESCHREIBUNG,
  INHALTE_TITEL,
  InhalteLadeansicht,
} from '@/components/admin/inhalte-ladeansicht'
import { ContentQuestionPanel, QUESTION_FILTERS } from '@/components/admin/content-question-panel'
import { AdminTabs, AdminTabsContent, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'
import { QuestionReportsInbox, type ListRestriction } from '@/components/admin/question-reports-inbox'
import { DifficultQuestions } from '@/components/admin/difficult-questions'
import { TrashList } from '@/components/admin/trash-list'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { searchState, storedSearch, useListFilters } from '@/hooks/use-list-filters'
import { cn } from '@/lib/utils'
import { ContentHistorySheet, type ContentType } from '@/components/admin/content-history-sheet'
import { SubjectFormModal } from '@/components/admin/subject-form-modal'
import { TopicNameDialog } from '@/components/admin/topic-name-dialog'
import { showVersionConflict } from '@/components/admin/content-meta'
import type { AdminSubject } from '@/components/admin/question-form-modal'
import { AddQuestionsDialog, type AddWay } from '@/components/admin/add-questions-dialog'
import { useMeldeFragenAngesehen } from '@/components/admin/use-erste-schritte'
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
import {
  NO_TOPIC,
  countFor,
  resolveSelection,
  totalsFor,
  type TreeSelection,
  type ClassFilter,
  type ContentTree as ContentTreeData,
  type TreeSubject,
  type TreeTopic,
} from '@/lib/content-tree'

const CLASS_OPTIONS = [
  { value: 'all', label: 'Alle' },
  { value: '10', label: '10' },
  { value: '11', label: '11' },
  { value: '12', label: '12' },
] as const

type ClassParam = (typeof CLASS_OPTIONS)[number]['value']

/** Satz der Rückfrage vor dem Ausblenden eines Fachs (E3); zählt alle Stufen. */
function describeHide(subject: TreeSubject): string {
  const questions = countFor(subject.counts, 'all')
  if (questions === 0) return 'Das Fach hat noch keine Fragen.'
  const topics = subject.topics.filter((t) => countFor(t.counts, 'all') > 0).length
  const q = `${questions.toLocaleString('de-DE')} ${questions === 1 ? 'Frage' : 'Fragen'}`
  const t = topics > 0 ? ` in ${topics} ${topics === 1 ? 'Thema' : 'Themen'}` : ''
  return `${q}${t} ${questions === 1 ? 'ist' : 'sind'} dann nicht mehr im Quiz.`
}

const TABS = ['fragen', 'gemeldet', 'schwierig', 'papierkorb'] as const
type Tab = (typeof TABS)[number]

function parseTab(value: string | null): Tab {
  return TABS.includes(value as Tab) ? (value as Tab) : 'fragen'
}

const TRASH_OPTIONS = [
  { value: 'question', label: 'Fragen' },
  { value: 'topic', label: 'Themen' },
  { value: 'subject', label: 'Fächer' },
] as const
type TrashTab = (typeof TRASH_OPTIONS)[number]['value']

/** Zahl an einem Reiter, nur wenn dort etwas liegt */
function TabCount({ value }: { value: number | null }) {
  if (!value) return null
  return (
    <span className="rounded-full bg-ws-raised px-2 py-0.5 text-xs font-medium tabular-nums text-ws-text">{value}</span>
  )
}

/** „LOP“ oder „LOP › Lagerlogistik“ */
function selectionLabel(selection: TreeSelection): string {
  if (selection.kind === 'all') return 'Alle Fächer'
  if (selection.kind === 'subject') return selection.subject.code
  return `${selection.subject.code} › ${selection.kind === 'topic' ? selection.topic.name : 'Ohne Thema'}`
}

/** Zahlen der Auswahl aus dem Baum, für den Kopf der Fragenliste */
function selectionTotals(tree: ContentTreeData, selection: TreeSelection, klasse: ClassFilter) {
  if (selection.kind === 'all') return totalsFor(tree, klasse)
  if (selection.kind === 'topic') return totalsFor(selection.topic, klasse)
  if (selection.kind === 'notopic') {
    return totalsFor({ counts: selection.subject.no_topic, hidden: selection.subject.no_topic_hidden }, klasse)
  }
  return totalsFor(selection.subject, klasse)
}

function parseKlasse(value: string | null): ClassFilter {
  return value === '10' ? 10 : value === '11' ? 11 : value === '12' ? 12 : 'all'
}

type TopicDialog =
  | { mode: 'create'; subject: TreeSubject }
  | { mode: 'rename'; subject: TreeSubject; topic: TreeTopic }

/**
 * Lerninhalte (PROJ-85, PROJ-131): Fächer und Themen als Baum links, rechts die
 * Reiter Fragen · Gemeldet · Schwierig · Papierkorb. Reiter, Auswahl und
 * Stufe stehen in der Adresse. `useSearchParams` braucht eine Suspense-Grenze.
 */
export default function InhaltePage() {
  return (
    <Suspense fallback={<InhalteLadeansicht />}>
      <InhaltePageContent />
    </Suspense>
  )
}

function InhaltePageContent() {
  // PROJ-140: Schritt „Fragen ansehen“ der ersten Schritte
  useMeldeFragenAngesehen()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const subjectParam = searchParams.get('fach')
  const topicParam = searchParams.get('thema')
  const klasse = parseKlasse(searchParams.get('klasse'))
  const tab = parseTab(searchParams.get('reiter'))
  // Suche und Filter des Reiters „Fragen“. Der Suchtext steht im Verlaufseintrag, nie in der Adresse (PROJ-139)
  const questionFilters = useListFilters(QUESTION_FILTERS)
  const { query, setQuery } = questionFilters

  // PROJ-141: Frage aus der Schnellsuche. Sie wird übernommen und aus der Adresse genommen, damit
  // eine zweite Wahl derselben Frage wieder aufklappt (`n` zählt hoch) und Neuladen nichts aufklappt.
  const frageParam = searchParams.get('frage')
  const [fokus, setFokus] = useState<{ id: string; n: number } | null>(null)
  useEffect(() => {
    if (!frageParam) return
    setFokus((alt) => ({ id: frageParam, n: (alt?.n ?? 0) + 1 }))
    const params = new URLSearchParams(window.location.search)
    params.delete('frage')
    const qs = params.toString()
    window.history.replaceState(searchState(storedSearch()), '', qs ? `${pathname}?${qs}` : pathname)
  }, [frageParam, pathname])

  const vergissFokus = useCallback(() => setFokus(null), [])

  const [tree, setTree] = useState<ContentTreeData | null>(null)
  const [failed, setFailed] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [editingSubject, setEditingSubject] = useState<TreeSubject | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [hideTarget, setHideTarget] = useState<TreeSubject | null>(null)
  const [topicDialog, setTopicDialog] = useState<TopicDialog | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ subject: TreeSubject; topic: TreeTopic } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [history, setHistory] = useState<{ type: ContentType; id: string; title: string } | null>(null)
  const [treeOpen, setTreeOpen] = useState(false)
  const [taskCount, setTaskCount] = useState<number | null>(null)
  const [trashCount, setTrashCount] = useState<number | null>(null)
  // Lesezeichen des alten Papierkorbs: `?tab=topic|subject` wählt das Segment (PROJ-131, BUG-2)
  const legacyTrash = searchParams.get('tab')
  const [trashType, setTrashType] = useState<TrashTab>(
    TRASH_OPTIONS.some((o) => o.value === legacyTrash) ? (legacyTrash as TrashTab) : 'question',
  )
  const [newSubjectOpen, setNewSubjectOpen] = useState(false)
  const [addWay, setAddWay] = useState<AddWay | null>(null)
  const [exporting, setExporting] = useState(false)
  const initializedRef = useRef(false)

  const loadTree = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/content-tree')
      if (!res.ok) throw new Error('load failed')
      setTree((await res.json()) as ContentTreeData)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    loadTree()
  }, [loadTree])

  // Zahlen an den Reitern: „Gemeldet“ aus derselben Zählung wie „Zu erledigen“ auf dem Start
  const loadCounts = useCallback(async () => {
    const [tasks, trash] = await Promise.all(
      ['/api/admin/tasks', '/api/admin/trash?type=count'].map((url) =>
        fetch(url, { cache: 'no-store' })
          .then((res) => (res.ok ? res.json() : null))
          .catch(() => null),
      ),
    )
    setTaskCount(typeof tasks?.counts?.openReports === 'number' ? tasks.counts.openReports : null)
    setTrashCount(typeof trash?.count === 'number' ? trash.count : null)
  }, [])

  useEffect(() => {
    loadCounts()
  }, [loadCounts])

  /** Nach Änderungen an Fach oder Thema: Baum neu und die Zeilen der Liste mit den neuen Namen */
  const reloadContent = useCallback(() => {
    setReloadKey((k) => k + 1)
    loadTree()
  }, [loadTree])

  const refreshAll = useCallback(() => {
    loadTree()
    loadCounts()
  }, [loadTree, loadCounts])

  const selection = useMemo(
    () => (tree ? resolveSelection(tree, { subjectId: subjectParam, topicId: topicParam }, klasse) : null),
    [tree, subjectParam, topicParam, klasse],
  )

  const navigate = useCallback(
    (updates: Record<string, string | null>, mode: 'push' | 'replace', keepSearch = true) => {
      const params = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(updates)) {
        if (value == null) params.delete(key)
        else params.set(key, value)
      }
      params.delete('q')
      // PROJ-141: Die aus der Schnellsuche aufgeklappte Frage gehört nur zu Fach und Thema der Ankunft
      params.delete('frage')
      if ('fach' in updates || 'thema' in updates) setFokus(null)
      const qs = params.toString()
      const url = qs ? `${pathname}?${qs}` : pathname
      // Der Suchtext zieht in den neuen Verlaufseintrag mit um
      const state = searchState(keepSearch ? query : '')
      // Nur die Adresse ändern, ohne Server-Rundreise (Next.js gleicht useSearchParams ab).
      // router.replace kostete im Browser je Klick ca. 0,5 s.
      if (mode === 'push') window.history.pushState(state, '', url)
      else window.history.replaceState(state, '', url)
      if (!keepSearch) setQuery('')
    },
    [pathname, searchParams, query, setQuery],
  )

  // Adresse zeigt auf etwas, das es nicht (mehr) gibt: still auf das nächste Vorhandene zurückfallen
  const selectionKey = selection ? JSON.stringify([selection.kind, subjectParam, topicParam]) : null
  useEffect(() => {
    if (!selection || !tree) return
    if (selection.kind === 'all' && selection.reason === 'missing') {
      if (topicParam != null) toast.info('Dieses Thema gibt es nicht mehr. Du siehst jetzt alle Fächer.')
      navigate({ fach: null, thema: null }, 'replace')
    } else if (selection.kind === 'subject' && topicParam != null) {
      navigate({ thema: null }, 'replace')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey])

  // Lesezeichen der alten Fragenliste: `?subject=<Kürzel>` in `fach=<id>` übersetzen, unbekanntes Kürzel verwerfen
  const legacySubject = searchParams.get('subject')
  useEffect(() => {
    if (!tree || legacySubject == null) return
    const code = legacySubject.trim().toLowerCase()
    const match = tree.departments.flatMap((d) => d.subjects).find((s) => s.code.toLowerCase() === code)
    navigate(match && !subjectParam ? { subject: null, fach: match.id, thema: null } : { subject: null }, 'replace')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, legacySubject])

  // Beim ersten Laden das gewählte Fach aufklappen (es bleibt auch danach offen)
  useEffect(() => {
    if (!tree || initializedRef.current) return
    initializedRef.current = true
    if (subjectParam) setExpanded(new Set([`s:${subjectParam}`]))
  }, [tree, subjectParam])

  // Zurück/Vor im Browser: das Fach aus der Adresse klappt wieder auf
  useEffect(() => {
    if (!initializedRef.current || !subjectParam) return
    setExpanded((prev) => (prev.has(`s:${subjectParam}`) ? prev : new Set(prev).add(`s:${subjectParam}`)))
  }, [subjectParam])

  // Link der alten Seite „Fragen aus Material“: öffnet „Fragen hinzufügen“ gleich beim passenden Weg
  const addParam = searchParams.get('hinzufuegen')
  useEffect(() => {
    if (!tree || addParam == null) return
    const way: AddWay | null = addParam === 'material' ? 'material' : addParam === 'tabelle' ? 'table' : addParam === 'schreiben' ? 'write' : null
    if (way) {
      setAddWay(way)
      setAddOpen(true)
    }
    navigate({ hinzufuegen: null }, 'replace')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, addParam])

  const toggleKey = useCallback((key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  function select(subject: TreeSubject | null, topicId: string | null) {
    if (subject) setExpanded((prev) => new Set(prev).add(`s:${subject.id}`))
    setTreeOpen(false)
    navigate({ fach: subject?.id ?? null, thema: topicId }, 'push')
  }

  function changeTab(next: Tab) {
    navigate({ reiter: next === 'fragen' ? null : next }, 'push')
  }

  /** Aus „Schwierig“ und nach dem Hinzufügen: Thema im Baum wählen, Reiter „Fragen“ ohne Suche und Filter zeigen */
  function showInTopic(subjectId: string, topicId: string) {
    setExpanded((prev) => new Set(prev).add(`s:${subjectId}`))
    navigate({ fach: subjectId, thema: topicId, reiter: null, sichtbarkeit: null }, 'push', false)
  }

  function showAll() {
    navigate({ fach: null, thema: null }, 'push')
  }

  function changeKlasse(value: ClassParam) {
    const next = value === 'all' ? null : value
    const nextFilter = parseKlasse(next)
    // Blendet der Filter das gewählte Thema aus, fällt die Auswahl aufs Fach zurück
    let thema = topicParam
    if (tree && subjectParam && topicParam) {
      const sel = resolveSelection(tree, { subjectId: subjectParam, topicId: topicParam }, nextFilter)
      if (sel.kind === 'subject') thema = null
    }
    navigate({ klasse: next, thema }, 'replace')
  }

  /** Ausblenden fragt vorher nach (B41), Einblenden geht sofort. */
  function askToggleSubject(subject: TreeSubject) {
    if (subject.is_active) setHideTarget(subject)
    else toggleSubjectActive(subject)
  }

  async function toggleSubjectActive(subject: TreeSubject) {
    const next = !subject.is_active
    try {
      const res = await fetch(`/api/admin/subjects/${subject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: next, expected_version: subject.version_number }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (showVersionConflict(res, data, () => setHistory({ type: 'subject', id: subject.id, title: subject.name }))) {
          reloadContent()
          return
        }
        toast.error(data?.error ?? 'Status konnte nicht geändert werden.')
        return
      }
      toast.success(
        next ? `${subject.code} ist wieder für Azubis sichtbar.` : `${subject.code} ist für Azubis ausgeblendet.`,
      )
      setHideTarget(null)
      reloadContent()
    } catch {
      toast.error('Netzwerkfehler')
    }
  }

  /** Tabelle (CSV) der Auswahl im Baum, mit derselben Stufe */
  async function exportTable() {
    setExporting(true)
    try {
      const params = new URLSearchParams()
      if (selection && selection.kind !== 'all') params.set('subject', selection.subject.code)
      if (selection?.kind === 'topic') params.set('topic_id', selection.topic.id)
      if (selection?.kind === 'notopic') params.set('missing_topic', 'true')
      if (klasse !== 'all') params.set('class_level', String(klasse))
      const res = await fetch(`/api/admin/questions/export?${params}`)
      if (!res.ok) throw new Error('export failed')
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = `fragen-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Tabelle exportiert')
    } catch {
      toast.error('Export fehlgeschlagen.')
    } finally {
      setExporting(false)
    }
  }

  async function submitTopic(name: string): Promise<string | null> {
    if (!topicDialog) return null
    const isCreate = topicDialog.mode === 'create'
    try {
      const res = await fetch(isCreate ? '/api/admin/topics' : `/api/admin/topics/${topicDialog.topic.id}`, {
        method: isCreate ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isCreate
            ? { subject_id: topicDialog.subject.id, name }
            : { name, expected_version: topicDialog.topic.version_number },
        ),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (!isCreate) {
          const topic = topicDialog.topic
          if (showVersionConflict(res, data, () => setHistory({ type: 'topic', id: topic.id, title: topic.name }))) {
            reloadContent()
            setTopicDialog(null)
            return null
          }
        }
        return data?.error ?? 'Das Thema konnte nicht gespeichert werden.'
      }
      toast.success(isCreate ? 'Thema angelegt' : 'Thema umbenannt')
      if (isCreate && data?.topic?.id) {
        setExpanded((prev) => new Set(prev).add(`s:${topicDialog.subject.id}`))
      }
      reloadContent()
      return null
    } catch {
      return 'Netzwerkfehler. Bitte versuche es erneut.'
    }
  }

  async function confirmDeleteTopic() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/topics/${deleteTarget.topic.id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error ?? 'Das Thema konnte nicht gelöscht werden.')
        loadTree()
      } else {
        toast.success('Thema gelöscht')
        loadCounts()
        // Die eigene Auswahl räumen wir selbst, damit kein „gibt es nicht mehr“-Hinweis erscheint
        if (topicParam === deleteTarget.topic.id) navigate({ thema: null }, 'replace')
        loadTree()
      }
      setDeleteTarget(null)
    } catch {
      toast.error('Netzwerkfehler')
    } finally {
      setDeleting(false)
    }
  }

  const subjectsForForm: AdminSubject[] = useMemo(
    () =>
      (tree?.departments ?? []).flatMap((d) =>
        d.subjects.map((s) => ({ id: s.id, code: s.code, name: s.name, department_name: d.name })),
      ),
    [tree],
  )

  const selectedSubject = selection && selection.kind !== 'all' ? selection.subject : null
  const restriction: ListRestriction | null =
    !selection || selection.kind === 'all'
      ? null
      : {
          subjectId: selection.subject.id,
          topicId: selection.kind === 'topic' ? selection.topic.id : selection.kind === 'notopic' ? NO_TOPIC : undefined,
          label: selectionLabel(selection),
        }
  // PROJ-145: Die Liste wartet nicht auf den Baum, sondern liest die Auswahl vorab aus der Adresse.
  // Passt sie nicht zum Baum, wechselt der Schlüssel und die vorab geladene Liste wird verworfen.
  const listSubjectId = tree ? (selectedSubject?.id ?? null) : subjectParam
  const listTopicId = !tree
    ? subjectParam
      ? topicParam
      : null
    : selection?.kind === 'topic'
      ? selection.topic.id
      : selection?.kind === 'notopic'
        ? NO_TOPIC
        : null
  // Das alte Lesezeichen `?subject=<Kürzel>` lässt sich erst mit dem Baum übersetzen
  const showList = !!selection || (!tree && legacySubject == null)
  const subjectCodes = useMemo(
    () => Object.fromEntries((tree?.departments ?? []).flatMap((d) => d.subjects.map((s) => [s.id, s.code]))),
    [tree],
  )
  const topicIds = useMemo(
    () => new Set((tree?.departments ?? []).flatMap((d) => d.subjects.flatMap((s) => s.topics.map((t) => t.id)))),
    [tree],
  )
  const isEmptyTree = !!tree && tree.departments.every((d) => d.subjects.length === 0)
  const deleteCount = deleteTarget ? countFor(deleteTarget.topic.counts, 'all') : 0

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={INHALTE_TITEL}
        description={INHALTE_BESCHREIBUNG}
        actions={
          <>
            {/* Bei einem leeren Bereich steht die Hauptaktion im Leerzustand */}
            {!isEmptyTree && (
              <Button
                onClick={() => {
                  setAddWay(null)
                  setAddOpen(true)
                }}
                disabled={!tree}
                className="min-h-11 rounded-2xl bg-ws-green text-ws-on-accent hover:bg-ws-green-hover"
              >
                <Plus className="size-5" aria-hidden />
                Fragen hinzufügen
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="size-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
                  aria-label="Weitere Aktionen"
                  disabled={!tree}
                >
                  <MoreHorizontal className="size-5" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="border-ws-line bg-ws-surface text-ws-text">
                <DropdownMenuItem className="min-h-11" onSelect={() => setNewSubjectOpen(true)}>
                  <FolderPlus className="size-4" aria-hidden />
                  Neues Fach …
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-11" onSelect={exportTable} disabled={exporting}>
                  <Download className="size-4" aria-hidden />
                  Alle Fragen als Tabelle herunterladen
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {isEmptyTree ? (
        <AdminEmptyState
          icon={FolderTree}
          title="In diesem Bereich gibt es noch keine Fächer."
          description="Lege zuerst ein Fach an, dann kannst du Themen und Fragen hinzufügen."
          action={
            <Button
              onClick={() => setNewSubjectOpen(true)}
              className="min-h-11 rounded-2xl bg-ws-green text-ws-on-accent hover:bg-ws-green-hover"
            >
              Neues Fach …
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
          <div className="min-w-0">
            {/* Handy: der Baum ist eine einklappbare Leiste über den Fragen */}
            <Button
              variant="outline"
              onClick={() => setTreeOpen((o) => !o)}
              aria-expanded={treeOpen}
              aria-controls="lerninhalte-baum"
              className="min-h-11 w-full justify-between rounded-xl border-ws-line bg-ws-surface text-left text-ws-text hover:bg-ws-raised lg:hidden"
            >
              <span className="min-w-0 truncate">
                Fach und Thema:{' '}
                <span className="font-semibold">{selection ? selectionLabel(selection) : 'Wird geladen …'}</span>
              </span>
              <ChevronDown
                className={cn('size-4 shrink-0 transition-transform duration-200', treeOpen && 'rotate-180')}
                aria-hidden
              />
            </Button>
            <div id="lerninhalte-baum" className={cn('mt-2 lg:mt-0 lg:block', !treeOpen && 'hidden')}>
              {!tree ? (
                failed ? (
                  <AdminErrorState
                    onRetry={() => {
                      setFailed(false)
                      loadTree()
                    }}
                  />
                ) : (
                  <AdminLoadingState variant="list" rows={6} label="Baum wird geladen" />
                )
              ) : (
                <div className="overflow-hidden rounded-2xl border border-ws-line bg-ws-surface">
                  <div className="border-b border-ws-line p-3">
                    <p className="mb-2 text-xs font-medium text-ws-muted">Stufe</p>
                    <AdminSegmented
                      value={(klasse === 'all' ? 'all' : String(klasse)) as ClassParam}
                      onChange={changeKlasse}
                      options={CLASS_OPTIONS}
                      ariaLabel="Stufe"
                    />
                  </div>
                  <div className="max-h-[70vh] overflow-y-auto">
                    <ContentTree
                      tree={tree}
                      klasse={klasse}
                      selected={{
                        subjectId: selectedSubject?.id ?? null,
                        topicId:
                          selection?.kind === 'topic' ? selection.topic.id : selection?.kind === 'notopic' ? NO_TOPIC : null,
                      }}
                      expanded={expanded}
                      onToggle={toggleKey}
                      onSelectAll={() => select(null, null)}
                      onSelectSubject={(s) => select(s, null)}
                      onSelectTopic={(s, topicId) => select(s, topicId)}
                      onEditSubject={setEditingSubject}
                      onToggleSubjectActive={askToggleSubject}
                      onCreateTopic={(subject) => setTopicDialog({ mode: 'create', subject })}
                      onSubjectHistory={(s) => setHistory({ type: 'subject', id: s.id, title: s.name })}
                      onRenameTopic={(subject, topic) => setTopicDialog({ mode: 'rename', subject, topic })}
                      onTopicHistory={(t) => setHistory({ type: 'topic', id: t.id, title: t.name })}
                      onDeleteTopic={(subject, topic) => setDeleteTarget({ subject, topic })}
                    />
                  </div>
                </div>
              )}
              {failed && tree && (
                <p role="alert" className="mt-2 text-sm text-ws-red">
                  Der Baum konnte nicht aktualisiert werden.{' '}
                  <button type="button" className="underline" onClick={loadTree}>
                    Erneut versuchen
                  </button>
                </p>
              )}
            </div>
          </div>

          <AdminTabs value={tab} onValueChange={(v) => changeTab(v as Tab)} className="min-w-0">
            <AdminTabsList>
              <AdminTabsTrigger value="fragen">Fragen</AdminTabsTrigger>
              <AdminTabsTrigger value="gemeldet">
                Gemeldet
                <TabCount value={taskCount} />
              </AdminTabsTrigger>
              <AdminTabsTrigger value="schwierig">Schwierig</AdminTabsTrigger>
              <AdminTabsTrigger value="papierkorb">
                Papierkorb
                <TabCount value={trashCount} />
              </AdminTabsTrigger>
            </AdminTabsList>

            <AdminTabsContent value="fragen" className="mt-4">
              {showList ? (
                <ContentQuestionPanel
                  key={`${listSubjectId ?? 'alle'}:${listTopicId ?? ''}`}
                  subject={selectedSubject ?? (listSubjectId ? { id: listSubjectId } : null)}
                  topic={
                    listTopicId === NO_TOPIC
                      ? NO_TOPIC
                      : selection?.kind === 'topic'
                        ? selection.topic
                        : listTopicId
                          ? { id: listTopicId }
                          : null
                  }
                  klasse={klasse}
                  tree={tree}
                  totals={tree && selection ? selectionTotals(tree, selection, klasse) : null}
                  filters={questionFilters}
                  focusId={fokus?.id ?? null}
                  focusKey={fokus?.n ?? 0}
                  onFocusDone={vergissFokus}
                  reloadKey={reloadKey}
                  onAdd={() => {
                    setAddWay(null)
                    setAddOpen(true)
                  }}
                  subjects={subjectsForForm}
                  onChanged={refreshAll}
                />
              ) : (
                <AdminLoadingState variant="list" rows={5} label="Fragen werden geladen" />
              )}
            </AdminTabsContent>

            <AdminTabsContent value="gemeldet" className="mt-4">
              {tree ? (
                <QuestionReportsInbox restriction={restriction} onShowAll={showAll} onChanged={refreshAll} />
              ) : (
                <AdminLoadingState variant="list" rows={5} />
              )}
            </AdminTabsContent>

            <AdminTabsContent value="schwierig" className="mt-4">
              {tree ? (
                <DifficultQuestions
                  klasse={klasse}
                  restriction={restriction}
                  onShowAll={showAll}
                  onShowInTopic={showInTopic}
                  subjects={subjectsForForm}
                  subjectCodes={subjectCodes}
                  topicIds={topicIds}
                  onChanged={refreshAll}
                />
              ) : (
                <AdminLoadingState variant="list" rows={5} />
              )}
            </AdminTabsContent>

            <AdminTabsContent value="papierkorb" className="mt-4 space-y-3">
              <AdminSegmented value={trashType} onChange={setTrashType} options={TRASH_OPTIONS} ariaLabel="Gelöschte Inhalte" />
              <TrashList
                type={trashType}
                onChanged={() => {
                  setReloadKey((k) => k + 1)
                  refreshAll()
                }}
              />
            </AdminTabsContent>
          </AdminTabs>
        </div>
      )}

      <AddQuestionsDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        initialWay={addWay}
        defaults={{
          subjectId: selectedSubject?.id,
          topicId: selection?.kind === 'topic' ? selection.topic.id : null,
          classLevel: klasse === 'all' ? null : klasse,
        }}
        onDone={({ topicIds }) => {
          setReloadKey((k) => k + 1)
          refreshAll()
          // Der Baum springt auf das Thema, in das die Fragen gekommen sind
          const topicId = topicIds.length === 1 ? topicIds[0] : null
          const owner = topicId ? tree?.departments.flatMap((d) => d.subjects).find((sub) => sub.topics.some((t) => t.id === topicId)) : null
          if (owner && topicId) showInTopic(owner.id, topicId)
        }}
      />

      <SubjectFormModal
        open={newSubjectOpen}
        onOpenChange={setNewSubjectOpen}
        subject={null}
        onSuccess={refreshAll}
      />

      <SubjectFormModal
        open={editingSubject !== null}
        onOpenChange={(o) => !o && setEditingSubject(null)}
        subject={editingSubject}
        onSuccess={reloadContent}
        onOpenHistory={() => {
          if (editingSubject) setHistory({ type: 'subject', id: editingSubject.id, title: editingSubject.name })
        }}
      />

      <AlertDialog open={hideTarget !== null} onOpenChange={(o) => !o && setHideTarget(null)}>
        <AlertDialogContent className="border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>{hideTarget?.code} für Azubis ausblenden?</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              {hideTarget && describeHide(hideTarget)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                if (hideTarget) toggleSubjectActive(hideTarget)
              }}
              className="min-h-11 bg-ws-green text-ws-on-accent hover:bg-ws-green-hover"
            >
              Ausblenden
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TopicNameDialog
        open={topicDialog !== null}
        onOpenChange={(o) => !o && setTopicDialog(null)}
        mode={topicDialog?.mode ?? 'create'}
        subjectName={topicDialog?.subject.name ?? ''}
        initialName={topicDialog?.mode === 'rename' ? topicDialog.topic.name : ''}
        onSubmit={submitTopic}
      />

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && !deleting && setDeleteTarget(null)}>
        <AlertDialogContent className="border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-ws-red" aria-hidden />
              {deleteCount > 0 ? 'Thema kann nicht gelöscht werden' : 'Thema löschen?'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              {deleteCount > 0
                ? `Das Thema „${deleteTarget?.topic.name}“ hat noch ${deleteCount} ${deleteCount === 1 ? 'Frage' : 'Fragen'}. Verschiebe sie zuerst in ein anderes Thema, dann lässt es sich löschen.`
                : `Das Thema „${deleteTarget?.topic.name}“ wandert in den Papierkorb und lässt sich von dort wiederherstellen.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="min-h-11">
              {deleteCount > 0 ? 'Verstanden' : 'Abbrechen'}
            </AlertDialogCancel>
            {deleteCount === 0 && (
              <AlertDialogAction
                disabled={deleting}
                onClick={(e) => {
                  e.preventDefault()
                  confirmDeleteTopic()
                }}
                className="min-h-11 bg-ws-red text-ws-on-accent hover:bg-ws-red-hover"
              >
                Löschen
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {history && (
        <ContentHistorySheet
          open
          onOpenChange={(o) => !o && setHistory(null)}
          contentType={history.type}
          contentId={history.id}
          title={history.title}
          onRestored={reloadContent}
        />
      )}
    </div>
  )
}
