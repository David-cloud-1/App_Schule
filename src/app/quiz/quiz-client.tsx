'use client'

import { RUNDE_FRAGE, useVerlassenFrage } from '@/hooks/use-verlassen-frage'
import { useState } from 'react'
import { LeaveRoundLink } from '@/components/quiz-round/leave-round-link'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, XCircle, Zap, Coins, Trophy, RotateCcw, Flame, Loader2, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { LevelUpDialog } from '@/components/level-up-dialog'
import { BadgeUnlockModal } from '@/components/badge-unlock-modal'
import { XpLevelBadge } from '@/components/xp-level-badge'
import { ReportQuestionButton } from '@/components/report-question-button'
import { ReminderOptInCard } from '@/components/reminder-opt-in-card'
import { getLevelFromXp } from '@/lib/xp-utils'
import type { BadgeDisplay } from '@/lib/badges'
import { cn } from '@/lib/utils'

export interface QuizQuestion {
  id: string
  question_text: string
  explanation: string | null
  difficulty: string
  answer_options: {
    id: string
    option_text: string
    is_correct: boolean
    display_order: number
  }[]
}

interface Subject {
  id: string
  code: string
  name: string
  color: string
}

interface SessionAnswer {
  question_id: string
  selected_option_id: string
  is_correct: boolean
}

interface SessionResult {
  xp_earned: number
  new_total_xp: number
  new_streak: number
  leveled_up: boolean
  old_level: number
  new_level: number
  new_badges: string[]
  new_badge_details?: BadgeDisplay[]
  // Added by PROJ-19 (Frachtmünzen) — optional until /backend returns it, so
  // this screen degrades gracefully in the meantime.
  coins_earned?: number
}

interface QuizClientProps {
  questions: QuizQuestion[]
  subject: Subject
  subjectId: string | null
  totalAvailable: number
}

type Phase = 'active' | 'feedback' | 'summary'

function QuestionReviewItem({
  question,
  index,
  answer,
}: {
  question: QuizQuestion
  index: number
  answer: SessionAnswer | undefined
}) {
  const [expanded, setExpanded] = useState(false)

  const isCorrect = answer?.is_correct ?? false
  const options = [...question.answer_options].sort(
    (a, b) => a.display_order - b.display_order,
  )

  return (
    <div
      className={cn(
        'bg-[#1F2937] border rounded-2xl overflow-hidden',
        isCorrect ? 'border-[#58CC02]/40' : 'border-[#FF4B4B]/40',
      )}
    >
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#374151]"
      >
        {isCorrect ? (
          <CheckCircle2 size={18} className="text-[#58CC02] mt-0.5 shrink-0" />
        ) : (
          <XCircle size={18} className="text-[#FF4B4B] mt-0.5 shrink-0" />
        )}
        <p className="flex-1 min-w-0 text-sm text-[#F9FAFB] leading-snug">
          <span className="text-[#9CA3AF] mr-1">{index + 1}.</span>
          {question.question_text}
        </p>
        {expanded ? (
          <ChevronUp size={16} className="text-[#9CA3AF] mt-0.5 shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-[#9CA3AF] mt-0.5 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-1 flex flex-col gap-2">
          {options.map((option) => {
            const isSelected = option.id === answer?.selected_option_id

            let optionClass = 'bg-[#111827] border-[#374151] text-[#6B7280]'
            if (option.is_correct) {
              optionClass = 'bg-[#58CC02]/10 border-[#58CC02] text-[#58CC02]'
            } else if (isSelected) {
              optionClass = 'bg-[#FF4B4B]/10 border-[#FF4B4B] text-[#FF4B4B]'
            }

            return (
              <div
                key={option.id}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-sm flex items-start gap-2',
                  optionClass,
                )}
              >
                {option.is_correct ? (
                  <CheckCircle2 size={16} className="text-[#58CC02] mt-0.5 shrink-0" />
                ) : isSelected ? (
                  <XCircle size={16} className="text-[#FF4B4B] mt-0.5 shrink-0" />
                ) : (
                  <span className="w-4 shrink-0" />
                )}
                <span className="flex-1 min-w-0 leading-snug">{option.option_text}</span>
                {isSelected && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF] mt-0.5 shrink-0">
                    Deine Antwort
                  </span>
                )}
              </div>
            )
          })}

          {question.explanation && (
            <p className="text-xs text-[#9CA3AF] leading-relaxed mt-1">
              {question.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function QuestionReview({
  questions,
  sessionAnswers,
}: {
  questions: QuizQuestion[]
  sessionAnswers: SessionAnswer[]
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="w-full mb-6">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between bg-[#1F2937] border border-[#4B5563] rounded-2xl px-4 py-3 text-sm font-semibold text-[#F9FAFB] transition-colors hover:bg-[#374151]"
      >
        <span>Fragenübersicht</span>
        {open ? <ChevronUp size={16} className="text-[#9CA3AF]" /> : <ChevronDown size={16} className="text-[#9CA3AF]" />}
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-2">
          {questions.map((q, i) => (
            <QuestionReviewItem
              key={q.id}
              question={q}
              index={i}
              answer={sessionAnswers.find((a) => a.question_id === q.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

const QUIZ_SIZE = 10

async function saveSession(
  subjectId: string | null,
  answers: SessionAnswer[],
): Promise<SessionResult | null> {
  try {
    const res = await fetch('/api/quiz/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject_id: subjectId, answers }),
    })
    if (!res.ok) return null
    return (await res.json()) as SessionResult
  } catch (err) {
    console.error('[QuizClient] Failed to save session:', err)
    return null
  }
}

export function QuizClient({ questions, subject, subjectId, totalAvailable }: QuizClientProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('active')
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [hasAnswered, setHasAnswered] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const [sessionAnswers, setSessionAnswers] = useState<SessionAnswer[]>([])
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null)
  const [showLevelUp, setShowLevelUp] = useState(false)
  const [badgeQueue, setBadgeQueue] = useState<BadgeDisplay[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  useVerlassenFrage(phase !== 'summary' && (currentIndex > 0 || hasAnswered) ? RUNDE_FRAGE : null)

  const totalQuestions = questions.length
  const currentQuestion = questions[currentIndex]
  const correctCount = results.filter(Boolean).length

  function handleSelectAnswer(optionId: string) {
    if (hasAnswered) return
    const option = currentQuestion.answer_options.find((o) => o.id === optionId)
    if (!option) return

    const newAnswer: SessionAnswer = {
      question_id: currentQuestion.id,
      selected_option_id: optionId,
      is_correct: option.is_correct,
    }

    setSelectedOptionId(optionId)
    setHasAnswered(true)
    setResults((prev) => [...prev, option.is_correct])
    setSessionAnswers((prev) => [...prev, newAnswer])
    setPhase('feedback')
  }

  async function handleNext() {
    if (currentIndex + 1 >= totalQuestions) {
      if (isSubmitting) return
      setIsSubmitting(true)
      const allAnswers = [...sessionAnswers]
      const result = await saveSession(subjectId, allAnswers)
      setSessionResult(result)
      setPhase('summary')
      if (result?.leveled_up) {
        setShowLevelUp(true)
      } else if (result?.new_badge_details?.length) {
        // No level-up: start badge queue immediately
        setBadgeQueue(result.new_badge_details)
      }
    } else {
      setCurrentIndex((prev) => prev + 1)
      setSelectedOptionId(null)
      setHasAnswered(false)
      setPhase('active')
    }
  }

  const isCorrectSelected = selectedOptionId
    ? (currentQuestion.answer_options.find((o) => o.id === selectedOptionId)?.is_correct ?? false)
    : false

  // ── Summary screen ────────────────────────────────────────────────────────
  if (phase === 'summary') {
    const percentage = Math.round((correctCount / totalQuestions) * 100)
    const xpEarned = sessionResult?.xp_earned ?? 0
    const newTotalXp = sessionResult?.new_total_xp ?? 0
    const newStreak = sessionResult?.new_streak ?? 0
    const newLevel = sessionResult?.new_level ?? getLevelFromXp(newTotalXp)

    return (
      <>
        {/* Level-up celebration dialog — chains into badge queue on close */}
        {sessionResult?.leveled_up && (
          <LevelUpDialog
            open={showLevelUp}
            onClose={() => {
              setShowLevelUp(false)
              if (sessionResult.new_badge_details?.length) {
                setBadgeQueue(sessionResult.new_badge_details)
              }
            }}
            newLevel={sessionResult.new_level}
            totalXp={sessionResult.new_total_xp}
          />
        )}

        {/* Badge unlock queue — one modal at a time */}
        {badgeQueue.length > 0 && (
          <BadgeUnlockModal
            open
            badge={badgeQueue[0]}
            onClose={() => setBadgeQueue((q) => q.slice(1))}
          />
        )}

        <div className="min-h-screen bg-[#111827] flex flex-col">
          <header className="bg-[#1F2937] border-b border-[#4B5563] px-4 py-4">
            <div className="max-w-md mx-auto flex items-center">
              <Link href="/subjects" className="text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors">
                <ArrowLeft size={20} />
              </Link>
              <span className="ml-3 font-semibold text-[#F9FAFB]">Ergebnis</span>
            </div>
          </header>

          <main className="max-w-md mx-auto px-4 py-8 flex-1 flex flex-col items-center justify-center">
            <div className="text-center mb-8">
              <Trophy size={64} className="text-[#FFD700] mx-auto mb-4" />
              <p className="text-[#9CA3AF] text-sm mb-2">Du hast</p>
              <p className="text-6xl font-bold text-[#F9FAFB]">
                {correctCount}
                <span className="text-3xl text-[#9CA3AF]">/{totalQuestions}</span>
              </p>
              <p className="text-[#9CA3AF] mt-2">Fragen richtig beantwortet</p>
            </div>

            <div className="w-full mb-4">
              <Progress
                value={percentage}
                className="h-3 bg-[#374151] rounded-full [&>div]:bg-[#58CC02]"
              />
              <p className="text-center text-sm text-[#9CA3AF] mt-2">{percentage}% richtig</p>
            </div>

            {/* XP earned */}
            <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-4 w-full mb-3 flex items-center justify-between">
              <div>
                <p className="text-[#9CA3AF] text-sm">Verdiente XP</p>
                <p className="text-xl font-bold text-[#58CC02]">+{xpEarned} XP</p>
                {newTotalXp > 0 && (
                  <p className="text-xs text-[#6B7280] mt-0.5">{newTotalXp} XP gesamt</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <Zap size={28} className="text-[#58CC02]" />
                {newTotalXp > 0 && <XpLevelBadge totalXp={newTotalXp} level={newLevel} />}
              </div>
            </div>

            {/* Coins earned (PROJ-19) */}
            {sessionResult?.coins_earned !== undefined && (
              <div className="bg-[#1F2937] border border-[#FFD700]/40 rounded-2xl p-4 w-full mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[#9CA3AF] text-sm">Verdiente Münzen</p>
                  <p className="text-xl font-bold text-[#FFD700]">+{sessionResult.coins_earned}</p>
                </div>
                <Coins size={28} className="text-[#FFD700]" />
              </div>
            )}

            {/* Streak */}
            <div className={cn(
              'rounded-2xl p-4 w-full mb-6 flex items-center justify-between',
              newStreak > 0
                ? 'bg-[#1F2937] border border-[#FF9600]/30'
                : 'bg-[#1F2937] border border-[#4B5563]',
            )}>
              <div>
                <p className="text-[#9CA3AF] text-sm">Tagesserie</p>
                {newStreak > 0 ? (
                  <p className="text-xl font-bold text-[#FF9600]">{newStreak} {newStreak === 1 ? 'Tag' : 'Tage'} 🔥</p>
                ) : (
                  <p className="text-sm font-semibold text-[#6B7280]">Morgen wieder einloggen!</p>
                )}
              </div>
              <Flame size={28} className={newStreak > 0 ? 'text-[#FF9600]' : 'text-[#4B5563]'} />
            </div>

            {/* Erinnerung (PROJ-18) — erscheint, bis der Azubi entschieden hat */}
            <ReminderOptInCard variant="result" className="mb-6" />

            {/* Question review */}
            <QuestionReview questions={questions} sessionAnswers={sessionAnswers} />

            <div className="flex flex-col gap-3 w-full">
              <Button
                onClick={() => { window.location.href = window.location.pathname + window.location.search }}
                className="w-full rounded-2xl bg-[#58CC02] hover:bg-[#4CAD02] text-white font-bold text-base py-6 transition-all duration-200 active:scale-95"
              >
                <RotateCcw className="mr-2" size={18} />
                Nochmal üben
              </Button>
              <Link href="/subjects">
                <Button
                  variant="outline"
                  className="w-full rounded-2xl border-[#4B5563] text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#374151] font-semibold text-base py-6 transition-all duration-200"
                >
                  Zur Fachübersicht
                </Button>
              </Link>
            </div>
          </main>
        </div>
      </>
    )
  }

  // ── Active / Feedback screen ──────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#111827] flex flex-col">
      {/* Header with progress */}
      <header className="bg-[#1F2937] border-b border-[#4B5563] px-4 py-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-3">
            <LeaveRoundLink started={currentIndex > 0 || hasAnswered} />
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: subject.color }}
              />
              <span className="text-sm font-medium text-[#9CA3AF]">{subject.code}</span>
              <span className="text-[#4B5563]">·</span>
              <span className="text-sm font-semibold text-[#F9FAFB]">
                Frage {currentIndex + 1}/{totalQuestions}
              </span>
            </div>
            <div className="w-5" />
          </div>
          <Progress
            value={(currentIndex / totalQuestions) * 100}
            className="h-2 bg-[#374151] rounded-full [&>div]:bg-[#58CC02] [&>div]:transition-all [&>div]:duration-500"
          />
        </div>
      </header>

      {/* Quiz content */}
      <main className="max-w-md mx-auto px-4 py-6 flex-1 flex flex-col">
        {/* Warning: fewer than 10 questions available */}
        {totalAvailable < QUIZ_SIZE && (
          <div className="bg-[#1F2937] border border-[#FF9600]/60 rounded-xl px-4 py-3 mb-4 text-sm text-[#FF9600]">
            Nur {totalAvailable} {totalAvailable === 1 ? 'Frage' : 'Fragen'} für dieses Fach
            verfügbar.
          </div>
        )}

        {/* Question card */}
        <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-5 mb-5">
          <div className="mb-3">
            <span
              className={cn(
                'text-xs font-medium px-2.5 py-1 rounded-full',
                currentQuestion.difficulty === 'leicht' && 'bg-[#58CC02]/20 text-[#58CC02]',
                currentQuestion.difficulty === 'mittel' && 'bg-[#FF9600]/20 text-[#FF9600]',
                currentQuestion.difficulty === 'schwer' && 'bg-[#FF4B4B]/20 text-[#FF4B4B]',
              )}
            >
              {currentQuestion.difficulty.charAt(0).toUpperCase() +
                currentQuestion.difficulty.slice(1)}
            </span>
          </div>
          <p className="text-[#F9FAFB] text-base font-medium leading-relaxed">
            {currentQuestion.question_text}
          </p>
        </div>

        {/* Answer options */}
        <div className="flex flex-col gap-3">
          {currentQuestion.answer_options.map((option) => {
            const isSelected = selectedOptionId === option.id
            const showFeedback = phase === 'feedback'
            const isCorrect = option.is_correct

            let buttonClass =
              'bg-[#1F2937] border-[#4B5563] text-[#F9FAFB] hover:bg-[#374151] hover:border-[#6B7280]'

            if (showFeedback) {
              if (isCorrect) {
                buttonClass = 'bg-[#58CC02]/10 border-[#58CC02] text-[#58CC02]'
              } else if (isSelected) {
                buttonClass = 'bg-[#FF4B4B]/10 border-[#FF4B4B] text-[#FF4B4B]'
              } else {
                buttonClass = 'bg-[#1F2937] border-[#374151] text-[#6B7280] opacity-50'
              }
            }

            return (
              <button
                key={option.id}
                onClick={() => handleSelectAnswer(option.id)}
                disabled={phase === 'feedback'}
                className={cn(
                  'w-full text-left px-4 py-4 rounded-2xl border-2 font-medium text-sm',
                  'transition-all duration-200 min-h-[52px]',
                  'disabled:cursor-default',
                  buttonClass,
                  phase === 'active' && 'cursor-pointer active:scale-[0.98]',
                )}
              >
                <div className="flex items-center gap-3">
                  {showFeedback && isCorrect && (
                    <CheckCircle2 size={18} className="text-[#58CC02] flex-shrink-0" />
                  )}
                  {showFeedback && isSelected && !isCorrect && (
                    <XCircle size={18} className="text-[#FF4B4B] flex-shrink-0" />
                  )}
                  <span>{option.option_text}</span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Feedback panel */}
        {phase === 'feedback' && (
          <div className="mt-auto pt-5">
            <div
              className={cn(
                'rounded-2xl p-4 mb-4 border',
                isCorrectSelected
                  ? 'bg-[#58CC02]/10 border-[#58CC02]'
                  : 'bg-[#FF4B4B]/10 border-[#FF4B4B]',
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                {isCorrectSelected ? (
                  <CheckCircle2 size={18} className="text-[#58CC02]" />
                ) : (
                  <XCircle size={18} className="text-[#FF4B4B]" />
                )}
                <span
                  className={cn(
                    'font-bold text-sm',
                    isCorrectSelected ? 'text-[#58CC02]' : 'text-[#FF4B4B]',
                  )}
                >
                  {isCorrectSelected ? 'Richtig!' : 'Leider falsch!'}
                </span>
              </div>
              {currentQuestion.explanation ? (
                <p className="text-[#9CA3AF] text-sm leading-relaxed mt-1">
                  {currentQuestion.explanation}
                </p>
              ) : (
                <p className="text-[#4B5563] text-xs mt-1 italic">Noch keine Erklärung hinterlegt.</p>
              )}
            </div>

            <div className="mb-2 flex justify-end">
              <ReportQuestionButton
                key={currentQuestion.id}
                questionId={currentQuestion.id}
                selectedOptionId={selectedOptionId}
              />
            </div>

            <Button
              onClick={handleNext}
              disabled={isSubmitting}
              className={cn(
                'w-full rounded-2xl font-bold text-base py-6 transition-all duration-200 active:scale-95',
                isCorrectSelected
                  ? 'bg-[#58CC02] hover:bg-[#4CAD02] text-white'
                  : 'bg-[#FF4B4B] hover:bg-[#e04040] text-white',
              )}
            >
              {isSubmitting ? (
                <><Loader2 size={18} className="animate-spin mr-2" />Ergebnisse werden berechnet…</>
              ) : currentIndex + 1 >= totalQuestions ? (
                'Ergebnisse anzeigen'
              ) : (
                'Weiter'
              )}
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
