import { activeStreak } from '@/lib/streak'
import { FREEZE_MAX, availableFreezes, berlinDay, streakStatus } from '@/lib/streak-rules'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-server'
import { getCurrentDepartment, getCurrentDepartmentSubjectIds } from '@/lib/departments-server'
import { NO_DEPARTMENT_ID } from '@/lib/departments'
import { fetchAllUserAnswers } from '@/lib/quiz-answers'
import { fetchLearnQuestions } from '@/lib/subject-questions'
import { PROGRESS_EXPLANATION, subjectProgress } from '@/lib/learn-library'
import { getSelectedClassLevel } from '@/lib/learn-library-server'
import { computeWeakQuestionIds, isNeutralAnswer } from '@/lib/weak-questions'
import { PlayerMenu } from '@/components/player-menu'
import {
  isTeacherRole,
  NO_ACCESS_MESSAGE,
  NO_ACCESS_PARAM,
  PLAYER_VIEW_COOKIE,
  PLAYER_VIEW_PARAM,
  PLAYER_VIEW_VALUE,
  shouldRedirectTeacherHome,
  TEACHER_HOME_PATH,
} from '@/lib/roles'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { OnboardingCard } from '@/components/onboarding-card'
import { InfoHint, StatPill } from '@/components/stat-pill'
import { gapsLabel } from '@/lib/gaps'
import { daysInRow, daysWord, freezeHoldsText, freezeStock, freezeWord, streakNudge } from '@/lib/streak-text'
import { compactNumber, currencyWord } from '@/lib/stat-format'
import { BlitzRoundTile } from '@/components/blitz-round-card'
import { StarterCoinsBanner } from '@/components/starter-coins-banner'
import { HeuteDuell } from '@/components/duell/heute-duell'
import { HeuteBesuche } from '@/components/betrieb-besuch/heute-besuche'
import { TodayWeekDots } from '@/components/today-week-dots'
import { TodayHeroCard } from '@/components/today-hero-card'
import { SubjectRings, type SubjectRing } from '@/components/subject-rings'
import { getLevelFromXp, getXpWithinLevel, getXpCostOfLevel, getProgressPercent, MAX_LEVEL } from '@/lib/xp-utils'
import {
  buildCurrentWeek,
  continueHref,
  countAnsweredToday,
  pickContinueTarget,
  toBerlinDateStr,
} from '@/lib/home-today'
import { cn } from '@/lib/utils'
import { ReportFeedbackCard } from '@/components/my-question-reports'
import { Zap, Flame, Target, ShieldAlert, Coins, Snowflake } from 'lucide-react'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const noAccess = params[NO_ACCESS_PARAM] !== undefined
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const department = await getCurrentDepartment()

  const now = new Date()
  const today = toBerlinDateStr(now)
  const week = buildCurrentWeek(now, new Set())
  const weekStart = week[0].dateStr

  // ── Parallel data fetching ────────────────────────────────────────────────
  const [profileResult, subjectsResult, learnQuestions, { rows: answers }, sessionsResult, blitzResult, lastSessionResult] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('display_name, role, total_xp, current_streak, last_session_date, coin_balance, streak_freezes, freeze_credit_week')
        .eq('id', user.id)
        .single(),

      // Nur Fächer des eigenen Bereichs (PROJ-23)
      supabase.from('subjects').select('id, code, name, color, icon_name').eq('department_id', department?.id ?? NO_DEPARTMENT_ID).eq('is_active', true).order('code'),

      // PROJ-147 (B97): dieselben Lernfragen wie Fachliste und Fachseite
      getCurrentDepartmentSubjectIds().then((ids) => fetchLearnQuestions(supabase, ids)),

      fetchAllUserAnswers(supabase, user.id),

      // Lerntage der laufenden Woche (ein Tag Puffer wegen der Zeitzone)
      supabase
        .from('quiz_sessions')
        .select('completed_at')
        .eq('user_id', user.id)
        .gte('completed_at', new Date(Date.parse(`${weekStart}T00:00:00Z`) - 86_400_000).toISOString()),

      supabase
        .from('blitz_rounds')
        .select('calendar_day, correct_count')
        .eq('user_id', user.id)
        .gte('calendar_day', weekStart),

      // Letzte Runde mit Fach — Ziel für „Weiterlernen“
      supabase
        .from('quiz_sessions')
        .select('id, subject_id')
        .eq('user_id', user.id)
        .not('subject_id', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])

  // ── Profile ───────────────────────────────────────────────────────────────
  const profile = profileResult.data

  // Lehrkräfte starten im Lehrkräfte-Bereich — die Spielansicht nur auf eigenen Wunsch
  const playerViewOpened =
    params[PLAYER_VIEW_PARAM] === PLAYER_VIEW_VALUE ||
    (await cookies()).get(PLAYER_VIEW_COOKIE)?.value === '1'
  if (shouldRedirectTeacherHome(profile?.role, playerViewOpened ? '1' : undefined)) {
    redirect(TEACHER_HOME_PATH)
  }
  const totalXp = (profile?.total_xp as number) ?? 0
  const coinBalance = (profile?.coin_balance as number | null) ?? 0
  const currencyName = department?.currencyName ?? 'Münzen'
  const hofName = department?.hofName ?? 'Hof'
  // PROJ-158: Freezes halten die Flamme an, solange sie die verpassten Tage abdecken
  const streakFreezes = availableFreezes(
    profile?.streak_freezes as number | null,
    profile?.freeze_credit_week as string | null,
    berlinDay(now),
  )
  const currentStreak = activeStreak(profile?.current_streak as number, profile?.last_session_date as string | null, now, streakFreezes)
  const freezesNeeded = streakStatus(
    profile?.current_streak as number | null,
    profile?.last_session_date as string | null,
    streakFreezes,
    berlinDay(now),
  ).freezesNeeded
  const displayName = profile?.display_name ?? user.email?.split('@')[0] ?? 'Lernender'
  const showTeacherArea = isTeacherRole(profile?.role)
  const hasSessions = answers.length > 0

  const level = getLevelFromXp(totalXp)
  const levelPercent = getProgressPercent(totalXp)
  const xpToNextLevel = getXpCostOfLevel(level) - getXpWithinLevel(totalXp)

  // ── Woche & Tagesziel ─────────────────────────────────────────────────────
  const blitzRows = (blitzResult.data ?? []) as { calendar_day: string; correct_count: number }[]
  const learnedDates = new Set([
    ...(sessionsResult.data ?? []).map((s) => toBerlinDateStr(new Date(s.completed_at as string))),
    ...blitzRows.map((r) => r.calendar_day),
  ])
  const weekDays = buildCurrentWeek(now, learnedDates)
  const learnedToday = learnedDates.has(today)
  // Die Blitzrunde speichert keine Einzelantworten — sie zählt mit ihren richtigen
  const blitzToday = blitzRows.find((r) => r.calendar_day === today)?.correct_count ?? 0
  const answeredToday = countAnsweredToday(answers, now) + blitzToday

  // ── Fächer ────────────────────────────────────────────────────────────────
  const subjectRows = subjectsResult.data ?? []
  const activeIdsBySubject = new Map<string, string[]>()
  for (const q of learnQuestions) {
    const list = activeIdsBySubject.get(q.subjectId)
    if (list) list.push(q.id)
    else activeIdsBySubject.set(q.subjectId, [q.id])
  }
  // Gleiche Stufe wie in der Lernbibliothek, damit alle Stellen denselben Wert zeigen
  const classLevel = await getSelectedClassLevel(department?.classLevels ?? [])
  // PROJ-129: Richtig/Falsch und Joker zählen nicht als „gekannt“
  const correctIds = new Set(answers.filter((a) => a.is_correct && !isNeutralAnswer(a)).map((a) => a.question_id))

  const rings: SubjectRing[] = subjectRows.map((s) => {
    const progress = subjectProgress(learnQuestions, s.id, classLevel, correctIds)
    return {
      id: s.id,
      code: s.code,
      name: s.name,
      color: s.color,
      iconName: s.icon_name as string | null,
      correctPercent: progress.percent,
      hasQuestions: progress.total > 0,
    }
  })

  const weakCount = computeWeakQuestionIds(answers).length

  // ── Weiterlernen ──────────────────────────────────────────────────────────
  let continueTarget: { href: string; label: string } | null = null
  const lastSession = lastSessionResult.data as { id: string; subject_id: string | null } | null
  if (lastSession?.subject_id) {
    const { data: sessionAnswers } = await supabase
      .from('quiz_answers')
      .select('questions(topic_id)')
      .eq('session_id', lastSession.id)
    const topicIds = ((sessionAnswers ?? []) as unknown as { questions: { topic_id: string | null } | null }[]).map(
      (r) => r.questions?.topic_id ?? null,
    )
    const target = pickContinueTarget(lastSession.subject_id, topicIds, subjectRows)

    if (target) {
      // Gibt es heute noch unbeantwortete Fragen? (Das Quiz blendet ab UTC-Mitternacht aus.)
      const todayUtc = new Date(now)
      todayUtc.setUTCHours(0, 0, 0, 0)
      const answeredTodayIds = new Set(
        answers.filter((a) => new Date(a.answered_at) >= todayUtc).map((a) => a.question_id),
      )
      let pool = activeIdsBySubject.get(target.subjectId) ?? []
      let label = subjectRows.find((s) => s.id === target.subjectId)?.name ?? ''

      if (target.topicId) {
        const [{ data: topicQuestions }, { data: topic }] = await Promise.all([
          supabase.from('questions').select('id').eq('topic_id', target.topicId).eq('is_active', true),
          supabase.from('topics').select('name').eq('id', target.topicId).maybeSingle(),
        ])
        const inTopic = new Set((topicQuestions ?? []).map((q) => q.id as string))
        pool = pool.filter((id) => inTopic.has(id))
        label = (topic?.name as string | undefined) ?? label
      }

      if (pool.some((id) => !answeredTodayIds.has(id))) {
        continueTarget = { href: continueHref(target), label: `${target.subjectCode} · ${label}` }
      }
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#111827]">
      {/* Statusleiste */}
      <header className="sticky top-0 z-10 bg-[#111827]/90 backdrop-blur px-4 py-2">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          {/* PROJ-147 (B96): jede Zahl mit Wort und Erklärung beim Antippen */}
          <div className="flex min-w-0 items-center gap-0.5">
            <StatPill
              icon={<Flame size={14} className={currentStreak > 0 ? 'text-[#FF9600]' : 'text-[#6B7280]'} />}
              value={String(currentStreak)}
              word={daysWord(currentStreak)}
              ariaLabel={`${currentStreak} ${daysWord(currentStreak)} Streak`}
              title="Deine Serie"
              text={
                currentStreak > 0
                  ? `Du lernst seit ${daysInRow(currentStreak)}. Eine Runde am Tag hält die Serie am Leben.`
                  : 'Lern heute eine Runde, dann startet deine Serie mit 1 Tag.'
              }
              goal={currentStreak > 0 && !learnedToday ? `Lern heute, dann sind es ${daysInRow(currentStreak + 1)}.` : undefined}
            />
            {/* PROJ-158: Freeze-Vorrat neben der Flamme */}
            <StatPill
              icon={<Snowflake size={14} className={streakFreezes > 0 ? 'text-[#1CB0F6]' : 'text-[#6B7280]'} />}
              value={String(streakFreezes)}
              word={freezeWord(streakFreezes)}
              ariaLabel={freezeStock(streakFreezes, FREEZE_MAX)}
              title="Freeze – schützt deine Serie"
              text={
                freezesNeeded > 0
                  ? freezeHoldsText(freezesNeeded)
                  : 'Verpasst du einen Tag, springt ein Freeze ein und deine Serie bleibt. Jede Woche bekommst du einen gratis, höchstens 2 auf Vorrat.'
              }
              goal={streakFreezes < FREEZE_MAX ? 'Im Shop kannst du einen Freeze kaufen.' : 'Dein Vorrat ist voll.'}
            />
            <StatPill
              icon={<Zap size={14} className="text-[#58CC02]" />}
              value={compactNumber(totalXp)}
              word="XP"
              ariaLabel={`${totalXp.toLocaleString('de-DE')} XP`}
              title="XP – deine Erfahrungspunkte"
              text="XP bekommst du für richtige Antworten. Mit genug XP steigst du ein Level auf."
              goal={level >= MAX_LEVEL ? 'Du hast das höchste Level erreicht.' : `Noch ${xpToNextLevel.toLocaleString('de-DE')} XP bis Level ${level + 1}`}
            />
            <StatPill
              icon={<Coins size={14} className="text-[#FFD700]" />}
              value={compactNumber(coinBalance)}
              word={currencyWord(currencyName)}
              ariaLabel={`${coinBalance.toLocaleString('de-DE')} ${currencyName}`}
              title={currencyName}
              text={`${currencyName} bekommst du für Lernrunden und die Blitzrunde. Im Shop tauschst du sie gegen Dinge für deinen ${hofName}.`}
              goal={coinBalance === 0 ? `Tipp: Die Blitzrunde bringt jeden Tag ${currencyName}.` : undefined}
            />
          </div>
          <PlayerMenu displayName={displayName} showTeacherArea={showTeacherArea} />
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-3 pb-6 space-y-6">
        {/* Erklärung, wenn jemand ohne Berechtigung (oder nach Entzug der Rolle) im Lehrkräfte-Bereich landen wollte */}
        {noAccess && (
          <Alert className="rounded-2xl border-[#FF9600]/50 bg-[#FF9600]/10 text-[#F9FAFB]">
            <ShieldAlert className="size-5 text-[#FF9600]" />
            <AlertDescription className="text-[#F9FAFB]">
              {NO_ACCESS_MESSAGE} Falls du Lehrkraft bist, frag bitte die Administration.
            </AlertDescription>
          </Alert>
        )}
        {/* Rückmeldung auf gemeldete Fragen (PROJ-72/73), nur wenn es etwas Neues gibt */}
        <ReportFeedbackCard />
        {/* Begrüßung & Woche */}
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F9FAFB] truncate">Hallo, {displayName} 👋</h1>
            {streakNudge(currentStreak, learnedToday) && (
              <p className="mt-1 text-sm text-[#FF9600]">{streakNudge(currentStreak, learnedToday)}</p>
            )}
          </div>
          <TodayWeekDots days={weekDays} />
        </section>

        {/* Onboarding card — only for new users */}
        {!hasSessions && <OnboardingCard displayName={displayName} />}

        {/* Starter-coins hint (PROJ-19) — shown once per account */}
        <StarterCoinsBanner />

        <TodayHeroCard
          answeredToday={answeredToday}
          level={level}
          levelPercent={levelPercent}
          xpToNextLevel={xpToNextLevel}
          isMaxLevel={level >= MAX_LEVEL}
          continueTarget={continueTarget}
        />

        {/* Duell: Karten für wartende Duelle und Ergebnisse, dazu der Einstieg (PROJ-159) */}
        <HeuteDuell darfSpielen={profile?.role === 'student'} />

        {/* Besuch in deinem Betrieb (PROJ-162): nur wenn es Besuche gab */}
        {profile?.role === 'student' && <HeuteBesuche />}

        {/* Nebenaktionen */}
        <div className="grid grid-cols-2 gap-3">
          <BlitzRoundTile />
          {weakCount > 0 ? (
            <Link
              href="/quiz?mode=weak"
              aria-label={`${gapsLabel(weakCount)}: Fragen, die du zuletzt falsch beantwortet hast. Jetzt üben`}
              className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-[#FF9600]/40 bg-[#FF9600]/10 px-3 py-3 transition-all duration-200 hover:bg-[#FF9600]/15 active:scale-95"
            >
              <GapsContent weakCount={weakCount} />
            </Link>
          ) : (
            <div
              aria-disabled
              className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-[#374151] bg-[#1F2937]/50 px-3 py-3 opacity-70"
            >
              <GapsContent weakCount={0} />
            </div>
          )}
        </div>

        {/* Fächer */}
        {rings.length > 0 && (
          <section>
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#F9FAFB]">Deine Fächer</h2>
              <div className="flex items-center gap-1">
                <InfoHint label="Was zählt?" title="Was heißt „gelernt“?" text={PROGRESS_EXPLANATION} />
                <Link href="/subjects" className="inline-flex min-h-11 items-center text-xs font-semibold text-[#1CB0F6]">
                  Alle anzeigen
                </Link>
              </div>
            </div>
            <SubjectRings subjects={rings} />
          </section>
        )}
      </main>
    </div>
  )
}

function GapsContent({ weakCount }: { weakCount: number }) {
  const active = weakCount > 0
  return (
    <>
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          active ? 'bg-[#FF9600]/20' : 'bg-[#374151]',
        )}
      >
        <Target className={cn('size-5', active ? 'text-[#FF9600]' : 'text-[#6B7280]')} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-[#F9FAFB] truncate">{active ? gapsLabel(weakCount) : 'Keine Lücken'}</span>
        <span className="block text-xs leading-snug text-[#9CA3AF]">
          {active ? 'Falsch Beantwortetes üben' : 'Stark! 💪'}
        </span>
      </span>
    </>
  )
}
