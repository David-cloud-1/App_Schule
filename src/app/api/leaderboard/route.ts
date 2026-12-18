import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { createServiceClient } from '@/lib/supabase-server'
import { getLevelFromXp } from '@/lib/xp-utils'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { NO_DEPARTMENT_ID } from '@/lib/departments'
import { shownName } from '@/lib/display-name'
import { acceptsChallenges, runningAgainst } from '@/lib/duell-server'
import { besuchbareIds } from '@/lib/betrieb-besuch-server'
import { RANGLISTE_SEITE } from '@/lib/betrieb-besuch'

type Period = 'week' | 'month' | 'all'

interface DuelProfile {
  id: string
  role: string | null
  department_id: string | null
  leaderboard_opt_out?: boolean | null
  duel_challenges_allowed?: boolean | null
  betrieb_besuche_erlaubt?: boolean | null
}

interface RankedEntry {
  id: string
  display_name: string | null
  total_xp: number
  level: number
  rank: number
  is_current_user: boolean
}

/**
 * PROJ-160: Duell-Angaben je Zeile. `can_challenge` = Knopf „Duell“ (nur für
 * Azubis, nur gegen Azubis, die Duelle erlauben), `duel_waiting` = von mir läuft
 * schon ein Duell gegen die Person („Wartet“), `is_ahead` = Person direkt vor
 * mir („Überhol im Duell“). Steht sie nicht in den Top 10, kommt sie als `ahead` dazu.
 * PROJ-162: `can_visit` = Knopf „Betrieb ansehen“ (Regel in `betrieb-besuch`,
 * die Sperre prüft erst die Besuchsseite).
 */
async function withDuelInfo(
  service: ReturnType<typeof createServiceClient>,
  userId: string,
  profiles: Map<string, DuelProfile>,
  top10: RankedEntry[],
  ahead: RankedEntry | null,
) {
  const viewerIsStudent = profiles.get(userId)?.role === 'student'
  const [running, visitable] = await Promise.all([
    viewerIsStudent ? runningAgainst(service, userId) : Promise.resolve(new Map<string, string>()),
    besuchbareIds(service, userId, profiles, [...top10.map((e) => e.id), ...(ahead ? [ahead.id] : [])]),
  ])
  const flag = (e: RankedEntry) => {
    const p = profiles.get(e.id)
    return {
      ...e,
      can_challenge: viewerIsStudent && e.id !== userId && p?.role === 'student' && acceptsChallenges(p),
      duel_waiting: running.has(e.id),
      is_ahead: !!ahead && e.id === ahead.id,
      can_visit: visitable.has(e.id),
    }
  }
  const inTop10 = !!ahead && top10.some((e) => e.id === ahead.id)
  return {
    entries: top10.map(flag),
    ahead: ahead && !inTop10 && ahead.id !== userId ? flag(ahead) : null,
  }
}

function getStartDate(period: Period): string | null {
  const now = new Date()
  if (period === 'week') {
    // Monday 00:00 of current week (Europe/Berlin)
    const berlinNow = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Berlin' }))
    const day = berlinNow.getDay() // 0=Sun, 1=Mon, ...
    const diffToMonday = day === 0 ? -6 : 1 - day
    berlinNow.setDate(berlinNow.getDate() + diffToMonday)
    berlinNow.setHours(0, 0, 0, 0)
    return berlinNow.toISOString()
  }
  if (period === 'month') {
    const berlinNow = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Berlin' }))
    berlinNow.setDate(1)
    berlinNow.setHours(0, 0, 0, 0)
    return berlinNow.toISOString()
  }
  return null
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const period = (searchParams.get('period') ?? 'week') as Period
  // PROJ-162: „Mehr zeigen“ – ab diesem Platz (0-basiert) die nächsten 20; ohne = Top 10 wie bisher
  const offsetRaw = searchParams.get('offset')
  const offset = offsetRaw === null ? null : Number(offsetRaw)
  if (offset !== null && (!Number.isInteger(offset) || offset < 10 || offset > 10_000)) {
    return NextResponse.json({ error: 'Invalid offset' }, { status: 400 })
  }

  const service = createServiceClient()
  const startDate = getStartDate(period)

  // Nur Azubis des eigenen Bereichs (PROJ-23) — der Service-Client umgeht RLS,
  // deshalb ist dieser Filter zwingend.
  const departmentId = (await getDepartmentOfUser(supabase, user.id))?.id ?? NO_DEPARTMENT_ID

  if (period === 'all') {
    // All-time: use total_xp from profiles
    const { data: rows, error } = await service
      .from('profiles')
      .select('id, display_name, pseudonym, show_real_name, role, department_id, total_xp, leaderboard_opt_out, duel_challenges_allowed, betrieb_besuche_erlaubt')
      .eq('department_id', departmentId)
      .order('total_xp', { ascending: false })
      .order('display_name', { ascending: true })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const allRows = rows ?? []
    const currentUserRow = allRows.find((r) => r.id === user.id)

    // Build ranked list excluding opt-out users (except current user)
    const visibleRows = allRows.filter((r) => !r.leaderboard_opt_out || r.id === user.id)
    const publicRows = visibleRows.filter((r) => !r.leaderboard_opt_out)

    // Assign ranks based on public rows only
    const rankedPublic = publicRows.map((r, i) => ({ ...r, rank: i + 1 }))

    // Find current user's rank in the full (non-opt-out) list
    let currentUserEntry = null
    if (currentUserRow) {
      const myRankInAll = rankedPublic.findIndex((r) => r.id === user.id)
      currentUserEntry = {
        id: currentUserRow.id,
        display_name: currentUserRow.leaderboard_opt_out ? null : shownName(currentUserRow),
        total_xp: currentUserRow.total_xp,
        level: getLevelFromXp(currentUserRow.total_xp ?? 0),
        rank: myRankInAll >= 0 ? myRankInAll + 1 : allRows.filter((r) => !r.leaderboard_opt_out && r.total_xp > (currentUserRow.total_xp ?? 0)).length + 1,
        is_current_user: true,
        is_opted_out: currentUserRow.leaderboard_opt_out,
      }
    }

    if (offset !== null) {
      const page = rankedPublic.slice(offset, offset + RANGLISTE_SEITE).map((r) => ({
        id: r.id,
        display_name: shownName(r),
        total_xp: r.total_xp,
        rank: r.rank,
        level: getLevelFromXp(r.total_xp ?? 0),
        is_current_user: r.id === user.id,
      }))
      const more = await withDuelInfo(service, user.id, new Map(allRows.map((r) => [r.id, r])), page, null)
      return NextResponse.json({ entries: more.entries, has_more: rankedPublic.length > offset + RANGLISTE_SEITE })
    }

    // Nur die Felder, die die Rangliste braucht — keine Rolle, kein Klarname, keine Einstellungen
    const top10 = rankedPublic.slice(0, 10).map((r) => ({
      id: r.id,
      display_name: shownName(r),
      total_xp: r.total_xp,
      rank: r.rank,
      level: getLevelFromXp(r.total_xp ?? 0),
      is_current_user: r.id === user.id,
    }))
    const currentUserInTop10 = top10.some((r) => r.is_current_user)

    const myRank = top10.find((r) => r.is_current_user)?.rank ?? currentUserEntry?.rank ?? 0
    const aheadRow = myRank > 1 ? rankedPublic[myRank - 2] : undefined
    const ahead: RankedEntry | null = aheadRow
      ? {
          id: aheadRow.id,
          display_name: shownName(aheadRow),
          total_xp: aheadRow.total_xp,
          rank: aheadRow.rank,
          level: getLevelFromXp(aheadRow.total_xp ?? 0),
          is_current_user: false,
        }
      : null
    const duel = await withDuelInfo(service, user.id, new Map(allRows.map((r) => [r.id, r])), top10, ahead)

    return NextResponse.json({
      entries: duel.entries,
      current_user: currentUserInTop10 ? null : currentUserEntry,
      ahead: duel.ahead,
      has_more: rankedPublic.length > 10,
    })
  }

  // Week / Month: aggregate xp_earned from quiz_sessions
  const { data: sessionRows, error: sessionError } = await service
    .from('quiz_sessions')
    .select('user_id, xp_earned')
    .gte('completed_at', startDate!)

  if (sessionError) return NextResponse.json({ error: sessionError.message }, { status: 500 })

  // Aggregate XP per user
  const xpMap = new Map<string, number>()
  for (const row of sessionRows ?? []) {
    xpMap.set(row.user_id, (xpMap.get(row.user_id) ?? 0) + (row.xp_earned ?? 0))
  }

  // Fetch all profiles to get display names, opt-out, and total_xp (for level)
  const { data: profileRows, error: profileError } = await service
    .from('profiles')
    .select('id, display_name, pseudonym, show_real_name, role, department_id, total_xp, leaderboard_opt_out, duel_challenges_allowed, betrieb_besuche_erlaubt')
    .eq('department_id', departmentId)

  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })

  const profileMap = new Map(profileRows?.map((p) => [p.id, p]) ?? [])
  const currentUserProfile = profileMap.get(user.id)

  // Build entries for all users with XP in period (include current user even if 0)
  // Nur Nutzer des eigenen Bereichs (profileMap enthält nur diese)
  const userIds = new Set([...[...xpMap.keys()].filter((uid) => profileMap.has(uid)), user.id])
  const allEntries = Array.from(userIds).map((uid) => {
    const profile = profileMap.get(uid)
    return {
      id: uid,
      display_name: profile ? shownName(profile) : null,
      xp: xpMap.get(uid) ?? 0,
      leaderboard_opt_out: profile?.leaderboard_opt_out ?? false,
    }
  })

  // Sort: XP desc, then display_name asc (alphabetical tiebreaker)
  allEntries.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp
    return (a.display_name ?? '').localeCompare(b.display_name ?? '', 'de')
  })

  // Public entries (non-opted-out)
  const publicEntries = allEntries.filter((e) => !e.leaderboard_opt_out)
  const rankedPublic = publicEntries.map((e, i) => ({ ...e, rank: i + 1 }))

  const currentUserXp = xpMap.get(user.id) ?? 0
  const currentUserRank = rankedPublic.findIndex((e) => e.id === user.id)

  const toEntry = (e: (typeof rankedPublic)[number]) => ({
    id: e.id,
    display_name: e.display_name,
    total_xp: e.xp,
    level: getLevelFromXp(profileMap.get(e.id)?.total_xp ?? 0),
    rank: e.rank,
    is_current_user: e.id === user.id,
  })

  if (offset !== null) {
    const more = await withDuelInfo(service, user.id, profileMap, rankedPublic.slice(offset, offset + RANGLISTE_SEITE).map(toEntry), null)
    return NextResponse.json({ entries: more.entries, has_more: rankedPublic.length > offset + RANGLISTE_SEITE })
  }

  const top10 = rankedPublic.slice(0, 10).map(toEntry)

  const currentUserInTop10 = top10.some((e) => e.is_current_user)

  const currentUserEntry = {
    id: user.id,
    display_name: !currentUserProfile || currentUserProfile.leaderboard_opt_out ? null : shownName(currentUserProfile),
    total_xp: currentUserXp,
    level: getLevelFromXp(currentUserProfile?.total_xp ?? 0),
    rank: currentUserRank >= 0 ? currentUserRank + 1 : allEntries.filter((e) => !e.leaderboard_opt_out && e.xp > currentUserXp).length + 1,
    is_current_user: true,
    is_opted_out: currentUserProfile?.leaderboard_opt_out ?? false,
  }

  const myRank = currentUserEntry.rank
  const aheadRow = myRank > 1 ? rankedPublic[myRank - 2] : undefined
  const ahead: RankedEntry | null = aheadRow
    ? {
        id: aheadRow.id,
        display_name: aheadRow.display_name,
        total_xp: aheadRow.xp,
        level: getLevelFromXp(profileMap.get(aheadRow.id)?.total_xp ?? 0),
        rank: aheadRow.rank,
        is_current_user: false,
      }
    : null
  const duel = await withDuelInfo(service, user.id, profileMap, top10, ahead)

  return NextResponse.json({
    entries: duel.entries,
    current_user: currentUserInTop10 ? null : currentUserEntry,
    ahead: duel.ahead,
    has_more: rankedPublic.length > 10,
  })
}
