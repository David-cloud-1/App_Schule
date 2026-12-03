'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// useLayoutEffect warnt beim Server-Rendern; dort reicht useEffect
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export interface AnswerFeedbackBarProps {
  correct: boolean
  /** „Richtig!“, „Leider falsch!“ … */
  title: string
  /** Optionale Zeile unter dem Titel (z. B. richtige Antwort) */
  detail?: string | null
  explanation: string | null
  /** z. B. „Frage melden“ */
  aside?: ReactNode
  /** Beschriftung des Knopfs („Weiter“, „Ergebnisse anzeigen“ …) */
  nextLabel: ReactNode
  onNext: () => void
  nextDisabled?: boolean
}

/**
 * Rückmeldung nach einer Antwort in einem festen Bereich am unteren Rand
 * (PROJ-147, B95). „Weiter“ ist ohne Scrollen sichtbar; eine lange Erklärung
 * scrollt in ihrem eigenen Bereich. Ein Platzhalter in gleicher Höhe sorgt
 * dafür, dass die Antworten darüber nie verdeckt werden.
 */
export function AnswerFeedbackBar({
  correct,
  title,
  detail,
  explanation,
  aside,
  nextLabel,
  onNext,
  nextDisabled = false,
}: AnswerFeedbackBarProps) {
  const barRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const [height, setHeight] = useState(0)
  const feedbackId = useId()

  // Platzhalter an die Höhe des Bereichs anpassen
  useIsoLayoutEffect(() => {
    const el = barRef.current
    if (!el) return
    const update = () => setHeight(el.getBoundingClientRect().height)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Fokus auf „Weiter“, ohne die Seite springen zu lassen
  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <div aria-hidden="true" style={{ height }} className="shrink-0" data-testid="feedback-spacer" />
      <div
        ref={barRef}
        className={cn(
          'fixed inset-x-0 bottom-0 z-20 border-t bg-[#1F2937] shadow-[0_-8px_24px_rgba(0,0,0,0.35)]',
          'animate-in slide-in-from-bottom-4 fade-in-0 duration-200 ease-out motion-reduce:animate-none',
          correct ? 'border-[#58CC02]' : 'border-[#FF4B4B]',
        )}
      >
        <div className="mx-auto max-w-md px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div id={feedbackId} role="status" aria-live="polite" className="max-h-[40dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center gap-2">
              {correct ? (
                <CheckCircle2 size={20} className="shrink-0 text-[#58CC02]" aria-hidden="true" />
              ) : (
                <XCircle size={20} className="shrink-0 text-[#FF4B4B]" aria-hidden="true" />
              )}
              <span className={cn('font-bold', correct ? 'text-[#58CC02]' : 'text-[#FF4B4B]')}>{title}</span>
            </div>
            {detail && <p className="mt-1 text-sm text-[#F9FAFB]">{detail}</p>}
            {explanation ? (
              <p className="mt-1 text-sm leading-relaxed text-[#D1D5DB]">{explanation}</p>
            ) : (
              <p className="mt-1 text-xs italic text-[#9CA3AF]">Noch keine Erklärung hinterlegt.</p>
            )}
          </div>

          {aside && <div className="mt-1 flex justify-end">{aside}</div>}

          <Button
            ref={nextRef}
            onClick={onNext}
            disabled={nextDisabled}
            aria-describedby={feedbackId}
            className={cn(
              'mt-2 w-full min-h-12 rounded-2xl py-6 text-base font-bold text-white transition-all duration-200 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100',
              correct ? 'bg-[#58CC02] hover:bg-[#4CAD02]' : 'bg-[#FF4B4B] hover:bg-[#e04040]',
            )}
          >
            {nextLabel}
          </Button>
        </div>
      </div>
    </>
  )
}
