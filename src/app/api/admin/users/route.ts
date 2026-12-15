import { activeStreak } from '@/lib/streak'
import { availableFreezes, berlinDay } from '@/lib/streak-rules'
import { NextRequest, NextResponse } from 'next/server'
import { requireManager } from '../_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'

type ProfileRow = {
  id: string
  display_name: string | null
  role: string
  total_xp: number
  current_streak: number
  last_session_date: string | null
  department_id: string | null
  created_at: string | null
  // PROJ-158: Freeze hält die Serie auch in der Verwaltung
  streak_freezes?: number | null
  freeze_credit_week?: string | null
}

export async function GET(request: NextRequest) {
  const auth = await requireManager()
  if (auth.error) return auth.error
  const { departmentId, isSuperAdmin, scopeIsAll } = auth

  // Bereichsübergreifende Suche (PROJ-44): nur der Super-Admin darf alle Konten
  // sehen, z. B. um eine Lehrkraft freizuschalten, die sich über die Adresse
  // eines anderen Bereichs registriert hat. Lehrkräfte folgen der Bereichsleiste.
  const allDepartments = request.nextUrl.searchParams.get('scope') === 'all'
  if (allDepartments && !isSuperAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Service-Role-Route (umgeht RLS) — gefiltert wird immer auf den aktuell
  // gewählten Arbeits-Fachbereich (Bereichs-Admin: eigener Bereich fest,
  // Super-Admin: der im Bereichs-Umschalter gewählte Bereich, PROJ-24).
  const service = createServiceClient()

  let profilesQuery = service
    .from('profiles')
    .select('id, display_name, role, total_xp, current_streak, last_session_date, department_id, created_at, streak_freezes, freeze_credit_week')
  if (!isSuperAdmin) {
    // Lehrkraft (PROJ-127): nur Azubis, keine Lehrkräfte und kein Super-Admin.
    // Bei „Alle Bereiche“ in der Bereichsleiste alle Azubis mit Bereich.
    profilesQuery = profilesQuery.eq('role', 'student')
    profilesQuery = scopeIsAll
      ? profilesQuery.not('department_id', 'is', null)
      : profilesQuery.eq('department_id', departmentId)
  } else if (!allDepartments) {
    profilesQuery = profilesQuery.eq('department_id', departmentId)
  }
  const { data: profiles, error: pErr } = await profilesQuery
    // Verknüpftes Zweitkonto des Super-Admins (PROJ-29) ist kein echter Azubi
    .is('linked_main_user_id', null)
    .order('total_xp', { ascending: false })
    .limit(5000)

  if (pErr) {
    console.error('[GET /api/admin/users] profiles', pErr)
    return NextResponse.json({ error: 'Failed to load users' }, { status: 500 })
  }

  // Fetch auth users for email + banned status. Supabase admin.listUsers
  // supports paging; loop until we've collected every account (1000/page).
  const authUsersById = new Map<
    string,
    { email: string | undefined; banned_until: string | null; last_sign_in_at: string | null }
  >()
  try {
    let page = 1
    const perPage = 1000
    // Guard against runaway loops — 100k users is plenty
    for (let i = 0; i < 100; i++) {
      const { data, error } = await service.auth.admin.listUsers({ page, perPage })
      if (error) {
        console.error('[GET /api/admin/users] auth list', error)
        break
      }
      const users = data?.users ?? []
      for (const u of users) {
        const bannedUntil =
          (u as unknown as { banned_until?: string | null }).banned_until ?? null
        authUsersById.set(u.id, {
          email: u.email,
          banned_until: bannedUntil,
          last_sign_in_at: u.last_sign_in_at ?? null,
        })
      }
      if (users.length < perPage) break
      page++
    }
  } catch (err) {
    console.error('[GET /api/admin/users] listUsers threw', err)
  }

  // Bereichsnamen: für die Spalte „Bereich“ in „Alle Bereiche“ und für den CSV-Export (PROJ-61)
  const departmentNames = new Map<string, string>()
  const { data: departments } = await service.from('departments').select('id, name')
  for (const d of (departments ?? []) as { id: string; name: string }[]) departmentNames.set(d.id, d.name)

  const now = Date.now()
  const users = (profiles as ProfileRow[]).map((p) => {
    const au = authUsersById.get(p.id)
    const banned = !!(au?.banned_until && new Date(au.banned_until).getTime() > now)
    return {
      id: p.id,
      display_name: p.display_name,
      email: au?.email ?? null,
      role: p.role,
      department_id: p.department_id,
      department_name: p.department_id ? (departmentNames.get(p.department_id) ?? null) : null,
      created_at: p.created_at,
      total_xp: p.total_xp,
      current_streak: activeStreak(
        p.current_streak,
        p.last_session_date,
        new Date(now),
        availableFreezes(p.streak_freezes, p.freeze_credit_week, berlinDay(new Date(now))),
      ),
      last_session_date: p.last_session_date,
      last_sign_in_at: au?.last_sign_in_at ?? null,
      banned,
    }
  })

  return NextResponse.json({ users, scopeIsAll: !isSuperAdmin && scopeIsAll })
}
