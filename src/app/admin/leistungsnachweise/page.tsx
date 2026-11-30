'use client'

import { useCallback, useEffect, useMemo, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { CopyPlus, GraduationCap, Plus, Ruler } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DuplicateAssessmentDialog } from '@/components/admin/duplicate-assessment-dialog'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { AdminRowActions } from '@/components/admin/admin-row-actions'
import { useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import { schoolYearFor } from '@/lib/assessment-category'
import { saveListQuery } from '@/lib/list-memory'
import {
  FILTER_ALL,
  assessmentFilterDefs,
  assessmentFiltersOf,
  classOptions,
  departmentOptions,
  filterAssessments,
  schoolYearOptions,
  subjectOptions,
} from '@/lib/assessment-filter'
import { useListFilters } from '@/hooks/use-list-filters'
import { isJoinEnded } from '@/lib/graded-assessments'
import { cn } from '@/lib/utils'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminEmptyState, AdminErrorState } from '@/components/admin/admin-states'
import { FachKuerzel } from '@/components/admin/content-meta'

type AssessmentListItem = {
  id: string
  title: string
  examSetName: string | null
  part: number
  status: 'draft' | 'open' | 'closed'
  resultsReleasedAt?: string | null
  accessCode: string
  participantCount: number
  submittedCount: number
  createdAt: string
  closesAt?: string | null
  /** PROJ-79: Titel des Originals, wenn der Nachweis eine Kopie ist */
  copiedFromTitle?: string | null
  /** PROJ-39: Ablage */
  schoolYear: string
  className: string | null
  subjectId: string | null
  subjectName: string | null
  subjectCode?: string | null
  /** PROJ-46: Zielbereich */
  departmentId: string | null
  departmentName: string | null
  departmentCode: string | null
  /** PROJ-46: nur für den Super-Admin befüllt */
  createdBy?: string | null
  createdByName?: string | null
  createdByFormer?: boolean
  createdByMe?: boolean
}

const STATUS_LABELS: Record<AssessmentListItem['status'], string> = {
  draft: 'Entwurf',
  open: 'Offen',
  closed: 'Geschlossen',
}

const STATUS_STYLES: Record<AssessmentListItem['status'], string> = {
  draft: 'bg-ws-line/40 text-ws-muted',
  open: 'bg-ws-green/20 text-ws-green',
  closed: 'bg-ws-line/40 text-ws-muted',
}

const doneStatus = (a: AssessmentListItem) => a.status === 'open' && isJoinEnded(a.status, a.closesAt)

/** Spalten der Liste; am Handy werden daraus Karten */
function assessmentColumns(showDepartment: boolean): AdminListColumn<AssessmentListItem>[] {
  return [
    {
      key: 'title',
      label: 'Titel',
      role: 'title',
      cell: (a) => {
        const department = showDepartment ? a.departmentName : null
        return (
          <>
            <Link
              href={`/admin/leistungsnachweise/${a.id}`}
              title={a.title}
              className="line-clamp-2 break-words rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
            >
              {a.title}
            </Link>
            {(a.className || a.subjectName || department) && (
              <p className="mt-0.5 text-sm font-normal text-ws-muted">
                {a.className}
                {a.className && a.subjectName && ' · '}
                {a.subjectName && <FachKuerzel code={a.subjectCode} name={a.subjectName} />}
                {department && `${a.className || a.subjectName ? ' · ' : ''}${department}`}
              </p>
            )}
            {a.copiedFromTitle && (
              <p className="mt-0.5 line-clamp-1 text-xs font-normal text-ws-muted" title={`Kopie von ${a.copiedFromTitle}`}>
                Kopie von {a.copiedFromTitle}
              </p>
            )}
          </>
        )
      },
    },
    {
      key: 'status',
      label: 'Status',
      role: 'status',
      cell: (a) => (
        <div className="flex flex-wrap items-start gap-1 lg:flex-col">
          <Badge className={cn('whitespace-nowrap border-0 text-xs', doneStatus(a) ? 'bg-ws-orange/20 text-ws-orange' : STATUS_STYLES[a.status])}>
            {doneStatus(a) ? 'Beitritt beendet' : STATUS_LABELS[a.status]}
          </Badge>
          {isJoinEnded(a.status, a.closesAt) && (
            <Badge
              className={cn('whitespace-nowrap border-0 text-xs', a.resultsReleasedAt ? 'bg-ws-green/15 text-ws-green' : 'bg-ws-orange/15 text-ws-orange')}
            >
              {a.resultsReleasedAt ? 'Ergebnisse freigegeben' : 'Ergebnisse nicht freigegeben'}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'code',
      label: 'Code',
      role: 'detail',
      className: 'whitespace-nowrap',
      cell: (a) => <span className="font-mono">{a.accessCode}</span>,
    },
    {
      key: 'submitted',
      label: 'Abgaben',
      role: 'detail',
      className: 'whitespace-nowrap',
      cell: (a) =>
        a.participantCount === 0 ? (
          <span className="text-ws-muted">noch niemand dabei</span>
        ) : (
          `${a.submittedCount} von ${a.participantCount} abgegeben`
        ),
    },
    {
      key: 'created',
      label: 'Erstellt',
      role: 'detail',
      cell: (a) => {
        const by = `${a.createdByName ?? 'Unbekannt'}${a.createdByFormer ? ' (ehemalig)' : ''}`
        return (
          <>
            {new Date(a.createdAt).toLocaleDateString('de-DE')}
            <span className="line-clamp-2 break-words text-ws-muted" title={by}>
              von {by}
            </span>
          </>
        )
      },
    },
  ]
}

function AssessmentsPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // Bereichsleiste (PROJ-70): ein Bereich oder „Alle Bereiche“; ohne Leiste bleibt der Arbeitsbereich
  const barScope = useOptionalAdminRole()?.scope
  const scopeQuery = !barScope ? 'scope=workspace' : barScope.current ? `departmentId=${barScope.current}` : ''
  const currentSchoolYear = useMemo(() => schoolYearFor(new Date()), [])
  const [assessments, setAssessments] = useState<AssessmentListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [duplicating, setDuplicating] = useState<{ id: string; title: string } | null>(null)

  const hasScope = !!barScope
  const defs = useMemo(
    () =>
      assessmentFilterDefs(currentSchoolYear, {
        schoolYears: schoolYearOptions(assessments.map((a) => a.schoolYear), currentSchoolYear),
        classes: classOptions(assessments),
        subjects: subjectOptions(assessments),
        hasUnassignedClass: assessments.some((a) => a.className === null),
        hasUnassignedSubject: assessments.some((a) => a.subjectId === null),
        // Den Bereich wählt der Umschalter oben; nur ohne ihn gibt es hier einen Filter
        departments: hasScope ? [] : departmentOptions(assessments),
      }),
    [assessments, currentSchoolYear, hasScope],
  )
  const listFilters = useListFilters(defs)
  const filters = useMemo(() => assessmentFiltersOf(listFilters.values, listFilters.query), [listFilters.values, listFilters.query])

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      const assessmentsRes = await fetch(`/api/admin/assessments${scopeQuery ? `?${scopeQuery}` : ''}`)
      if (!assessmentsRes.ok) {
        setFailed(true)
        return
      }
      const assessmentsJson = await assessmentsRes.json()
      setAssessments(assessmentsJson.assessments ?? [])
    } catch (err) {
      console.error('[AdminAssessments] load failed:', err)
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [scopeQuery])

  useEffect(() => {
    load()
  }, [load])

  // Filterzustand für den Zurück-Pfeil der Detailseite merken
  useEffect(() => {
    saveListQuery('nachweise', listFilters.filterParams)
  }, [listFilters.filterParams])

  const visible = useMemo(() => filterAssessments(assessments, filters), [assessments, filters])

  // Alte Adressen weiterleiten (PROJ-133): „Neuer Leistungsnachweis“ aus der Schnellsuche und „Als Leistungsnachweis verwenden“
  useEffect(() => {
    const fromSet = searchParams.get('createFromSet')
    if (fromSet) {
      router.replace(`/admin/leistungsnachweise/neu?set=${encodeURIComponent(fromSet)}`)
    } else if (searchParams.get('neu') === '1') {
      router.replace('/admin/leistungsnachweise/neu')
    }
  }, [searchParams, router])

  // Leere Liste: die Hauptaktion steht dann im Leerzustand, nicht doppelt im Seitenkopf
  const showEmpty = !failed && !loading && assessments.length === 0
  // Bereich nur, wenn oben „Alle Bereiche“ gewählt ist (PROJ-135)
  const showDepartment = !!barScope && barScope.current === null
  const columns = useMemo(() => assessmentColumns(showDepartment), [showDepartment])
  // Nur die Vorgabe „laufendes Schuljahr“ wirkt: dann sagt der Leerzustand das
  const onlyYear =
    filters.schoolYear !== FILTER_ALL &&
    [filters.className, filters.subjectId, filters.status, filters.departmentId].every((v) => v === FILTER_ALL) &&
    !filters.onlyMine &&
    !filters.query

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Leistungsnachweise"
        description="Lege benotete Tests für deine Klasse an, denen die Azubis per Code beitreten, und sieh Noten und Auswertung."
        actions={
          showEmpty ? undefined : (
            <>
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/admin/leistungsnachweise/schluessel">
                  <Ruler className="w-4 h-4 mr-2" />
                  Notenschlüssel
                </Link>
              </Button>
              <Button asChild className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent rounded-xl">
                <Link href="/admin/leistungsnachweise/neu">
                  <Plus className="w-4 h-4 mr-2" />
                  Nachweis anlegen
                </Link>
              </Button>
            </>
          )
        }
      />

      {!failed && assessments.length > 0 && (
        <AdminFilterBar
          defs={defs}
          filters={listFilters}
          search={{ placeholder: 'Titel oder Code', label: 'Nachweise nach Titel oder Code suchen' }}
          resultCount={loading ? undefined : visible.length}
          resultNoun={['Nachweis', 'Nachweise']}
        />
      )}

      {failed ? (
        <AdminErrorState message="Die Leistungsnachweise konnten gerade nicht geladen werden." onRetry={load} />
      ) : showEmpty ? (
        <AdminEmptyState
          icon={GraduationCap}
          title="Noch keine Leistungsnachweise"
          description="Lege deinen ersten an — die Klasse tritt danach per Code bei."
          action={
            <Button asChild className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent rounded-xl min-h-11">
              <Link href="/admin/leistungsnachweise/neu">
                <Plus className="w-4 h-4 mr-2" />
                Nachweis anlegen
              </Link>
            </Button>
          }
        />
      ) : !loading && visible.length === 0 ? (
        <AdminFilterEmpty
          onReset={listFilters.reset}
          hint={onlyYear ? `Im Schuljahr ${filters.schoolYear} gibt es noch keine Leistungsnachweise.` : undefined}
          extra={
            filters.schoolYear !== FILTER_ALL && (
              <Button
                variant="outline"
                onClick={() => listFilters.setValue('schoolYear', FILTER_ALL)}
                className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
              >
                Alle Schuljahre anzeigen
              </Button>
            )
          }
        />
      ) : (
        <AdminList
          label="Leistungsnachweise"
          columns={columns}
          rows={visible}
          rowKey={(a) => a.id}
          rowLabel={(a) => a.title}
          loading={loading}
          actions={(a) => (
            <AdminRowActions
              subject={a.title}
              items={[
                {
                  key: 'duplicate',
                  label: 'Duplizieren',
                  icon: <CopyPlus className="text-ws-muted" />,
                  onSelect: () => setDuplicating({ id: a.id, title: a.title }),
                },
              ]}
            />
          )}
        />
      )}

      <DuplicateAssessmentDialog
        open={duplicating !== null}
        onOpenChange={(o) => !o && setDuplicating(null)}
        assessmentId={duplicating?.id ?? ''}
        assessmentTitle={duplicating?.title ?? ''}
        onDuplicated={(newId) => router.push(`/admin/leistungsnachweise/${newId}`)}
      />
    </div>
  )
}

export default function AdminAssessmentsPage() {
  return (
    <Suspense fallback={null}>
      <AssessmentsPageContent />
    </Suspense>
  )
}
