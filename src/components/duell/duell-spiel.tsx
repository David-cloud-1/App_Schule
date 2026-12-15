'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, XCircle, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ChoiceOptions } from '@/components/quiz-round/choice-options'
import { FeedbackFlash } from '@/components/quiz-round/feedback-flash'
import { TonKnopf } from '@/components/quiz-round/ton-knopf'
import { useVerlassenFrage, type VerlassenFrage } from '@/hooks/use-verlassen-frage'
import { acceptStakeDuel, declineDuel, fetchDuelQuestion, finishDuelPlay, sendDuelAnswer } from '@/lib/duell-api'
import { currencyWord } from '@/lib/stat-format'
import { antwortFeedback } from '@/lib/feedback'
import {
  DUEL_ANSWER_MS,
  DUEL_POINTS_CORRECT,
  DUEL_POINTS_SPEED_MAX,
  DUEL_QUESTION_COUNT,
  type DuelAnswerResponse,
  type DuelClientQuestion,
  type DuelFinishResponse,
  type DuelServeResponse,
  type DuelView,
} from '@/lib/duell'
import { cn } from '@/lib/utils'
import { DuellKopf, FachPille } from './duell-kopf'
import { EinsatzBanner } from './einsatz-wahl'
import { Restzeit } from './restzeit'

/** Hinweis beim Verlassen: die Uhr läuft weiter (Spec: „läuft die Uhr weiter“) */
const DUELL_FRAGE: VerlassenFrage = {
  titel: 'Duell verlassen?',
  text: 'Die Uhr der laufenden Frage läuft weiter. Kommst du nicht rechtzeitig zurück, zählt sie als falsch.',
}

/** So lange bleibt die Rückmeldung zur Antwort stehen, bevor die nächste Frage kommt */
export const FEEDBACK_RICHTIG_MS = 1100
export const FEEDBACK_FALSCH_MS = 1700
/** Nach Zeitablauf wartet die Oberfläche, bis der Server die Frage selbst abgeschlossen hat */
export const ABLAUF_WARTEN_MS = 700
export const ABLAUF_VERSUCHE = 8

type Phase = 'ready' | 'loading' | 'playing' | 'finishing' | 'error'
type Retry = 'start' | 'next' | 'answer' | 'finish'

interface DuelSpielProps {
  view: DuelView
  /** Wird mit der Ansicht nach dem Abschluss der eigenen Runde gerufen */
  onFinished: (result: DuelFinishResponse) => void
  /** PROJ-161: nach „Ablehnen“ (Duell mit Einsatz) */
  onDeclined?: () => void
  currencyName?: string
}

/**
 * Die Duell-Runde (PROJ-159): eine Frage nach der anderen, 20 Sekunden je
 * Frage, Punkte-Zähler. Die Zeit misst der Server – die Uhr hier zeigt nur
 * die Restzeit, die er meldet. Ein Neuladen setzt sie nicht zurück.
 */
export function DuelSpiel({ view, onFinished, onDeclined, currencyName }: DuelSpielProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [question, setQuestion] = useState<DuelClientQuestion | null>(null)
  const [total, setTotal] = useState(DUEL_QUESTION_COUNT)
  const [points, setPoints] = useState(view.me.points ?? 0)
  const [msLeft, setMsLeft] = useState(DUEL_ANSWER_MS)
  const [selected, setSelected] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [timeUp, setTimeUp] = useState(false)
  const [resolved, setResolved] = useState<DuelAnswerResponse | null>(null)
  const [flash, setFlash] = useState<{ tone: 'correct' | 'wrong' | null; key: number }>({ tone: null, key: 0 })
  const [error, setError] = useState<{ message: string; retry: Retry; optionId?: string } | null>(null)

  const endsAtRef = useRef(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const unmounted = useRef(false)
  const busyRef = useRef(false)

  useVerlassenFrage(phase === 'playing' || phase === 'finishing' ? DUELL_FRAGE : null)

  useEffect(() => {
    unmounted.current = false
    const pendingTimers = timers.current
    return () => {
      unmounted.current = true
      pendingTimers.forEach(clearTimeout)
    }
  }, [])

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(
      setTimeout(() => {
        if (!unmounted.current) fn()
      }, ms),
    )
  }, [])

  // ── Abschluss ─────────────────────────────────────────────────────────────
  const finish = useCallback(async () => {
    setPhase('finishing')
    setError(null)
    const res = await finishDuelPlay(view.id)
    if (unmounted.current) return
    if (res.ok) {
      onFinished(res.data)
      return
    }
    if (res.status === 409) {
      // Es sind noch Fragen offen (z. B. nach einem Neuladen): weiterspielen
      void loadNext()
      return
    }
    setError({ message: res.message, retry: 'finish' })
    setPhase('error')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadNext/finish rufen sich gegenseitig
  }, [view.id, onFinished])

  // ── Nächste Frage holen ───────────────────────────────────────────────────
  const applyServed = useCallback(
    (data: Extract<DuelServeResponse, { done: false }>) => {
      endsAtRef.current = performance.now() + data.ms_left
      setQuestion(data.question)
      setTotal(data.total)
      setPoints(data.points)
      setMsLeft(data.ms_left)
      setSelected(null)
      setPending(false)
      setTimeUp(false)
      setResolved(null)
      setPhase('playing')
    },
    [],
  )

  const loadNext = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = true
    setError(null)
    setPhase((p) => (p === 'playing' ? p : 'loading'))
    const res = await fetchDuelQuestion(view.id)
    busyRef.current = false
    if (unmounted.current) return
    if (!res.ok) {
      setError({ message: res.message, retry: question ? 'next' : 'start' })
      setPhase('error')
      return
    }
    if (res.data.done) {
      void finish()
      return
    }
    applyServed(res.data)
  }, [view.id, finish, applyServed, question])

  // ── Zeit ist um ───────────────────────────────────────────────────────────
  /**
   * Es gibt keinen eigenen Weg „Zeit abgelaufen“: Der Server schließt die Frage
   * ab, wenn die nächste geholt wird – kurz nach Ablauf liefert er noch einmal
   * dieselbe (Netz-Puffer). Deshalb wird in kurzen Abständen nachgefragt, bis
   * eine neue Frage oder das Ende kommt. Meldet er noch Restzeit, gilt seine Uhr.
   */
  const handleTimeUp = useCallback(
    (index: number) => {
      setTimeUp(true)
      setFlash((f) => ({ tone: 'wrong', key: f.key + 1 }))
      antwortFeedback(false)

      const poll = async (attempt: number) => {
        const res = await fetchDuelQuestion(view.id)
        if (unmounted.current) return
        if (!res.ok) {
          setError({ message: res.message, retry: 'next' })
          setPhase('error')
          return
        }
        if (res.data.done) {
          void finish()
          return
        }
        if (res.data.index !== index) {
          applyServed(res.data)
          return
        }
        if (res.data.ms_left > 0) {
          // Die Uhr des Servers geht noch: weiterspielen mit seiner Restzeit
          applyServed(res.data)
          return
        }
        if (attempt >= ABLAUF_VERSUCHE) {
          setError({ message: 'Die nächste Frage kommt nicht an. Prüfe dein Netz.', retry: 'next' })
          setPhase('error')
          return
        }
        later(() => void poll(attempt + 1), ABLAUF_WARTEN_MS)
      }
      later(() => void poll(1), ABLAUF_WARTEN_MS)
    },
    [view.id, finish, applyServed, later],
  )

  // Uhr: zeigt die vom Server gemeldete Restzeit herunterzählend an
  useEffect(() => {
    if (phase !== 'playing' || !question || pending || resolved || timeUp) return
    const index = question.index
    const id = setInterval(() => {
      const left = Math.max(0, endsAtRef.current - performance.now())
      setMsLeft(left)
      if (left <= 0) {
        clearInterval(id)
        handleTimeUp(index)
      }
    }, 100)
    return () => clearInterval(id)
  }, [phase, question, pending, resolved, timeUp, handleTimeUp])

  // ── Antwort ───────────────────────────────────────────────────────────────
  const submit = useCallback(
    async (q: DuelClientQuestion, optionId: string) => {
      setPending(true)
      setSelected(optionId)
      setError(null)
      const res = await sendDuelAnswer(view.id, q.index, optionId)
      if (unmounted.current) return
      if (!res.ok) {
        setPending(false)
        setError({ message: res.message, retry: 'answer', optionId })
        return
      }
      const r = res.data
      setPending(false)
      setResolved(r)
      setPoints(r.total_points)
      setFlash((f) => ({ tone: r.correct ? 'correct' : 'wrong', key: f.key + 1 }))
      antwortFeedback(r.correct)
      later(() => (r.last ? void finish() : void loadNext()), r.correct ? FEEDBACK_RICHTIG_MS : FEEDBACK_FALSCH_MS)
    },
    [view.id, finish, loadNext, later],
  )

  const select = useCallback(
    (optionId: string) => {
      if (!question || pending || resolved || timeUp) return
      void submit(question, optionId)
    },
    [question, pending, resolved, timeUp, submit],
  )

  function retry() {
    if (!error) return
    if (error.retry === 'finish') void finish()
    else if (error.retry === 'answer' && question && error.optionId) void submit(question, error.optionId)
    else void loadNext()
  }

  // ── Bereit ────────────────────────────────────────────────────────────────
  if (phase === 'ready' || phase === 'loading') {
    return <Bereit view={view} loading={phase === 'loading'} onStart={() => void loadNext()} onDeclined={onDeclined} currencyName={currencyName} />
  }

  // ── Fehler ────────────────────────────────────────────────────────────────
  if (phase === 'error' && error) {
    return (
      <Meldung
        icon={<XCircle size={64} className="text-[#FF4B4B]" />}
        title="Etwas ist schiefgelaufen"
        text={error.message}
        action={
          <Button
            type="button"
            onClick={retry}
            className="min-h-11 w-full rounded-2xl bg-[#58CC02] py-6 font-bold text-white hover:bg-[#4CAD02]"
          >
            Erneut versuchen
          </Button>
        }
      />
    )
  }

  if (phase === 'finishing' || !question) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111827]">
        <div className="flex flex-col items-center gap-3 text-[#9CA3AF]" role="status">
          <Loader2 className="size-8 animate-spin text-[#58CC02]" aria-hidden="true" />
          <p className="text-sm">Dein Ergebnis wird gespeichert …</p>
        </div>
      </div>
    )
  }

  // ── Spielen ───────────────────────────────────────────────────────────────
  const seconds = Math.ceil(msLeft / 1000)
  const percent = Math.max(0, Math.min(100, (msLeft / DUEL_ANSWER_MS) * 100))
  const barColor = percent > 50 ? '[&>div]:bg-[#58CC02]' : percent > 25 ? '[&>div]:bg-[#FF9600]' : '[&>div]:bg-[#FF4B4B]'

  return (
    <div className="min-h-screen bg-[#111827]">
      <FeedbackFlash tone={flash.tone} flashKey={flash.key} />
      <DuellKopf
        title={`Frage ${question.index + 1} von ${total}`}
        right={
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full bg-[#58CC02]/15 px-3 py-1 text-sm font-bold text-[#58CC02]"
              aria-label={`${points} Punkte`}
              data-testid="duell-punkte"
            >
              <Zap className="size-4" aria-hidden="true" />
              {points}
            </span>
            <TonKnopf />
          </div>
        }
      />
      <main className="mx-auto max-w-md space-y-5 px-4 pb-8 pt-4">
        {/* Uhr */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#9CA3AF]">
            <span>Restzeit</span>
            <span aria-hidden="true" data-testid="duell-sekunden" className={cn(percent <= 25 && 'text-[#FF4B4B]')}>
              {seconds} s
            </span>
          </div>
          <Progress
            value={percent}
            aria-label="Restzeit für diese Frage"
            aria-valuetext={`${seconds} Sekunden`}
            className={cn('h-3 bg-[#374151]', barColor)}
          />
        </div>

        <h2 className="text-xl font-bold leading-snug text-[#F9FAFB]" data-testid="duell-frage">
          {question.question_text}
        </h2>

        <ChoiceOptions
          options={question.options}
          selectedId={selected}
          pending={pending || timeUp}
          correctOptionId={resolved?.correct_option_id ?? null}
          onSelect={select}
        />

        {/* Rückmeldung */}
        <div role="status" aria-live="polite" className="min-h-14">
          {timeUp && !resolved && (
            <p className="rounded-2xl border border-[#FF4B4B]/40 bg-[#FF4B4B]/10 p-3 text-center text-sm font-semibold text-[#FF4B4B]">
              Zeit abgelaufen – diese Frage zählt als falsch.
            </p>
          )}
          {resolved && resolved.timed_out && (
            <p className="rounded-2xl border border-[#FF4B4B]/40 bg-[#FF4B4B]/10 p-3 text-center text-sm font-semibold text-[#FF4B4B]">
              Zu spät – diese Frage zählt als falsch.
            </p>
          )}
          {resolved && !resolved.timed_out && resolved.correct && (
            <p className="quiz-pop rounded-2xl border border-[#58CC02]/40 bg-[#58CC02]/10 p-3 text-center text-sm font-bold text-[#58CC02]">
              Richtig! +{resolved.points} Punkte
            </p>
          )}
          {resolved && !resolved.timed_out && !resolved.correct && (
            <p className="rounded-2xl border border-[#FF4B4B]/40 bg-[#FF4B4B]/10 p-3 text-center text-sm font-semibold text-[#FF4B4B]">
              Leider falsch. Die richtige Antwort ist markiert.
            </p>
          )}
          {error && (
            <div role="alert" className="space-y-2 rounded-2xl border border-[#FF4B4B]/40 bg-[#FF4B4B]/10 p-3 text-center">
              <p className="text-sm text-[#F9FAFB]">{error.message}</p>
              <Button
                type="button"
                onClick={retry}
                className="min-h-11 rounded-2xl bg-[#58CC02] font-bold text-white hover:bg-[#4CAD02]"
              >
                Erneut versuchen
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

// ── Vor dem Spielen ─────────────────────────────────────────────────────────
interface BereitProps {
  view: DuelView
  loading: boolean
  onStart: () => void
  onDeclined?: () => void
  currencyName?: string
}

function Bereit({ view, loading, onStart, onDeclined, currencyName }: BereitProps) {
  const muenzen = currencyWord(currencyName)
  const [declining, setDeclining] = useState(false)
  const [accepting, setAccepting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const stake = view.stake?.amount ?? 0
  // Vor dem Einzahlen: Annehmen zieht meinen Einsatz ab, Ablehnen kostet nichts.
  // Ob das nötig ist und warum es nicht geht, sagt der Server.
  const mussZahlen = !!view.stake?.needs_accept
  const sperrgrund = mussZahlen ? view.stake?.accept_blocked_reason ?? null : null
  const kannAblehnen = !!view.stake?.can_decline
  const busy = loading || declining || accepting

  async function starten() {
    if (busy) return
    if (!mussZahlen) {
      onStart()
      return
    }
    setAccepting(true)
    setActionError(null)
    const res = await acceptStakeDuel(view.id)
    setAccepting(false)
    if (!res.ok) {
      setActionError(res.message)
      return
    }
    onStart()
  }

  async function ablehnen() {
    if (busy) return
    setDeclining(true)
    setActionError(null)
    const res = await declineDuel(view.id)
    if (!res.ok) {
      setDeclining(false)
      setActionError(res.message)
      return
    }
    onDeclined?.()
  }

  const continuing = view.me.phase === 'playing'
  const asOpponent = view.role === 'opponent'
  const otherName = view.other.name

  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
      <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pb-8 pt-6">
        <section className="space-y-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-5 shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">{asOpponent ? 'Du wurdest herausgefordert' : 'Dein Duell'}</p>
          <h2 className="text-2xl font-bold tracking-tight text-[#F9FAFB]">
            {otherName ? `Du gegen ${otherName}` : 'Du spielst zuerst'}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <FachPille code={view.subject?.code ?? null} name={view.subject?.name} />
            {view.subject && <span className="text-sm text-[#9CA3AF]">{view.subject.name}</span>}
            {asOpponent && <Restzeit deadlineAt={view.deadline_at} />}
          </div>
        </section>

        <ul className="space-y-2 text-sm leading-relaxed text-[#F9FAFB]" aria-label="So läuft das Duell">
          <li>{DUEL_QUESTION_COUNT} Fragen, {DUEL_ANSWER_MS / 1000} Sekunden je Frage.</li>
          <li>
            Richtig bringt {DUEL_POINTS_CORRECT} Punkte, dazu bis zu {DUEL_POINTS_SPEED_MAX} fürs Tempo.
          </li>
          <li>Ohne Antwort zählt die Frage als falsch. Die Uhr läuft auch weiter, wenn du die App schließt.</li>
          {asOpponent ? (
            <li>Die Punkte von {otherName ?? 'deinem Gegner'} siehst du erst nach deiner Runde.</li>
          ) : (
            <li>
              {otherName
                ? `${otherName} spielt dieselben Fragen danach.`
                : view.match_kind === 'open'
                  ? 'Danach steht das Duell für alle in deinem Bereich offen. Wer zuerst annimmt, spielt dieselben Fragen.'
                  : 'Danach teilst du den Link. Wer ihn zuerst annimmt, spielt dieselben Fragen.'}
            </li>
          )}
        </ul>

        {stake > 0 && <EinsatzBanner stake={stake} currencyWord={muenzen} balance={view.stake?.balance ?? null} />}
        {sperrgrund && (
          <p role="status" className="rounded-2xl border border-[#FF9600]/50 bg-[#FF9600]/10 p-3 text-sm text-[#F9FAFB]">
            {sperrgrund}.{kannAblehnen ? ' Du kannst nur ablehnen.' : ''}
          </p>
        )}
        {actionError && (
          <p role="alert" className="rounded-2xl border border-[#FF4B4B]/50 bg-[#FF4B4B]/10 p-3 text-sm text-[#F9FAFB]">
            {actionError}
          </p>
        )}

        <Button
          type="button"
          onClick={() => void starten()}
          disabled={busy || !!sperrgrund}
          className="min-h-14 w-full rounded-2xl bg-[#58CC02] text-base font-bold text-white shadow-lg transition-all duration-200 hover:bg-[#4CAD02] active:scale-95"
        >
          {(loading || accepting) && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {continuing ? 'Weiterspielen' : mussZahlen ? 'Annehmen und spielen' : 'Los geht’s'}
        </Button>
        {kannAblehnen && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void ablehnen()}
            disabled={busy}
            className="min-h-11 w-full rounded-2xl border-[#4B5563] bg-transparent font-semibold text-[#F9FAFB] transition-all duration-200 hover:bg-[#374151] hover:text-[#F9FAFB] active:scale-95"
          >
            {declining && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Ablehnen
          </Button>
        )}
      </main>
    </div>
  )
}

function Meldung({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#111827] px-4">
      <div className="w-full max-w-md space-y-4 text-center" role="alert">
        <div className="flex justify-center">{icon}</div>
        <h1 className="text-2xl font-bold text-[#F9FAFB]">{title}</h1>
        <p className="text-sm text-[#9CA3AF]">{text}</p>
        {action}
      </div>
    </div>
  )
}
