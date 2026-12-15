import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { duelName } from '@/lib/display-name'
import { getLevelFromXp } from '@/lib/xp-utils'
import { stakeBlockedReason, type DuelOpenChallengesResponse } from '@/lib/duell'
import { loadOpenChallenges, loadStakeFunds, loadStakePairsToday, loadSubjects, stakePairCount } from '@/lib/duell-server'
import { currencyWord } from '@/lib/stat-format'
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
  const nowMs = Date.now()
  const rows = await loadOpenChallenges(service, department.id, user.id, nowMs)
  if (!rows) {
    return NextResponse.json({ error: 'Offene Herausforderungen konnten nicht geladen werden' }, { status: 500 })
  }
  const withStake = rows.some((r) => (r.stake ?? 0) > 0)
  const [subjects, funds, pairs] = await Promise.all([
    loadSubjects(service, rows.map((r) => r.subject_id)),
    // Münzstand und Paar-Grenze nur, wenn eine Herausforderung einen Einsatz hat (PROJ-161)
    withStake ? loadStakeFunds(service, user.id) : Promise.resolve(null),
    withStake ? loadStakePairsToday(service, user.id, nowMs) : Promise.resolve(null),
  ])
  const word = currencyWord(department.currencyName)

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
        // Ohne Münzstand (Fehler) nichts sperren: der Server prüft beim Annehmen ohnehin
        accept_blocked_reason: funds
          ? stakeBlockedReason(
              r.stake ?? 0,
              funds.balance,
              funds.held,
              word,
              stakePairCount(pairs, r.challenger.id, r.id),
            )
          : null,
      }
    }),
  }
  return NextResponse.json(body)
}
