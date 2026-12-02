'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { GIBT_ES_NICHT_MEHR } from '@/lib/schnellsuche'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  FileUp,
  GraduationCap,
  History,
  Pencil,
  Loader2,
  Plus,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { useClassLevelOptions, useExamParts } from '@/components/department-provider'
import { examPartLabel, examPartSubjectCodes, findExamPart, type ExamPart } from '@/lib/exam-parts'
import { useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { BEGRIFFE } from '@/lib/begriffe'
import { toast } from 'sonner'
import { AdminEmptyState } from '@/components/admin/admin-states'
import { ContentHistorySheet } from '@/components/admin/content-history-sheet'
import { AdminRowActions } from '@/components/admin/admin-row-actions'
import { TrashDialog } from '@/components/admin/trash-dialog'
import { DepartmentTag, LastChangedLine, showVersionConflict, useEmptyScopeText } from '@/components/admin/content-meta'
import { TargetDepartmentField, useTargetDepartment } from '@/components/admin/target-department-field'

type ExamSet = {
  id: string
  name: string
  part: number
  question_ids: string[]
  is_active: boolean
  created_at: string
  duration_minutes: number | null
  /** PROJ-70 */
  version_number?: number
  department_name?: string | null
  department_code?: string | null
  departments?: { name: string; code: string } | null
  last_changed_by?: string | null
  last_changed_at?: string | null
  department_id?: string | null
}

type Question = {
  id: string
  question_text: string
  type: string
  difficulty: string
  class_level: number | null
  topics: { name: string } | null
  question_subjects: { subject_id: string }[]
}

type PickerSort = 'newest' | 'class' | 'subject' | 'topic' | 'difficulty' | 'text'

const PICKER_SORT_LABELS: Record<PickerSort, string> = {
  newest: 'Neueste zuerst',
  class: 'Stufe',
  subject: 'Fach',
  topic: 'Thema',
  difficulty: 'Schwierigkeit',
  text: 'Fragetext A–Z',
}
const DIFFICULTY_ORDER: Record<string, number> = { leicht: 0, mittel: 1, schwer: 2 }

type ExtractedQuestion = {
  question_text: string
  options: string[]
  correct_index: number | null
  needs_review: boolean
  fach_code: string | null
}

type PreviewQuestion = ExtractedQuestion & { _key: string }

interface Props {
  initialSets: ExamSet[]
  questions: Question[]
  /** Prüfungsaufbau je Bereich (PROJ-70): Teile richten sich nach dem Zielbereich */
  examPartsByDepartment?: Record<string, ExamPart[]>
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E']

type ImportStep = 'configure' | 'extracting' | 'preview' | 'importing'

export function ExamSetsClient({ initialSets, questions, examPartsByDepartment }: Props) {
  // Prüfungsaufbau (PROJ-22): Teile, zugehörige Fächer, Beschriftung. Er folgt dem
  // Bereich des Sets bzw. dem Zielbereich (PROJ-70), nicht dem eigenen Bereich.
  const ownExamParts = useExamParts()
  const adminRole = useOptionalAdminRole()
  const scopeCurrent = adminRole?.scope?.current ?? ''
  // PROJ-127: „Aus Datei importieren“ ruft die bezahlte KI auf → nur Super-Admin
  const canImportFromFile = adminRole?.isSuperAdmin ?? false
  const partsFor = (departmentId?: string | null): ExamPart[] =>
    (departmentId && examPartsByDepartment?.[departmentId]) || ownExamParts
  const classLevelOptions = useClassLevelOptions()
  const partLabel = (n: number, parts: ExamPart[] = ownExamParts) => {
    const part = findExamPart(parts, n)
    const codes = part ? examPartSubjectCodes(part).replace(/ \/ /g, '/') : ''
    return codes && part && part.shortLabel !== codes ? `${examPartLabel(part)} (${codes})` : examPartLabel(part, n)
  }
  const [sets, setSets] = useState(initialSets)
  const [historyTarget, setHistoryTarget] = useState<ExamSet | null>(null)
  // PROJ-131: Gelöschte Übungsprüfungen liegen hier; die alte Adresse leitet mit ?papierkorb=1 her
  const [trashOpen, setTrashOpen] = useState(false)
  const restoredRef = useRef(false)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('papierkorb') === '1') setTrashOpen(true)
  }, [])
  const emptyScopeText = useEmptyScopeText('Übungsprüfungen')
  // PROJ-141: „an dieser Stelle“ aus der Schnellsuche — aufklappen und ins Bild holen
  const focusSet = useSearchParams()?.get('set') ?? null
  useEffect(() => {
    if (!focusSet) return
    if (!initialSets.some((x) => x.id === focusSet)) {
      toast.info(GIBT_ES_NICHT_MEHR, { id: 'set-fehlt' })
      return
    }
    setExpandedSet(focusSet)
    document.getElementById(`set-${focusSet}`)?.scrollIntoView?.({ block: 'center' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSet])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)
  // Je Dialog beim Öffnen festgehalten (PROJ-130)
  const createTarget = useTargetDepartment(showCreateModal)
  const importTarget = useTargetDepartment(showImportDialog)
  const [expandedSet, setExpandedSet] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Create modal state
  const [newName, setNewName] = useState('')
  const [newPart, setNewPart] = useState<number | null>(null)
  const [newDuration, setNewDuration] = useState<string>('')
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [newScope, setNewScope] = useState<string | undefined>(undefined)
  const activeDepartment = editingId
    ? (sets.find((x) => x.id === editingId)?.department_id ?? '')
    : createTarget.departmentId || scopeCurrent
  const examParts = partsFor(activeDepartment)
  // Der Import-Dialog hat seinen eigenen Bereich und damit eigene Prüfungsteile
  const importParts = partsFor(importTarget.departmentId)
  const importPartNumbers = importParts.map((p) => p.partNumber)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [pickerSearch, setPickerSearch] = useState('')
  const [pickerClass, setPickerClass] = useState('all')
  const [pickerSubject, setPickerSubject] = useState('all')
  const [pickerTopic, setPickerTopic] = useState('all')
  const [pickerSort, setPickerSort] = useState<PickerSort>('newest')

  // Import flow state
  const [importStep, setImportStep] = useState<ImportStep>('configure')
  const [importName, setImportName] = useState('')
  const [importPart, setImportPart] = useState<number | null>(null)
  const [importDuration, setImportDuration] = useState<string>('')
  const [importFile, setImportFile] = useState<File | null>(null)
  const [previewQuestions, setPreviewQuestions] = useState<PreviewQuestion[]>([])
  const [importError, setImportError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function getQuestionsForPart(part: number) {
    const allowedSubjectIds = findExamPart(examParts, part)?.subjects.map((s) => s.id) ?? []
    return questions.filter((q) =>
      q.question_subjects.some((qs) => allowedSubjectIds.includes(qs.subject_id))
    )
  }

  function subjectCodeOf(q: Question) {
    const allSubjects = examParts.flatMap((p) => p.subjects)
    return q.question_subjects
      .map((qs) => allSubjects.find((s) => s.id === qs.subject_id)?.code)
      .filter(Boolean)
      .join('/')
  }

  function resetPickerFilters() {
    setPickerSearch('')
    setPickerClass('all')
    setPickerSubject('all')
    setPickerTopic('all')
    setPickerSort('newest')
  }

  // Themen, die zur gewählten Klasse und zum gewählten Fach tatsächlich Fragen haben
  function getTopicOptions(part: number) {
    const allSubjects = examParts.flatMap((p) => p.subjects)
    const subjectId = pickerSubject !== 'all' ? allSubjects.find((s) => s.code === pickerSubject)?.id : null
    const names = getQuestionsForPart(part)
      .filter((q) => pickerClass === 'all' || String(q.class_level ?? '') === pickerClass)
      .filter((q) => !subjectId || q.question_subjects.some((qs) => qs.subject_id === subjectId))
      .map((q) => q.topics?.name)
      .filter((n): n is string => !!n)
    return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'de'))
  }

  // Filtered + sorted view of the picker; the base order from the server is
  // newest-first, and Array.sort is stable, so ties keep that order.
  function getPickerQuestions(part: number) {
    const base = getQuestionsForPart(part)
    const needle = pickerSearch.trim().toLowerCase()
    const allSubjects = examParts.flatMap((p) => p.subjects)
    const list = base.filter((q) => {
      if (needle && !q.question_text.toLowerCase().includes(needle) && !(q.topics?.name ?? '').toLowerCase().includes(needle)) return false
      if (pickerClass !== 'all' && String(q.class_level ?? '') !== pickerClass) return false
      if (pickerSubject !== 'all') {
        const subjectId = allSubjects.find((s) => s.code === pickerSubject)?.id
        if (!q.question_subjects.some((qs) => qs.subject_id === subjectId)) return false
      }
      if (pickerTopic !== 'all' && (q.topics?.name ?? '') !== pickerTopic) return false
      return true
    })
    const byText = (a: string, b: string) => a.localeCompare(b, 'de')
    if (pickerSort === 'class') list.sort((a, b) => (a.class_level ?? 99) - (b.class_level ?? 99))
    else if (pickerSort === 'subject') list.sort((a, b) => byText(subjectCodeOf(a), subjectCodeOf(b)))
    else if (pickerSort === 'topic') list.sort((a, b) => byText(a.topics?.name ?? '\uffff', b.topics?.name ?? '\uffff'))
    else if (pickerSort === 'difficulty') list.sort((a, b) => (DIFFICULTY_ORDER[a.difficulty] ?? 9) - (DIFFICULTY_ORDER[b.difficulty] ?? 9))
    else if (pickerSort === 'text') list.sort((a, b) => byText(a.question_text, b.question_text))
    return list
  }

  async function handleToggleActive(set: ExamSet) {
    setTogglingId(set.id)
    try {
      const res = await fetch(`/api/admin/exam-sets/${set.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !set.is_active, expected_version: set.version_number }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (showVersionConflict(res, data, () => setHistoryTarget(set))) {
          window.location.reload()
          return
        }
      }
      if (res.ok) {
        // Multiple sets can be active per part — only flip the toggled one.
        setSets((prev) => prev.map((s) => (s.id === set.id ? { ...s, is_active: !set.is_active } : s)))
        toast.success(set.is_active ? 'Für Azubis zurückgezogen' : 'Für Azubis freigegeben')
      } else {
        toast.error('Der Status konnte nicht geändert werden.')
      }
    } finally {
      setTogglingId(null)
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/exam-sets/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setSets((prev) => prev.filter((s) => s.id !== id))
        toast.success('Übungsprüfung gelöscht')
      } else {
        toast.error('Die Übungsprüfung konnte nicht gelöscht werden.')
      }
    } finally {
      setDeletingId(null)
    }
  }

  function openCreate() {
    setEditingId(null)
    setNewScope(undefined)
    setNewName('')
    setNewPart(null)
    setNewDuration('')
    setSelectedQuestionIds(new Set())
    setCreateError(null)
    resetPickerFilters()
    setShowCreateModal(true)
  }

  function openEdit(set: ExamSet) {
    setEditingId(set.id)
    setNewName(set.name)
    setNewPart(set.part)
    setNewDuration(set.duration_minutes != null ? String(set.duration_minutes) : '')
    setSelectedQuestionIds(new Set(set.question_ids))
    setCreateError(null)
    resetPickerFilters()
    setShowCreateModal(true)
  }

  async function handleSave() {
    if (!editingId) return handleCreate()
    if (!newName.trim() || selectedQuestionIds.size === 0) {
      setCreateError('Bitte Name und mindestens eine Frage auswählen.')
      return
    }
    setIsCreating(true)
    setCreateError(null)
    try {
      const durationVal = newDuration.trim() ? parseInt(newDuration.trim(), 10) : null
      const res = await fetch(`/api/admin/exam-sets/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          question_ids: Array.from(selectedQuestionIds),
          duration_minutes: durationVal && durationVal > 0 ? durationVal : null,
          expected_version: sets.find((x) => x.id === editingId)?.version_number,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        const editedSet = sets.find((x) => x.id === editingId)
        if (showVersionConflict(res, data, editedSet ? () => setHistoryTarget(editedSet) : undefined)) {
          setShowCreateModal(false)
          setEditingId(null)
          window.location.reload()
          return
        }
        setCreateError(data.error ?? 'Fehler beim Speichern.')
        return
      }
      const { set } = await res.json()
      setSets((prev) => prev.map((s) => (s.id === editingId ? { ...s, ...set } : s)))
      toast.success('Übungsprüfung gespeichert')
      setShowCreateModal(false)
      setEditingId(null)
    } catch {
      setCreateError('Netzwerkfehler.')
    } finally {
      setIsCreating(false)
    }
  }

  async function handleCreate() {
    if (!newName.trim() || !newPart || selectedQuestionIds.size === 0) {
      setCreateError('Bitte Name, Teil und mindestens eine Frage auswählen.')
      return
    }
    if (createTarget.needsTarget && !createTarget.departmentId) {
      setCreateError('Bitte wähle den Bereich, in dem die Übungsprüfung angelegt wird.')
      return
    }
    setIsCreating(true)
    setCreateError(null)
    try {
      const durationVal = newDuration.trim() ? parseInt(newDuration.trim(), 10) : null
      const res = await fetch('/api/admin/exam-sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          part: newPart,
          question_ids: Array.from(selectedQuestionIds),
          is_active: false,
          ...(createTarget.departmentId ? { department_id: createTarget.departmentId } : {}),
          ...(durationVal && durationVal > 0 ? { duration_minutes: durationVal } : {}),
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        setCreateError(data.error ?? 'Fehler beim Erstellen.')
        return
      }
      const { set } = await res.json()
      setSets((prev) => [set, ...prev])
      toast.success('Übungsprüfung erstellt')
      setShowCreateModal(false)
      setNewName('')
      setNewPart(null)
      setNewDuration('')
      setSelectedQuestionIds(new Set())
    } catch {
      setCreateError('Netzwerkfehler.')
    } finally {
      setIsCreating(false)
    }
  }

  function resetImportDialog() {
    setImportStep('configure')
    setImportName('')
    setImportPart(null)
    setImportDuration('')
    setImportFile(null)
    setPreviewQuestions([])
    setImportError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleExtract() {
    if (!importFile || !importPart || !importName.trim()) {
      setImportError('Bitte Name, Teil und Datei angeben.')
      return
    }
    if (importTarget.needsTarget && !importTarget.departmentId) {
      setImportError('Bitte wähle, in welchem Bereich die Übungsprüfung angelegt wird.')
      return
    }
    setImportError(null)
    setImportStep('extracting')

    try {
      const fd = new FormData()
      fd.append('file', importFile)
      if (importTarget.departmentId) fd.append('department_id', importTarget.departmentId)
      const res = await fetch('/api/admin/exam-sets/extract', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        setImportStep('configure')
        setImportError(data.error ?? 'Extraktion fehlgeschlagen.')
        return
      }
      const questions: PreviewQuestion[] = (data.questions as ExtractedQuestion[]).map((q, i) => ({
        ...q,
        _key: String(i),
      }))
      setPreviewQuestions(questions)
      setImportStep('preview')
    } catch {
      setImportStep('configure')
      setImportError('Netzwerkfehler beim Extrahieren.')
    }
  }

  async function handleImportConfirm() {
    if (previewQuestions.length === 0) return
    setImportStep('importing')
    setImportError(null)

    try {
      const importDurationVal = importDuration.trim() ? parseInt(importDuration.trim(), 10) : null
      const res = await fetch('/api/admin/exam-sets/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: importName.trim(),
          part: importPart,
          ...(importTarget.departmentId ? { department_id: importTarget.departmentId } : {}),
          questions: previewQuestions.map(({ _key: _k, ...q }) => q),
          ...(importDurationVal && importDurationVal > 0 ? { duration_minutes: importDurationVal } : {}),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setImportStep('preview')
        setImportError(data.error ?? 'Import fehlgeschlagen.')
        return
      }
      setSets((prev) => [data.set, ...prev])
      toast.success('Übungsprüfung importiert')
      setShowImportDialog(false)
      resetImportDialog()
    } catch {
      setImportStep('preview')
      setImportError('Netzwerkfehler beim Importieren.')
    }
  }

  function removePreviewQuestion(key: string) {
    setPreviewQuestions((prev) => prev.filter((q) => q._key !== key))
  }

  function setCorrectIndex(key: string, index: number) {
    setPreviewQuestions((prev) =>
      prev.map((q) =>
        q._key === key ? { ...q, correct_index: index, needs_review: false } : q
      )
    )
  }

  const needsReviewCount = previewQuestions.filter((q) => q.needs_review).length

  return (
    <div>
      <TrashDialog
        open={trashOpen}
        onOpenChange={(o) => {
          setTrashOpen(o)
          // Die Liste kommt vom Server: nach einer Wiederherstellung neu laden
          if (!o && restoredRef.current) window.location.replace('/admin/exam-sets')
        }}
        type="exam_question_set"
        title="Papierkorb – Übungsprüfungen"
        description="Gelöschte Übungsprüfungen wiederherstellen."
        onChanged={() => {
          restoredRef.current = true
        }}
      />
      <div className="mb-6">
        <AdminPageHeader
          title={BEGRIFFE.uebungspruefungen}
          description="Frei und ohne Note. Azubis üben damit für die Abschlussprüfung."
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
              {canImportFromFile && (
                <Button
                  onClick={() => { resetImportDialog(); setShowImportDialog(true) }}
                  variant="outline"
                  className="rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text font-semibold"
                >
                  <FileUp size={16} className="mr-2" />
                  Aus Datei importieren
                </Button>
              )}
              {sets.length > 0 && (
                <Button
                  onClick={openCreate}
                  className="rounded-xl bg-ws-green hover:bg-ws-green-hover text-ws-on-accent font-semibold"
                >
                  <Plus size={16} className="mr-2" />
                  Neue Übungsprüfung
                </Button>
              )}
            </>
          }
        />
        {/* F5: ohne freigegebene Übungsprüfung sehen Azubis nichts */}
        {sets.length > 0 && !sets.some((s) => s.is_active) && (
          <p role="status" className="mt-4 rounded-xl border border-ws-orange/30 bg-ws-orange/15 px-4 py-3 text-sm text-ws-orange">
            Im Moment ist keine Übungsprüfung für Azubis sichtbar. Sie sehen deshalb unter „Übungsprüfung“ nichts. Wähle
            „Für Azubis freigeben“, damit sie üben können.
          </p>
        )}
      </div>

      {sets.length === 0 ? (
        <AdminEmptyState
          icon={Shield}
          title="Noch keine Übungsprüfungen"
          description={`${emptyScopeText} Stelle Fragen zusammen, mit denen sich die Azubis auf die Prüfung vorbereiten.`}
          action={
            <Button
              onClick={openCreate}
              className="min-h-11 rounded-xl bg-ws-green hover:bg-ws-green-hover text-ws-on-accent font-semibold"
            >
              <Plus size={16} className="mr-2" />
              Neue Übungsprüfung
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {sets.map((set) => (
            <div key={set.id} id={`set-${set.id}`} className="bg-ws-surface border border-ws-line rounded-2xl overflow-hidden">
              {/* Auf schmalen Bildschirmen rutschen die Aktionen unter den Namen */}
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  aria-expanded={expandedSet === set.id}
                  className="flex min-h-11 min-w-[14rem] flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
                  onClick={() => setExpandedSet(expandedSet === set.id ? null : set.id)}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ws-text text-sm">{set.name}</span>
                      {set.is_active && (
                        <Badge className="text-xs bg-ws-green/20 text-ws-green border-0">Für Azubis sichtbar</Badge>
                      )}
                      {!set.is_active && (
                        <Badge className="text-xs bg-ws-line/40 text-ws-muted border-0">Nicht sichtbar</Badge>
                      )}
                      <DepartmentTag
                        name={set.department_name ?? set.departments?.name}
                        code={set.department_code ?? set.departments?.code}
                      />
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-xs text-ws-muted">{partLabel(set.part, partsFor(set.department_id))}</span>
                      <span className="text-xs text-ws-muted">· {set.question_ids.length} Fragen</span>
                      {set.duration_minutes != null && (
                        <span className="text-xs text-ws-muted">· {set.duration_minutes} Min.</span>
                      )}
                      <LastChangedLine by={set.last_changed_by} at={set.last_changed_at} />
                    </div>
                  </div>
                  {expandedSet === set.id ? <ChevronUp size={16} className="text-ws-muted ml-auto" /> : <ChevronDown size={16} className="text-ws-muted ml-auto" />}
                </button>

                <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                  <Link href={`/admin/leistungsnachweise/neu?set=${set.id}`}>
                    <Button
                      variant="outline"
                      className="min-h-11 rounded-xl border-ws-line px-3 text-ws-text hover:bg-ws-raised"
                    >
                      <GraduationCap size={14} className="mr-1" />
                      Als Leistungsnachweis verwenden
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    onClick={() => handleToggleActive(set)}
                    disabled={togglingId === set.id}
                    className="min-h-11 rounded-xl border-ws-line px-3 text-ws-text hover:bg-ws-raised"
                  >
                    {set.is_active ? <ShieldOff size={14} className="mr-1" /> : <Shield size={14} className="mr-1" />}
                    {set.is_active ? 'Zurückziehen' : 'Für Azubis freigeben'}
                  </Button>
                  <AdminRowActions
                    subject={`Übungsprüfung ${set.name}`}
                    editLabel="Übungsprüfung bearbeiten"
                    editIcon={<Pencil size={16} />}
                    onEdit={() => openEdit(set)}
                    items={[
                      {
                        key: 'history',
                        label: 'Verlauf',
                        icon: <History className="text-ws-muted" />,
                        onSelect: () => setHistoryTarget(set),
                      },
                      {
                        key: 'delete',
                        label: 'Löschen',
                        icon: <Trash2 />,
                        destructive: true,
                        disabled: deletingId === set.id,
                        onSelect: () => setConfirmDeleteId(set.id),
                      },
                    ]}
                  />
                </div>
              </div>

              {expandedSet === set.id && (
                <div className="border-t border-ws-line px-4 py-3">
                  <p className="text-xs font-semibold text-ws-muted mb-2">Enthaltene Fragen ({set.question_ids.length})</p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {set.question_ids.map((qid) => {
                      const q = questions.find((q) => q.id === qid)
                      return (
                        <div key={qid} className="text-xs text-ws-muted py-1 border-b border-ws-raised last:border-0">
                          {q ? q.question_text.slice(0, 80) + (q.question_text.length > 80 ? '…' : '') : qid}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={confirmDeleteId !== null} onOpenChange={(open) => { if (!open) setConfirmDeleteId(null) }}>
        <AlertDialogContent className="bg-ws-surface border-ws-line text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Übungsprüfung löschen?</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              Dieser Vorgang kann nicht rückgängig gemacht werden. Die Übungsprüfung wird dauerhaft gelöscht.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-ws-line text-ws-muted hover:bg-ws-raised">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              className="bg-ws-red hover:bg-ws-red-hover text-ws-on-accent"
              onClick={() => { if (confirmDeleteId) { handleDelete(confirmDeleteId); setConfirmDeleteId(null) } }}
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-ws-surface border-ws-line text-ws-text max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Übungsprüfung bearbeiten' : 'Neue Übungsprüfung erstellen'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {!editingId && <TargetDepartmentField
                fixedId={createTarget.fixedId}
                value={createTarget.chosen}
                onChange={(id) => {
                  // Prüfungsteile und Fächer sind je Bereich verschieden: Auswahl zurücksetzen
                  createTarget.setChosen(id)
                  setNewPart(null)
                  setSelectedQuestionIds(new Set())
                }}
              />}
            <div className="space-y-2">
              <Label className="text-ws-muted">Name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="z.B. Prüfung Sommer 2025"
                className="bg-ws-bg border-ws-line text-ws-text rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-ws-muted">{editingId ? 'Prüfungsteil' : 'Prüfung / Fach'}</Label>
              {editingId ? (
                <Input
                  value={newPart ? partLabel(newPart) : ''}
                  disabled
                  className="bg-ws-bg border-ws-line text-ws-text rounded-xl"
                />
              ) : (
                <>
                  <Select
                    value={newScope}
                    onValueChange={(v) => {
                      const [kind, key] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)]
                      const part = kind === 'part'
                        ? examParts.find((p) => p.partNumber === Number(key))
                        : examParts.find((p) => p.subjects.some((sub) => sub.code === key))
                      if (!part) return
                      setNewScope(v)
                      setNewPart(part.partNumber)
                      setSelectedQuestionIds(new Set())
                      resetPickerFilters()
                      if (kind === 'subject') setPickerSubject(key)
                    }}
                  >
                    <SelectTrigger className="bg-ws-bg border-ws-line text-ws-text rounded-xl">
                      <SelectValue placeholder="Prüfung oder Fach auswählen…" />
                    </SelectTrigger>
                    <SelectContent className="bg-ws-surface border-ws-line text-ws-text">
                      <SelectGroup>
                        <SelectLabel className="text-ws-muted">Abschlussprüfung (Simulation)</SelectLabel>
                        {examParts.map((p) => (
                          <SelectItem key={p.id} value={`part:${p.partNumber}`}>
                            {p.shortLabel} — Teil {p.partNumber}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel className="text-ws-muted">Einzelnes Fach</SelectLabel>
                        {[...new Set(examParts.flatMap((p) => p.subjects.map((sub) => sub.code)))].map((code) => (
                          <SelectItem key={code} value={`subject:${code}`}>{code}</SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {newPart && <p className="text-xs text-ws-faint">Gehört zu {partLabel(newPart)}</p>}
                </>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-ws-muted">
                Zeitlimit (Minuten) <span className="text-ws-faint font-normal">— optional</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={600}
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                placeholder="z.B. 90 — leer lassen für Standard"
                className="bg-ws-bg border-ws-line text-ws-text rounded-xl"
              />
            </div>

            {newPart && (
              <div className="space-y-2">
                <Label className="text-ws-muted">
                  Fragen auswählen ({selectedQuestionIds.size} ausgewählt)
                </Label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ws-muted" />
                  <Input
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Stichwort in Frage oder Thema…"
                    className="pl-9 bg-ws-bg border-ws-line text-ws-text rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={pickerClass} onValueChange={(v) => { setPickerClass(v); setPickerTopic('all') }}>
                    <SelectTrigger className="bg-ws-bg border-ws-line text-ws-text rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-ws-surface border-ws-line text-ws-text">
                      <SelectItem value="all">Alle Stufen</SelectItem>
                      {classLevelOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={pickerSubject} onValueChange={(v) => { setPickerSubject(v); setPickerTopic('all') }}>
                    <SelectTrigger className="bg-ws-bg border-ws-line text-ws-text rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-ws-surface border-ws-line text-ws-text">
                      <SelectItem value="all">Alle Fächer</SelectItem>
                      {(findExamPart(examParts, newPart)?.subjects ?? []).map((s) => <SelectItem key={s.id} value={s.code}>{s.code}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={pickerTopic} onValueChange={setPickerTopic}>
                    <SelectTrigger className="bg-ws-bg border-ws-line text-ws-text rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-ws-surface border-ws-line text-ws-text max-h-72">
                      <SelectItem value="all">Alle Themen</SelectItem>
                      {getTopicOptions(newPart).map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={pickerSort} onValueChange={(v) => setPickerSort(v as PickerSort)}>
                    <SelectTrigger className="bg-ws-bg border-ws-line text-ws-text rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-ws-surface border-ws-line text-ws-text">
                      {(Object.keys(PICKER_SORT_LABELS) as PickerSort[]).map((k) => <SelectItem key={k} value={k}>Sortieren: {PICKER_SORT_LABELS[k]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between text-xs text-ws-muted">
                  <span>{getPickerQuestions(newPart).length} von {getQuestionsForPart(newPart).length} Fragen</span>
                  <button
                    type="button"
                    className="text-ws-blue hover:underline"
                    onClick={() => setSelectedQuestionIds((prev) => {
                      const next = new Set(prev)
                      const visible = getPickerQuestions(newPart)
                      const allSelected = visible.length > 0 && visible.every((q) => next.has(q.id))
                      visible.forEach((q) => (allSelected ? next.delete(q.id) : next.add(q.id)))
                      return next
                    })}
                  >
                    Alle angezeigten an-/abwählen
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1 bg-ws-bg rounded-xl p-3">
                  {getPickerQuestions(newPart).map((q) => (
                    <label key={q.id} className="flex items-start gap-3 py-1.5 cursor-pointer group">
                      <Checkbox
                        checked={selectedQuestionIds.has(q.id)}
                        onCheckedChange={(checked) => {
                          setSelectedQuestionIds((prev) => {
                            const next = new Set(prev)
                            if (checked) next.add(q.id)
                            else next.delete(q.id)
                            return next
                          })
                        }}
                        className="border-ws-line data-[state=checked]:bg-ws-green data-[state=checked]:border-ws-green mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-ws-text leading-snug">
                          {q.question_text.slice(0, 100)}{q.question_text.length > 100 ? '…' : ''}
                        </p>
                        <span className={cn(
                          'text-xs',
                          q.type === 'open' ? 'text-ws-orange' : 'text-ws-blue',
                        )}>
                          {q.type === 'open' ? 'Freitext' : 'MC'} · {q.difficulty}
                          {q.class_level != null && ` · Stufe ${q.class_level}`}
                          {subjectCodeOf(q) && ` · ${subjectCodeOf(q)}`}
                          {q.topics?.name && ` · ${q.topics.name}`}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {createError && <p className="text-ws-red text-sm">{createError}</p>}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateModal(false)}
              className="rounded-xl border-ws-line text-ws-muted hover:bg-ws-raised"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleSave}
              disabled={isCreating}
              className="rounded-xl bg-ws-green hover:bg-ws-green-hover text-ws-on-accent font-semibold"
            >
              {editingId ? (isCreating ? 'Wird gespeichert…' : 'Speichern') : (isCreating ? 'Wird erstellt…' : 'Übungsprüfung erstellen')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog
        open={showImportDialog}
        onOpenChange={(open) => {
          if (!open && importStep !== 'extracting' && importStep !== 'importing') {
            setShowImportDialog(false)
            resetImportDialog()
          }
        }}
      >
        <DialogContent className="bg-ws-surface border-ws-line text-ws-text max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileUp size={18} className="text-ws-blue" />
              Aus Prüfungsaufgabe importieren
            </DialogTitle>
          </DialogHeader>

          {/* Step: configure */}
          {importStep === 'configure' && (
            <div className="space-y-4 py-2 overflow-y-auto flex-1">
              <TargetDepartmentField
                fixedId={importTarget.fixedId}
                value={importTarget.chosen}
                onChange={(id) => {
                  // Prüfungsteile sind je Bereich verschieden
                  importTarget.setChosen(id)
                  setImportPart(null)
                }}
              />
              <div className="space-y-2">
                <Label className="text-ws-muted">Name der Übungsprüfung</Label>
                <Input
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  placeholder="z.B. IHK Prüfung Sommer 2025 – Teil 1"
                  className="bg-ws-bg border-ws-line text-ws-text rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-ws-muted">Prüfungsteil</Label>
                <Select onValueChange={(v) => setImportPart(Number(v))}>
                  <SelectTrigger className="bg-ws-bg border-ws-line text-ws-text rounded-xl">
                    <SelectValue placeholder="Teil auswählen…" />
                  </SelectTrigger>
                  <SelectContent className="bg-ws-surface border-ws-line text-ws-text">
                    {importPartNumbers.map((p) => (
                      <SelectItem key={p} value={String(p)}>{partLabel(p, importParts)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-ws-muted">
                  Zeitlimit (Minuten) <span className="text-ws-faint font-normal">— optional</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  max={600}
                  value={importDuration}
                  onChange={(e) => setImportDuration(e.target.value)}
                  placeholder="z.B. 90 — leer lassen für Standard"
                  className="bg-ws-bg border-ws-line text-ws-text rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-ws-muted">Prüfungsaufgabe (PDF oder Word)</Label>
                <label
                  className={cn(
                    'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 cursor-pointer transition-colors',
                    importFile
                      ? 'border-ws-blue/60 bg-ws-blue/5'
                      : 'border-ws-line hover:border-ws-faint',
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="hidden"
                    onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                  />
                  <FileUp size={28} className={importFile ? 'text-ws-blue' : 'text-ws-faint'} />
                  {importFile ? (
                    <div className="text-center">
                      <p className="text-sm font-medium text-ws-text">{importFile.name}</p>
                      <p className="text-xs text-ws-muted">{(importFile.size / 1024).toFixed(0)} KB</p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <p className="text-sm text-ws-muted">PDF oder DOCX hier ablegen oder klicken</p>
                      <p className="text-xs text-ws-faint mt-1">max. 50 MB</p>
                    </div>
                  )}
                </label>
              </div>

              <div className="rounded-xl bg-ws-bg border border-ws-raised p-4 text-xs text-ws-muted space-y-1">
                <p className="font-semibold text-ws-text mb-2">So funktioniert der Import:</p>
                <p>1. Lade eine Prüfungsaufgabe als PDF oder Word-Datei hoch.</p>
                <p>2. Die KI extrahiert alle Multiple-Choice-Fragen <span className="text-ws-text">exakt wie sie im Dokument stehen</span>.</p>
                <p>3. Du siehst eine Vorschau und kannst Fragen prüfen oder entfernen.</p>
                <p>4. Beim Bestätigen werden die Fragen gespeichert und die Übungsprüfung erstellt.</p>
              </div>

              {importError && (
                <p className="text-ws-red text-sm flex items-center gap-2">
                  <AlertTriangle size={14} /> {importError}
                </p>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => { setShowImportDialog(false); resetImportDialog() }}
                  className="rounded-xl border-ws-line text-ws-muted hover:bg-ws-raised"
                >
                  Abbrechen
                </Button>
                <Button
                  onClick={handleExtract}
                  disabled={!importFile || !importPart || !importName.trim()}
                  className="rounded-xl bg-ws-green hover:bg-ws-green-hover text-ws-on-accent font-semibold"
                >
                  Fragen extrahieren
                </Button>
              </DialogFooter>
            </div>
          )}

          {/* Step: extracting / importing */}
          {(importStep === 'extracting' || importStep === 'importing') && (
            <div className="flex flex-col items-center justify-center py-16 gap-4 flex-1">
              <Loader2 size={36} className="animate-spin text-ws-blue" />
              <p className="text-ws-muted text-sm">
                {importStep === 'extracting'
                  ? 'Fragen werden aus dem Dokument extrahiert…'
                  : 'Übungsprüfung wird erstellt und Fragen werden gespeichert…'}
              </p>
              <p className="text-xs text-ws-faint">Das kann einen Moment dauern.</p>
            </div>
          )}

          {/* Step: preview */}
          {importStep === 'preview' && (
            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex items-center justify-between mb-3 flex-shrink-0">
                <div>
                  <p className="text-sm font-semibold text-ws-text">
                    {previewQuestions.length} Fragen extrahiert
                  </p>
                  {needsReviewCount > 0 && (
                    <p className="text-xs text-ws-orange flex items-center gap-1 mt-0.5">
                      <AlertTriangle size={12} />
                      {needsReviewCount} {needsReviewCount === 1 ? 'Frage' : 'Fragen'} ohne erkannte Antwort — bitte markieren
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setImportStep('configure')}
                  className="text-ws-muted hover:text-ws-text text-xs"
                >
                  ← Zurück
                </Button>
              </div>

              <div className="overflow-y-auto flex-1 space-y-3 pr-1">
                {previewQuestions.map((q, idx) => (
                  <div
                    key={q._key}
                    className={cn(
                      'rounded-xl border p-4',
                      q.needs_review
                        ? 'border-ws-orange/40 bg-ws-orange/5'
                        : 'border-ws-line bg-ws-bg',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-2 flex-1">
                        <span className="text-xs font-bold text-ws-faint mt-0.5 shrink-0">#{idx + 1}</span>
                        <p className="text-sm text-ws-text leading-snug">{q.question_text}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {q.fach_code && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-ws-raised text-ws-muted">
                            {q.fach_code}
                          </span>
                        )}
                        {q.needs_review && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-ws-orange/20 text-ws-orange">
                            Antwort wählen
                          </span>
                        )}
                        <button
                          onClick={() => removePreviewQuestion(q._key)}
                          className="text-ws-faint hover:text-ws-red transition-colors"
                          title="Frage entfernen"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {q.options.map((opt, j) => {
                        const isCorrect = q.correct_index === j
                        return (
                          <button
                            key={j}
                            onClick={() => setCorrectIndex(q._key, j)}
                            className={cn(
                              'w-full text-left flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors',
                              isCorrect
                                ? 'bg-ws-green/15 border border-ws-green/50 text-ws-text'
                                : 'bg-ws-surface border border-ws-raised text-ws-muted hover:border-ws-line hover:text-ws-text',
                            )}
                          >
                            <span className={cn(
                              'font-bold shrink-0',
                              isCorrect ? 'text-ws-green' : 'text-ws-faint',
                            )}>
                              {OPTION_LETTERS[j]}
                            </span>
                            <span className="flex-1">{opt}</span>
                            {isCorrect && <Check size={12} className="text-ws-green shrink-0" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {importError && (
                <p className="text-ws-red text-sm flex items-center gap-2 mt-3 flex-shrink-0">
                  <AlertTriangle size={14} /> {importError}
                </p>
              )}

              <DialogFooter className="mt-4 flex-shrink-0">
                <Button
                  variant="outline"
                  onClick={() => { setShowImportDialog(false); resetImportDialog() }}
                  className="rounded-xl border-ws-line text-ws-muted hover:bg-ws-raised"
                >
                  Abbrechen
                </Button>
                <Button
                  onClick={handleImportConfirm}
                  disabled={previewQuestions.length === 0}
                  className="rounded-xl bg-ws-green hover:bg-ws-green-hover text-ws-on-accent font-semibold"
                >
                  {previewQuestions.length} Fragen importieren & Übungsprüfung erstellen
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {historyTarget && (
        <ContentHistorySheet
          open
          onOpenChange={(open) => !open && setHistoryTarget(null)}
          contentType="exam_question_set"
          contentId={historyTarget.id}
          title={historyTarget.name}
          onRestored={() => window.location.reload()}
        />
      )}
    </div>
  )
}
