'use client'

import { useCallback, useEffect, useMemo, useState, Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CopyPlus, GraduationCap, MoreHorizontal, Plus, Ruler } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DuplicateAssessmentDialog } from '@/components/admin/duplicate-assessment-dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { AssessmentFilterBar } from '@/components/admin/assessment-filter-bar'
import { useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import { schoolYearFor } from '@/lib/assessment-category'
import { saveListQuery } from '@/lib/assessment-list-memory'
import {
  FILTER_ALL,
  classOptions,
  defaultFilters,
  departmentOptions,
  filterAssessments,
  filtersFromParams,
  filtersToParams,
  schoolYearOptions,
  subjectOptions,
  type AssessmentFilters,
} from '@/lib/assessment-filter'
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

function AssessmentsPageContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  // Bereichsleiste (PROJ-70): ein Bereich oder „Alle Bereiche“; ohne Leiste bleibt der Arbeitsbereich
  const barScope = useOptionalAdminRole()?.scope
  const scopeQuery = !barScope ? 'scope=workspace' : barScope.current ? `departmentId=${barScope.current}` : ''
  const currentSchoolYear = useMemo(() => schoolYearFor(new Date()), [])
  // Filter stehen in der Adresszeile (bleiben beim Wechsel in die Detailansicht erhalten); die Suche bleibt lokal
  const [query, setQuery] = useState('')
  const filters = useMemo<AssessmentFilters>(
    () => ({ ...filtersFromParams(new URLSearchParams(searchParams.toString()), currentSchoolYear), query }),
    [searchParams, currentSchoolYear, query],
  )
  const [assessments, setAssessments] = useState<AssessmentListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [duplicating, setDuplicating] = useState<{ id: string; title: string } | null>(null)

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

  function changeFilters(next: AssessmentFilters) {
    setQuery(next.query)
    const params = filtersToParams(next, currentSchoolYear, new URLSearchParams(searchParams.toString()))
    const qs = params.toString()
    // Die Suche bleibt lokal: ohne geänderte Adress-Parameter keine Navigation (sonst eine Server-Anfrage pro Tastendruck)
    if (qs === searchParams.toString()) return
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  // Filterzustand für den Zurück-Pfeil der Detailseite merken
  useEffect(() => {
    saveListQuery(filtersToParams(filters, currentSchoolYear, new URLSearchParams()).toString())
  }, [filters, currentSchoolYear])

  const visible = useMemo(() => filterAssessments(assessments, filters), [assessments, filters])
  const filterOptions = useMemo(
    () => ({
      schoolYears: schoolYearOptions(assessments.map((a) => a.schoolYear), currentSchoolYear),
      classes: classOptions(assessments),
      subjects: subjectOptions(assessments),
      departments: departmentOptions(assessments),
      hasUnassignedClass: assessments.some((a) => a.className === null),
      hasUnassignedSubject: assessments.some((a) => a.subjectId === null),
    }),
    [assessments, currentSchoolYear],
  )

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
  const columnCount = showDepartment ? 8 : 7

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
        <AssessmentFilterBar
          filters={filters}
          onChange={changeFilters}
          schoolYears={filterOptions.schoolYears}
          classes={filterOptions.classes}
          subjects={filterOptions.subjects}
          departments={filterOptions.departments}
          hasUnassignedClass={filterOptions.hasUnassignedClass}
          hasUnassignedSubject={filterOptions.hasUnassignedSubject}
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
      ) : (
        <div className="ws-table-scroll ws-table-sticky border border-ws-line rounded-2xl overflow-hidden bg-ws-surface">
          <Table>
            <TableHeader>
              <TableRow className="bg-ws-bg hover:bg-ws-bg border-ws-line">
                <TableHead className="text-ws-muted">Titel</TableHead>
                <TableHead className="text-ws-muted">Status</TableHead>
                {showDepartment && <TableHead className="text-ws-muted">Bereich</TableHead>}
                <TableHead className="text-ws-muted">Erstellt von</TableHead>
                <TableHead className="text-ws-muted">Code</TableHead>
                <TableHead className="text-ws-muted">Teilnehmer</TableHead>
                <TableHead className="text-ws-muted">Erstellt</TableHead>
                <TableHead className="w-12"><span className="sr-only">Aktionen</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={`sk-${i}`} className="border-ws-line">
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                    {showDepartment && <TableCell><Skeleton className="h-6 w-20" /></TableCell>}
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                  </TableRow>
                ))
              ) : visible.length === 0 ? (
                <TableRow className="border-ws-line">
                  <TableCell colSpan={columnCount} className="text-center text-ws-muted py-10">
                    <GraduationCap size={32} className="mx-auto mb-2 text-ws-raised" />
                    <p>
                      {filters.schoolYear !== FILTER_ALL && filters.className === FILTER_ALL && filters.subjectId === FILTER_ALL && filters.status === FILTER_ALL && filters.departmentId === FILTER_ALL && !filters.onlyMine && !filters.query
                        ? `Im Schuljahr ${filters.schoolYear} gibt es noch keine Leistungsnachweise.`
                        : 'Keine Leistungsnachweise passen zu diesen Filtern.'}
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {filters.schoolYear !== FILTER_ALL && (
                        <Button
                          variant="outline"
                          onClick={() => changeFilters({ ...filters, schoolYear: FILTER_ALL })}
                          className="h-11 rounded-xl border-ws-line text-ws-muted hover:text-ws-text"
                        >
                          Alle Schuljahre anzeigen
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        onClick={() => changeFilters(defaultFilters(currentSchoolYear))}
                        className="h-11 rounded-xl border-ws-line text-ws-muted hover:text-ws-text"
                      >
                        Filter zurücksetzen
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                visible.map((a) => (
                  <TableRow key={a.id} className="border-ws-line hover:bg-ws-bg/40">
                    <TableCell className="text-ws-text font-medium">
                      <Link href={`/admin/leistungsnachweise/${a.id}`} className="hover:underline">
                        {a.title}
                      </Link>
                      {a.copiedFromTitle && (
                        <div className="mt-0.5 max-w-xs truncate text-xs font-normal text-ws-muted" title={`Kopie von ${a.copiedFromTitle}`}>
                          Kopie von {a.copiedFromTitle}
                        </div>
                      )}
                      {(a.className || a.subjectName) && (
                        <div className="mt-0.5 text-sm font-normal text-ws-muted">
                          {a.className}
                          {a.className && a.subjectName && ' · '}
                          {a.subjectName && <FachKuerzel code={a.subjectCode} name={a.subjectName} />}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={cn(
                          'text-xs border-0',
                          a.status === 'open' && isJoinEnded(a.status, a.closesAt) ? 'bg-ws-orange/20 text-ws-orange' : STATUS_STYLES[a.status],
                        )}>
                        {a.status === 'open' && isJoinEnded(a.status, a.closesAt) ? 'Beitritt beendet' : STATUS_LABELS[a.status]}
                      </Badge>
                      {isJoinEnded(a.status, a.closesAt) && (
                        <div className="mt-1">
                          <Badge
                            className={cn(
                              'text-xs border-0',
                              a.resultsReleasedAt ? 'bg-ws-green/15 text-ws-green' : 'bg-ws-orange/15 text-ws-orange',
                            )}
                          >
                            {a.resultsReleasedAt ? 'Ergebnisse freigegeben' : 'Ergebnisse nicht freigegeben'}
                          </Badge>
                        </div>
                      )}
                    </TableCell>
                    {/* Text statt Pille: Status und Freigabe sind schon die zwei Pillen der Zeile */}
                    {showDepartment && (
                      <TableCell className="text-sm text-ws-text">{a.departmentName}</TableCell>
                    )}
                    <TableCell className="text-ws-muted text-sm">
                      <span className="block max-w-40 truncate" title={a.createdByName ?? undefined}>{a.createdByName ?? 'Unbekannt'}</span>
                      {a.createdByFormer && <span className="text-ws-faint"> (ehemalig)</span>}
                    </TableCell>
                    <TableCell className="text-ws-text font-mono text-sm">{a.accessCode}</TableCell>
                    <TableCell className="text-ws-text text-sm">
                      {a.submittedCount}/{a.participantCount}
                    </TableCell>
                    <TableCell className="text-ws-text text-sm">
                      {new Date(a.createdAt).toLocaleDateString('de-DE')}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Aktionen für ${a.title}`}
                            className="size-11 rounded-xl text-ws-muted hover:text-ws-text"
                          >
                            <MoreHorizontal className="size-5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-ws-line bg-ws-surface text-ws-text">
                          <DropdownMenuItem
                            onSelect={() => setDuplicating({ id: a.id, title: a.title })}
                            className="min-h-11 cursor-pointer gap-2 focus:bg-ws-raised focus:text-ws-text"
                          >
                            <CopyPlus className="text-ws-muted" />
                            Duplizieren
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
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
