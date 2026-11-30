'use client'

import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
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
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { AssessmentQuestionSelector } from '@/components/admin/assessment-question-selector'
import { useLeaveGuard } from '@/hooks/use-leave-guard'

const MIN_QUESTIONS = 5
const NUR_IM_ENTWURF = 'Die Fragen lassen sich nur ändern, solange der Nachweis ein Entwurf ist.'

type Entwurf = { title: string; departmentId: string; initialIds: string[] }

const gleich = (a: Set<string>, b: string[]) => a.size === b.length && b.every((id) => a.has(id))

/**
 * Fragen eines Entwurfs ändern (PROJ-135, A2): eine eigene Seite statt eines
 * Dialogs, der weitere Dialoge öffnet. Nach dem Öffnen des Nachweises sind die
 * Fragen festgeschrieben; die Prüfung dafür liegt beim Server.
 */
export default function EditAssessmentQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const detailHref = `/admin/leistungsnachweise/${id}`

  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [failed, setFailed] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const res = await fetch(`/api/admin/assessments/${id}`)
      if (!res.ok) {
        setFailed(true)
        return
      }
      const d = await res.json()
      if (d.status !== 'draft') {
        toast.info(NUR_IM_ENTWURF)
        router.replace(`/admin/leistungsnachweise/${id}`)
        return
      }
      // Platzhalter einer Kopie (nicht mehr verfügbare Fragen) zählen nicht zur Auswahl
      const weg = new Set<string>(d.unavailableQuestionIds ?? [])
      const initialIds = [...new Set<string>(d.draftQuestionIds ?? [])].filter((q) => !weg.has(q))
      setSelectedIds(new Set(initialIds))
      setEntwurf({ title: d.title, departmentId: d.departmentId, initialIds })
    } catch {
      setFailed(true)
    }
  }, [id, router])

  // Nur einmal je Nachweis laden: ein neues `router`-Objekt darf die Auswahl nicht zurücksetzen
  const geladen = useRef<string | null>(null)
  useEffect(() => {
    if (geladen.current === id) return
    geladen.current = id
    void load()
  }, [id, load])

  // Sobald etwas geändert wurde, bleibt die Rückfrage aktiv (wie beim Anlegen)
  const changed = useMemo(() => entwurf !== null && !gleich(selectedIds, entwurf.initialIds), [entwurf, selectedIds])
  const [touched, setTouched] = useState(false)
  if (changed && !touched) setTouched(true)
  const guard = useLeaveGuard(touched)

  async function handleSave() {
    if (selectedIds.size < MIN_QUESTIONS) {
      toast.error(`Mindestens ${MIN_QUESTIONS} Fragen auswählen.`)
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/assessments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionIds: [...selectedIds] }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error ?? 'Speichern fehlgeschlagen')
        return
      }
      toast.success('Fragen gespeichert')
      guard.finish(detailHref)
    } catch {
      toast.error('Netzwerkfehler')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title="Fragen bearbeiten"
        description={
          entwurf
            ? `Wähle die Fragen für „${entwurf.title}“ – beim Öffnen des Nachweises werden sie festgeschrieben.`
            : failed
              ? 'Wähle die Fragen für den Leistungsnachweis.'
              : 'Wird geladen …'
        }
        breadcrumb="Fragen bearbeiten"
        actions={
          <>
            <Button asChild variant="outline" className="min-h-11 rounded-xl border-ws-line">
              <Link href={detailHref}>Zurück zum Nachweis</Link>
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={!entwurf || saving}
              className="min-h-11 rounded-xl bg-ws-green text-ws-on-accent hover:bg-ws-green-hover"
            >
              {saving && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
              Speichern
            </Button>
          </>
        }
      />

      {failed ? (
        <AdminErrorState
          message="Der Leistungsnachweis konnte gerade nicht geladen werden."
          onRetry={load}
        />
      ) : !entwurf ? (
        <AdminLoadingState variant="list" rows={5} />
      ) : (
        <AssessmentQuestionSelector departmentId={entwurf.departmentId} selectedIds={selectedIds} onChange={setSelectedIds} />
      )}

      <AlertDialog open={guard.asking} onOpenChange={(o) => !o && guard.stay()}>
        <AlertDialogContent className="rounded-2xl border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Änderungen gehen verloren</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              Deine Auswahl ist noch nicht gespeichert. Wenn du die Seite verlässt, ist die Änderung weg.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 rounded-xl">Hier bleiben</AlertDialogCancel>
            <AlertDialogAction
              className="min-h-11 rounded-xl bg-ws-red text-ws-on-accent hover:bg-ws-red-hover"
              onClick={guard.leave}
            >
              Verlassen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
