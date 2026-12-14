import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { duelName } from '@/lib/display-name'
import { getLevelFromXp } from '@/lib/xp-utils'
import type { DuelOpenChallengesResponse } from '@/lib/duell'
import { loadProfiles, loadSubjects, openChallengesQuery } from '@/lib/duell-server'
import { requirePlayer } from '../helpers'

/** So viele offene Herausforderungen zeigt die Liste höchstens */
const LIST_MAX = 50

/**
 * GET /api/duell/herausforderungen (PROJ-160) — offene Herausforderungen
 * anderer im eigenen Bereich, die ich annehmen kann. Bald ablaufende zuerst.
 * Bewusst ohne Punkte des Herausforderers.
 */
export async function GET() {
  const { supabase, user, denied } = await requirePlayer()
  if (denied) return denied

  const department = await getDepartmentOfUser(supabase, user.id)
  if (!department) return NextResponse.json({ challenges: [] } satisfies DuelOpenChallengesResponse)

  const service = createServiceClient()
  const { data, error } = await openChallengesQuery(service, department.id, user.id, Date.now())
    .order('deadline_at', { ascending: true })
    .limit(LIST_MAX)
  if (error) {
    console.error('[GET /api/duell/herausforderungen]', error)
    return NextResponse.json({ error: 'Offene Herausforderungen konnten nicht geladen werden' }, { status: 500 })
  }
  const rows = (data ?? []) as { id: string; challenger_id: string; subject_id: string | null; deadline_at: string | null }[]
  const [profiles, subjects] = await Promise.all([
    loadProfiles(service, rows.map((r) => r.challenger_id)),
    loadSubjects(service, rows.map((r) => r.subject_id)),
  ])

  const body: DuelOpenChallengesResponse = {
    challenges: rows.flatMap((r) => {
      const p = profiles.get(r.challenger_id)
      // Wer nicht mehr Azubi im Bereich ist, erscheint nicht
      if (!p || p.role !== 'student' || p.department_id !== department.id) return []
      const s = r.subject_id ? subjects.get(r.subject_id) : undefined
      return [
        {
          id: r.id,
          challenger_name: duelName(p),
          level: getLevelFromXp(p.total_xp ?? 0),
          subject_code: s?.code ?? null,
          subject_name: s?.name ?? null,
          deadline_at: r.deadline_at,
        },
      ]
    }),
  }
  return NextResponse.json(body)
}
