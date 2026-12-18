import { activeStreak } from '@/lib/streak'
import { availableFreezes, berlinDay } from '@/lib/streak-rules'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, IdCard, User } from 'lucide-react'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { XpLevelBadge } from '@/components/xp-level-badge'
import { StreakBadge } from '@/components/streak-badge'
import { XpProgressBar } from '@/components/xp-progress-bar'
import { BadgeGallery, type UnlockedBadge } from '@/components/badge-gallery'
import { fetchBadgeDefinitions, toBadgeDisplay, type BadgeDisplay } from '@/lib/badges'
import { BetriebVorschau } from '@/components/betrieb-vorschau'
import { LeaderboardOptOutToggle } from '@/components/leaderboard-opt-out-toggle'
import { PseudonymSettings } from '@/components/pseudonym-settings'
import { ReminderToggle } from '@/components/reminder-toggle'
import { isTeacherRole } from '@/lib/roles'
import { AreaSwitcher } from '@/components/area-switcher'
import { getLinkContext, LINKED_DEPARTMENT_CODE } from '@/lib/linked-account'
import { OverallStatsRow } from '@/components/overall-stats-row'
import { MyQuestionReportsList } from '@/components/my-question-reports'
import { DuellBilanzKarte } from '@/components/duell/duell-bilanz-karte'
import { DuellErlaubenToggle } from '@/components/duell/duell-erlauben-toggle'
import { BesucheErlaubenToggle } from '@/components/betrieb-besuch/besuche-erlauben-toggle'
import { WeekActivityDots } from '@/components/week-activity-dots'
import { fetchAllUserAnswers } from '@/lib/quiz-answers'
import { buildLast7Days, toBerlinDateStr } from '@/lib/home-today'

export default async function ProfilePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch profile data
  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, pseudonym, show_real_name, total_xp, current_streak, last_session_date, leaderboard_opt_out, department_id, role, streak_freezes, freeze_credit_week')
    .eq('id', user.id)
    .single()

  const displayName = (profile?.display_name as string | null) ?? user.email?.split('@')[0] ?? 'Azubi'
  const pseudonym = (profile?.pseudonym as string | null) ?? 'Unbekannt'
  const showRealName = (profile?.show_real_name as boolean | null) ?? false
  const totalXp = (profile?.total_xp as number | null) ?? 0
  const now = new Date()
  const streakFreezes = availableFreezes(
    profile?.streak_freezes as number | null,
    profile?.freeze_credit_week as string | null,
    berlinDay(now),
  )
  const currentStreak = activeStreak(profile?.current_streak as number | null, profile?.last_session_date as string | null, now, streakFreezes)
  const leaderboardOptOut = (profile?.leaderboard_opt_out as boolean | null) ?? false

  // Lehrer-Rollen sehen hier nur eine kurze Spielkarte (PROJ-50); ihr Profil liegt unter „Mein Konto“
  const isTeacher = isTeacherRole(profile?.role)

  // Gesamtstatistik und Wochenaktivität (PROJ-41, vorher auf der Startseite)
  const weekStart = new Date(now.getTime() - 7 * 86_400_000)
  const [{ rows: answers }, sessionsResult, blitzResult] = isTeacher
    ? [{ rows: [] as Awaited<ReturnType<typeof fetchAllUserAnswers>>['rows'] }, { data: null }, { data: null }]
    : await Promise.all([
        fetchAllUserAnswers(supabase, user.id),
        supabase.from('quiz_sessions').select('completed_at').eq('user_id', user.id).gte('completed_at', weekStart.toISOString()),
        supabase.from('blitz_rounds').select('calendar_day').eq('user_id', user.id).gte('calendar_day', toBerlinDateStr(weekStart)),
      ])
  const totalCorrect = answers.filter((a) => a.is_correct).length
  const totalWrong = answers.length - totalCorrect
  const accuracy = answers.length > 0 ? Math.round((totalCorrect / answers.length) * 100) : 0
  const learnedDates = new Set([
    ...(sessionsResult.data ?? []).map((r) => toBerlinDateStr(new Date(r.completed_at as string))),
    ...(blitzResult.data ?? []).map((r) => r.calendar_day as string),
  ])
  const weekActivity = buildLast7Days(now, learnedDates)

  // PROJ-160: eigene Abfrage, damit ein Fehler hier nie das Profil leert
  const { data: duelSetting } = isTeacher
    ? { data: null }
    : await supabase.from('profiles').select('duel_challenges_allowed').eq('id', user.id).maybeSingle()
  const duelAllowed = (duelSetting?.duel_challenges_allowed as boolean | null) ?? true

  // PROJ-162: eigene Abfrage, damit ein Fehler (z. B. Spalte noch nicht da) nie das Profil leert
  const { data: besuchSetting } = isTeacher
    ? { data: null }
    : await supabase.from('profiles').select('betrieb_besuche_erlaubt').eq('id', user.id).maybeSingle()
  const besucheAllowed = (besuchSetting?.betrieb_besuche_erlaubt as boolean | null) ?? true

  // Fetch unlocked badges
  const { data: userBadgeRows } = isTeacher
    ? { data: null }
    : await supabase.from('user_badges').select('badge_id, unlocked_at').eq('user_id', user.id).order('unlocked_at', { ascending: true })

  const unlockedBadges: UnlockedBadge[] = (userBadgeRows ?? []).map((r) => ({
    badge_id: r.badge_id as string,
    unlocked_at: r.unlocked_at as string,
  }))

  // Badges des eigenen Fachbereichs (PROJ-22)
  let badgeDefinitions: BadgeDisplay[] = []
  if (!isTeacher) {
    try {
      const defs = await fetchBadgeDefinitions(supabase, (profile?.department_id as string | null) ?? null)
      badgeDefinitions = defs.map(toBadgeDisplay)
    } catch (err) {
      console.error('[profile] badge definitions:', err)
    }
  }

  // Bereichs-Umschalter nur für Super-Admin und dessen Zweitkonto (PROJ-29)
  let areaSwitch: { current: 'main' | 'linked'; mainName: string; linkedName: string } | null = null
  try {
    const service = createServiceClient()
    const link = await getLinkContext(service, user.id)
    if (link) {
      let mainDepartmentId = (profile?.department_id as string | null) ?? null
      if (link.current === 'linked') {
        const { data: main } = await service.from('profiles').select('department_id').eq('id', link.mainUserId).maybeSingle()
        mainDepartmentId = (main as { department_id: string | null } | null)?.department_id ?? null
      }
      const { data: departments } = await service.from('departments').select('id, code, name').limit(50)
      const rows = (departments ?? []) as { id: string; code: string; name: string }[]
      areaSwitch = {
        current: link.current,
        mainName: rows.find((d) => d.id === mainDepartmentId)?.name ?? 'Hauptkonto',
        linkedName: rows.find((d) => d.code === LINKED_DEPARTMENT_CODE)?.name ?? 'Tourismus',
      }
    }
  } catch (err) {
    console.error('[profile] area switch:', err)
  }

  return (
    <div className="min-h-screen bg-[#111827] flex flex-col">
      {/* Header */}
      <header className="bg-[#1F2937] border-b border-[#4B5563] px-4 py-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <span className="font-semibold text-[#F9FAFB]">Profil</span>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 w-full space-y-5">
        {areaSwitch && (
          <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5">
            <AreaSwitcher {...areaSwitch} />
          </div>
        )}

        {/* Profile card */}
        <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5">
          <div className="flex items-center gap-4 mb-4">
            {/* Avatar */}
            <div className="w-14 h-14 rounded-full bg-[#374151] border-2 border-[#4B5563] flex items-center justify-center flex-shrink-0">
              <User size={28} className="text-[#9CA3AF]" />
            </div>

            {/* Name + badges */}
            <div className="flex-1 min-w-0">
              <p className="font-bold text-[#F9FAFB] text-lg truncate">{displayName}</p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <XpLevelBadge totalXp={totalXp} />
                <StreakBadge streak={currentStreak} variant="pill" />
              </div>
            </div>
          </div>

          {/* XP progress */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#9CA3AF]">
              <span>{totalXp.toLocaleString('de-DE')} XP gesamt</span>
            </div>
            <XpProgressBar totalXp={totalXp} />
          </div>
        </div>

        {isTeacher && (
          <Link
            href="/admin/konto"
            className="flex min-h-11 items-center gap-3 bg-[#1F2937] border border-[#4B5563] rounded-2xl p-4 transition-all duration-200 hover:border-[#58CC02]/60 active:scale-95"
          >
            <IdCard size={20} className="text-[#58CC02] flex-shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-[#F9FAFB]">Dein Lehrkraft-Profil</span>
              <span className="block text-xs text-[#9CA3AF]">Fächer, Aufgaben, Anmeldung und Einstellungen findest du unter „Mein Konto“.</span>
            </span>
            <ChevronRight size={18} className="text-[#9CA3AF] flex-shrink-0" />
          </Link>
        )}

        {!isTeacher && answers.length > 0 && (
          <OverallStatsRow totalCorrect={totalCorrect} totalWrong={totalWrong} accuracyPercent={accuracy} />
        )}

        {!isTeacher && (
          <>
            <WeekActivityDots weekActivity={weekActivity} />

            {/* Badge gallery */}
            <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5">
              <BadgeGallery definitions={badgeDefinitions} unlockedBadges={unlockedBadges} />
            </div>

            {/* Duell-Bilanz (PROJ-159) */}
            <DuellBilanzKarte />

            {/* PROJ-160: „Andere dürfen mich herausfordern“ */}
            <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5">
              <DuellErlaubenToggle initialAllowed={duelAllowed} />
              {/* PROJ-162: „Andere dürfen meinen Betrieb ansehen“ */}
              <div className="mt-4 border-t border-[#374151] pt-4">
                <BesucheErlaubenToggle initialAllowed={besucheAllowed} />
              </div>
            </div>
          </>
        )}

        {/* Mein Betrieb (PROJ-34; ersetzt die flache Hof-Galerie, die für Bereiche ohne Aufbau-Welt bleibt) */}
        <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5">
          <BetriebVorschau />
        </div>

        {/* Gemeldete Fragen und ihr Stand (PROJ-72) */}
        <MyQuestionReportsList />

        {/* Erinnerung (PROJ-18) */}
        {!isTeacher && (
          <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F9FAFB]">Erinnerung</h2>
            <ReminderToggle />
          </div>
        )}

        {/* Privacy settings — bei Lehrer-Rollen unter „Mein Konto“ */}
        {!isTeacher && (
          <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5 space-y-5">
            <h2 className="text-sm font-semibold text-[#F9FAFB]">Rangliste</h2>
            <PseudonymSettings initialPseudonym={pseudonym} initialShowRealName={showRealName} />
            <div className="border-t border-[#374151] pt-4">
              <LeaderboardOptOutToggle initialOptOut={leaderboardOptOut} />
              {/* PROJ-159: Duelle brauchen einen Namen, auch ohne Rangliste */}
              <p className="mt-3 text-xs text-[#9CA3AF]">
                Duelle: Auch wenn du dich in der Rangliste ausblendest, sehen Duell-Gegner dein Pseudonym. Sonst wäre ein Duell sinnlos.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
