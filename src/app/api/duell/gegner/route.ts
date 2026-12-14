import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { duelName } from '@/lib/display-name'
import { getBerlinDateStr } from '@/lib/quiz-round-rules'
import { getLevelFromXp } from '@/lib/xp-utils'
import {
  DUEL_RANDOM_ACTIVE_DAYS,
  DUEL_SEARCH_PAGE,
  DuelOpponentSearchSchema,
  matchesSearch,
  sortOpponentOptions,
  type DuelOpponentSearchResponse,
} from '@/lib/duell'
import { loadBannedIds, loadChallengeablePeople, runningAgainst } from '@/lib/duell-server'
import { badRequest, requirePlayer } from '../helpers'

/**
 * GET /api/duell/gegner?q=&offset= (PROJ-160) — „Gegner suchen“: Azubis des
 * eigenen Bereichs, die Duelle erlauben. Gesucht wird nur im angezeigten Namen
 * (Pseudonym oder erlaubter Klarname), nie in einem verborgenen Klarnamen.
 * Zuletzt Aktive zuerst, je Seite 30. Mit `id` nur diese eine Person.
 */
export async function GET(request: Request) {
  const { supabase, user, denied } = await requirePlayer()
  if (denied) return denied

  const url = new URL(request.url)
  const parsed = DuelOpponentSearchSchema.safeParse({
    q: url.searchParams.get('q') ?? undefined,
    offset: url.searchParams.get('offset') ?? undefined,
    id: url.searchParams.get('id') ?? undefined,
  })
  if (!parsed.success) return badRequest(parsed.error.flatten())
  const { q, offset, id } = parsed.data

  const department = await getDepartmentOfUser(supabase, user.id)
  if (!department) return NextResponse.json({ people: [], has_more: false } satisfies DuelOpponentSearchResponse)

  const service = createServiceClient()
  const nowMs = Date.now()
  const [people, running] = await Promise.all([
    loadChallengeablePeople(service, user.id, department.id),
    runningAgainst(service, user.id),
  ])
  if (!people) return NextResponse.json({ error: 'Gegner konnten nicht geladen werden' }, { status: 500 })

  const activeSince = getBerlinDateStr(-DUEL_RANDOM_ACTIVE_DAYS, nowMs)
  const options = sortOpponentOptions(
    people
      .map((p) => ({
        user_id: p.id,
        // Erst den angezeigten Namen bilden, dann suchen: verborgene Klarnamen sind nie suchbar
        name: duelName(p),
        level: getLevelFromXp(p.total_xp ?? 0),
        recently_active: !!p.last_session_date && p.last_session_date >= activeSince,
        open_duel_id: running.get(p.id) ?? null,
      }))
      .filter((o) => (!id || o.user_id === id) && matchesSearch(o.name, q)),
  )

  const page = options.slice(offset, offset + DUEL_SEARCH_PAGE)
  // Gesperrte nur für die gezeigte Seite nachsehen (eine Abfrage je Person)
  const banned = await loadBannedIds(service, page.map((o) => o.user_id), nowMs)
  const body: DuelOpponentSearchResponse = {
    people: page.filter((o) => !banned.has(o.user_id)),
    has_more: options.length > offset + DUEL_SEARCH_PAGE,
  }
  return NextResponse.json(body)
}
