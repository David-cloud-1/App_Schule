import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser, getDepartmentSubjectIds } from '@/lib/departments-server'
import { currencyWord } from '@/lib/stat-format'
import { getLockedQuestionIds } from '@/lib/answer-key'
import { DUEL_QUESTION_COUNT, stakeChoice, type DuelSubjectsResponse } from '@/lib/duell'
import { loadStakeFunds, loadSubjects, subjectQuestionIds } from '@/lib/duell-server'
import { requirePlayer } from '../helpers'

/**
 * GET /api/duell/faecher (PROJ-159) — Fächer des eigenen Bereichs für „Neues
 * Duell“. Fächer mit weniger als 5 Fragen sind gesperrt. Gezählt wird genau
 * der Bestand, aus dem auch das Anlegen wählt: aktiv und nicht gesperrt
 * (laufende Leistungsnachweise, nur für Nachweise importiert) – BUG-5.
 */
export async function GET() {
  const { supabase, user, denied } = await requirePlayer()
  if (denied) return denied

  const department = await getDepartmentOfUser(supabase, user.id)
  const subjectIds = department ? await getDepartmentSubjectIds(department.id) : []
  const service = createServiceClient()
  const [subjects, locked, funds] = await Promise.all([
    loadSubjects(service, subjectIds),
    getLockedQuestionIds(),
    loadStakeFunds(service, user.id),
  ])

  const counts = await Promise.all(
    subjectIds.map(async (id) => {
      const ids = await subjectQuestionIds(supabase, id, locked)
      if (!ids) console.error('[GET /api/duell/faecher] Fragen konnten nicht gezählt werden', id)
      return ids?.length ?? 0
    }),
  )

  const body: DuelSubjectsResponse = {
    subjects: subjectIds
      .map((id, i) => ({ s: subjects.get(id), n: counts[i] }))
      .filter((x): x is { s: { id: string; code: string; name: string }; n: number } => !!x.s)
      .map(({ s, n }) => ({ id: s.id, code: s.code, name: s.name, available: n >= DUEL_QUESTION_COUNT }))
      .sort((a, b) => a.code.localeCompare(b.code, 'de')),
    // PROJ-161: Einsatz-Auswahl; bei einem Fehler nur „ohne Einsatz“
    stake: stakeChoice(funds?.balance ?? 0, funds?.held ?? 0, currencyWord(department?.currencyName)),
  }
  return NextResponse.json(body)
}
