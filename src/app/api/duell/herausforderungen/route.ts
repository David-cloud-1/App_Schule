import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { duelName } from '@/lib/display-name'
import { getLevelFromXp } from '@/lib/xp-utils'
import type { DuelOpenChallengesResponse } from '@/lib/duell'
import { loadOpenChallenges, loadSubjects } from '@/lib/duell-server'
import { requirePlayer } from '../helpers'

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
  const rows = await loadOpenChallenges(service, department.id, user.id, Date.now())
  if (!rows) {
    return NextResponse.json({ error: 'Offene Herausforderungen konnten nicht geladen werden' }, { status: 500 })
  }
  const subjects = await loadSubjects(service, rows.map((r) => r.subject_id))

  const body: DuelOpenChallengesResponse = {
    challenges: rows.map((r) => {
      const s = r.subject_id ? subjects.get(r.subject_id) : undefined
      return {
        id: r.id,
        challenger_name: duelName(r.challenger),
        level: getLevelFromXp(r.challenger.total_xp ?? 0),
        subject_code: s?.code ?? null,
        subject_name: s?.name ?? null,
        deadline_at: r.deadline_at,
        stake: r.stake,
      }
    }),
  }
  return NextResponse.json(body)
}
