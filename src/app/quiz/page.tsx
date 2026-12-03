import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { fetchAllUserAnswers } from '@/lib/quiz-answers'
import { computeWeakQuestionIds } from '@/lib/weak-questions'
import { fetchAllRows } from '@/lib/fetch-all-rows'
import { attachAnswerKey, getLockedQuestionIds } from '@/lib/answer-key'
import type { PostgrestError } from '@supabase/supabase-js'
import { QuizClient, type QuizQuestion } from './quiz-client'
import { QuizRoundClient } from './quiz-round-client'
import type { QuizRoundStart } from '@/lib/quiz-round'
import { JOKER_MAX_PER_ROUND, JOKER_PRICE } from '@/lib/quiz-round'
import { planVariants, toClientQuestion, variantsEnabled } from '@/lib/quiz-round-rules'
import {
  buildSlip,
  cleanupOldRounds,
  eligibilityOf,
  fetchKnownQuestionIds,
  insertRound,
  toSlipSources,
} from '@/lib/quiz-round-server'
import { BrandIcon, BrandName } from '@/components/app-brand'
import { getCurrentDepartment, getDepartmentSubjectIds } from '@/lib/departments-server'
import { NO_DEPARTMENT_ID } from '@/lib/departments'
import { GapsIntro } from '@/components/gaps-intro'
import { GAPS_EXPLANATION } from '@/lib/gaps'
import { subjectPageHref } from '@/lib/learn-library'

const QUIZ_SIZE = 10

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type RawQuestion = {
  id: string
  question_text: string
  explanation: string | null
  difficulty: string
  answer_options: { id: string; option_text: string; display_order: number }[]
}

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; class_level?: string; topic?: string; mode?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { subject: subjectId, class_level, topic, mode } = await searchParams
  const isWeakMode = mode === 'weak'

  // Nur Fragen aus Fächern des eigenen Bereichs (PROJ-23)
  const department = await getCurrentDepartment()
  const departmentSubjectIds = department ? await getDepartmentSubjectIds(department.id) : []
  const classLevel = (department?.classLevels ?? []).map(String).includes(class_level ?? '') ? Number(class_level) : null
  const topicId = topic && UUID_RE.test(topic) ? topic : null

  // ── Resolve subject ───────────────────────────────────────────────────────
  let subject: { id: string; code: string; name: string; color: string } | null = null

  if (subjectId) {
    const { data: subjectData } = await supabase
      .from('subjects')
      .select('id, code, name, color')
      .eq('id', subjectId)
      .single()

    // Fach eines anderen Bereichs → zurück zur Fächerauswahl
    if (!subjectData || !departmentSubjectIds.includes(subjectData.id)) redirect('/subjects')
    subject = subjectData
  }

  // ── Build question pool ───────────────────────────────────────────────────
  // Immer über das Fach verknüpft, damit nur Fragen des eigenen Bereichs kommen
  const selectCols = 'id, question_text, explanation, difficulty, answer_options (id, option_text, display_order), question_subjects!inner(subject_id)'
  const subjectFilter = subjectId ? [subjectId] : departmentSubjectIds.length ? departmentSubjectIds : [NO_DEPARTMENT_ID]

  let rawQuestions: RawQuestion[] | null = null
  let fetchError: unknown = null

  if (isWeakMode) {
    // ── Weak mode: aggregate personal error rates ─────────────────────────
    const { rows: answers } = await fetchAllUserAnswers(supabase, user.id)

    const weakIds = computeWeakQuestionIds(answers).slice(0, 50)

    if (weakIds.length === 0) {
      return (
        <div className="min-h-screen bg-[#111827] flex flex-col">
          <header className="bg-[#1F2937] border-b border-[#4B5563] px-4 py-4">
            <div className="max-w-md mx-auto flex items-center gap-2">
              <Link href="/subjects" className="text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors">
                <ArrowLeft size={20} />
              </Link>
              <BrandIcon className="w-5 h-5 text-[#58CC02]" />
              <span className="font-bold text-[#F9FAFB]"><BrandName /></span>
            </div>
          </header>
          <main className="max-w-md mx-auto px-4 py-16 flex-1 flex flex-col items-center justify-center text-center">
            <Target size={64} className="text-[#58CC02] mb-6" />
            <h1 className="text-2xl font-bold text-[#F9FAFB] mb-3">
              Keine Lücken – stark!
            </h1>
            <p className="text-[#9CA3AF] mb-8 leading-relaxed">
              {subject
                ? `Im Fach „${subject.code}“ hast du gerade keine Lücken.`
                : 'Du hast gerade keine Lücken.'}{' '}
              {GAPS_EXPLANATION}
            </p>
            <div className="flex flex-col gap-3 w-full max-w-xs">
              <Link href={subject ? `/quiz?subject=${subject.id}` : '/quiz'}>
                <Button className="w-full min-h-11 rounded-2xl bg-[#58CC02] hover:bg-[#4CAD02] text-white font-bold px-8 py-5 transition-all duration-200 active:scale-95">
                  Normale Lernrunde starten
                </Button>
              </Link>
              <Link href="/subjects">
                <Button variant="outline" className="w-full min-h-11 rounded-2xl border-[#4B5563] text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#374151] font-semibold px-8 py-5 transition-all duration-200">
                  Fach wählen
                </Button>
              </Link>
            </div>
          </main>
        </div>
      )
    }

    let weakQuery = supabase
      .from('questions')
      .select(selectCols)
      .eq('is_active', true)
      .in('id', weakIds)

    weakQuery = weakQuery.in('question_subjects.subject_id', subjectFilter)
    if (classLevel) {
      weakQuery = weakQuery.or(`class_level.eq.${classLevel},class_level.is.null`)
    }
    if (topicId) {
      weakQuery = weakQuery.eq('topic_id', topicId)
    }

    const { data, error } = await weakQuery
    rawQuestions = data as unknown as RawQuestion[]
    fetchError = error
  } else {
    // ── Normal mode: exclude already-answered questions today ──────────────
    const todayUtc = new Date()
    todayUtc.setUTCHours(0, 0, 0, 0)

    const { data: todayRows } = await supabase
      .from('quiz_answers')
      .select('question_id')
      .eq('user_id', user.id)
      .gte('answered_at', todayUtc.toISOString())

    const answeredTodayIds = [...new Set((todayRows ?? []).map((r) => r.question_id))]

    // Paginate the pool past the 1000-row cap, otherwise large subjects (STG
    // has 1431 active questions) would never draw beyond their first 1000.
    const { rows, error } = await fetchAllRows<RawQuestion>('quiz questions', (from, to) => {
      let query = supabase
        .from('questions')
        .select(selectCols)
        .eq('is_active', true)

      query = query.in('question_subjects.subject_id', subjectFilter)
      if (classLevel) {
        query = query.or(`class_level.eq.${classLevel},class_level.is.null`)
      }
      if (topicId) {
        query = query.eq('topic_id', topicId)
      }
      if (answeredTodayIds.length > 0) {
        query = query.not('id', 'in', `(${answeredTodayIds.join(',')})`)
      }

      // The dynamic selectCols string defeats supabase-js type inference.
      return query.order('id').range(from, to) as unknown as PromiseLike<{
        data: RawQuestion[] | null
        error: PostgrestError | null
      }>
    })
    rawQuestions = rows
    fetchError = error
  }

  if (fetchError) {
    console.error('[QuizPage] fetch questions:', fetchError)
    redirect('/subjects')
  }

  // Questions of a graded assessment that's currently being written stay
  // out of practice (PROJ-21), so their answers can't be looked up here.
  if (rawQuestions && rawQuestions.length > 0) {
    const locked = await getLockedQuestionIds()
    if (locked.size > 0) rawQuestions = rawQuestions.filter((q) => !locked.has(q.id))
  }

  // ── Empty state ───────────────────────────────────────────────────────────
  if (!rawQuestions || rawQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-[#111827] flex flex-col">
        <header className="bg-[#1F2937] border-b border-[#4B5563] px-4 py-4">
          <div className="max-w-md mx-auto flex items-center gap-2">
            <Link href="/subjects" className="text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors">
              <ArrowLeft size={20} />
            </Link>
            <BrandIcon className="w-5 h-5 text-[#58CC02]" />
            <span className="font-bold text-[#F9FAFB]"><BrandName /></span>
          </div>
        </header>
        <main className="max-w-md mx-auto px-4 py-16 flex-1 flex flex-col items-center justify-center text-center">
          <CheckCircle2 size={64} className="text-[#58CC02] mb-6" />
          <h1 className="text-2xl font-bold text-[#F9FAFB] mb-3">
            Alle Fragen für heute erledigt!
          </h1>
          <p className="text-[#9CA3AF] mb-8 leading-relaxed">
            {subject
              ? `Du hast heute alle Fragen im Fach „${subject.code}" beantwortet.`
              : 'Du hast heute alle verfügbaren Fragen beantwortet.'}{' '}
            Komm morgen wieder!
          </p>
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <Link href="/subjects">
              <Button className="w-full rounded-2xl bg-[#58CC02] hover:bg-[#4CAD02] text-white font-bold px-8 py-5 transition-all duration-200 active:scale-95">
                Anderes Fach wählen
              </Button>
            </Link>
            <Link href="/exam">
              <Button variant="outline" className="w-full rounded-2xl border-[#4B5563] text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#374151] font-semibold px-8 py-5 transition-all duration-200">
                Übungsprüfung starten
              </Button>
            </Link>
            <Link href="/leaderboard">
              <Button variant="outline" className="w-full rounded-2xl border-[#4B5563] text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#374151] font-semibold px-8 py-5 transition-all duration-200">
                Rangliste ansehen
              </Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const totalAvailable = rawQuestions.length

  // ── Normales Quiz: Rundenzettel auf dem Server (PROJ-129) ────────────────
  // Der Browser bekommt keine Lösung; jede Antwort prüft der Server einzeln.
  if (!isWeakMode) {
    const roundStart = await createQuizRound(user.id, shuffle(rawQuestions).slice(0, QUIZ_SIZE), {
      subjectId: subject?.id ?? null,
      classLevel,
      topicId,
    })
    if (roundStart) {
      return (
        <QuizRoundClient
          start={roundStart}
          subject={subject ?? { id: 'mixed', code: 'Gemischt', name: 'Gemischtes Lernen', color: '#58CC02' }}
          totalAvailable={totalAvailable}
        />
      )
    }
    // Zettel ließ sich nicht anlegen → wie bisher weiterspielen lassen
    console.error('[QuizPage] Rundenzettel fehlgeschlagen, alter Ablauf')
  }

  // ── Shuffle + limit (Lücken schließen, Rückfall) ──────────────────────────
  // The answer key is merged in server-side for just the picked questions —
  // students can't SELECT answer_options.is_correct directly any more.
  const picked = await attachAnswerKey(shuffle(rawQuestions).slice(0, QUIZ_SIZE))
  const questions: QuizQuestion[] = picked
    .map((q) => ({
      id: q.id,
      question_text: q.question_text,
      explanation: q.explanation,
      difficulty: q.difficulty,
      answer_options: shuffle(q.answer_options ?? []),
    }))

  const weakSubjectFallback = {
    id: 'weak',
    code: 'Lücken',
    name: 'Lücken schließen',
    color: '#FF9600',
  }

  const mixedFallback = {
    id: 'mixed',
    code: 'Gemischt',
    name: 'Gemischtes Lernen',
    color: '#58CC02',
  }

  const round = (
    <QuizClient
      questions={questions}
      subject={subject ?? (isWeakMode ? weakSubjectFallback : mixedFallback)}
      subjectId={subjectId ?? null}
      totalAvailable={totalAvailable}
    />
  )

  // PROJ-147 (B94): erst erklären, was Lücken sind
  if (isWeakMode) {
    return (
      <GapsIntro count={totalAvailable} backHref={subject ? subjectPageHref(subject.code) : '/'}>
        {round}
      </GapsIntro>
    )
  }
  return round
}

/**
 * PROJ-129: Rundenzettel für eine normale Quiz-Runde anlegen. Varianten nur
 * bei eingeschaltetem Hauptschalter und bei Fragen, die der Spieler schon
 * klassisch richtig beantwortet hat. Gibt null zurück, wenn etwas schiefgeht.
 */
async function createQuizRound(
  userId: string,
  picked: RawQuestion[],
  pool: { subjectId: string | null; classLevel: number | null; topicId: string | null },
): Promise<QuizRoundStart | null> {
  try {
    const service = createServiceClient()
    const variants = variantsEnabled()
    const [sources, known, profileRes] = await Promise.all([
      toSlipSources(picked),
      variants ? fetchKnownQuestionIds(service, userId, picked.map((q) => q.id)) : Promise.resolve(new Set<string>()),
      service.from('profiles').select('coin_balance').eq('id', userId).single(),
      cleanupOldRounds(service, userId),
    ])
    if (sources.length === 0) return null

    const forms = variants
      ? planVariants(sources.map((s) => ({ known: known.has(s.id), eligibility: eligibilityOf(s) })))
      : sources.map(() => 'classic' as const)
    const slip = buildSlip(sources, forms, variants)
    const roundId = await insertRound(service, {
      user_id: userId,
      kind: 'quiz',
      subject_id: pool.subjectId,
      class_level: pool.classLevel,
      topic_id: pool.topicId,
      slip,
    })
    if (!roundId) return null

    return {
      round_id: roundId,
      questions: slip.questions.map(toClientQuestion),
      coin_balance: (profileRes.data?.coin_balance as number | null) ?? 0,
      joker: { enabled: variants, price: JOKER_PRICE, max_per_round: JOKER_MAX_PER_ROUND },
    }
  } catch (err) {
    console.error('[QuizPage] createQuizRound:', err)
    return null
  }
}
