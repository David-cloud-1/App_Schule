import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser, getDepartmentSubjectIds } from '@/lib/departments-server'
import { DUEL_QUESTION_COUNT, type DuelSubjectsResponse } from '@/lib/duell'
import { loadSubjects } from '@/lib/duell-server'
import { requirePlayer } from '../helpers'

/**
 * GET /api/duell/faecher (PROJ-159) — Fächer des eigenen Bereichs für „Neues
 * Duell“. Fächer mit weniger als 5 Fragen sind gesperrt.
 */
export async function GET() {
  const { supabase, user, denied } = await requirePlayer()
  if (denied) return denied

  const department = await getDepartmentOfUser(supabase, user.id)
  const subjectIds = department ? await getDepartmentSubjectIds(department.id) : []
  const service = createServiceClient()
  const subjects = await loadSubjects(service, subjectIds)

  const counts = await Promise.all(
    subjectIds.map(async (id) => {
      const { count, error } = await supabase
        .from('questions')
        .select('id, question_subjects!inner(subject_id)', { count: 'exact', head: true })
        .eq('is_active', true)
        .eq('question_subjects.subject_id', id)
      if (error) console.error('[GET /api/duell/faecher]', error)
      return count ?? 0
    }),
  )

  const body: DuelSubjectsResponse = {
    subjects: subjectIds
      .map((id, i) => ({ s: subjects.get(id), n: counts[i] }))
      .filter((x): x is { s: { id: string; code: string; name: string }; n: number } => !!x.s)
      .map(({ s, n }) => ({ id: s.id, code: s.code, name: s.name, available: n >= DUEL_QUESTION_COUNT }))
      .sort((a, b) => a.code.localeCompare(b.code, 'de')),
  }
  return NextResponse.json(body)
}
