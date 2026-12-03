'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GAPS_EXPLANATION, gapsLabel } from '@/lib/gaps'

/**
 * Kurzer Einstieg vor „Lücken schließen“ (PROJ-147, B94). Die Runde selbst
 * (children) erscheint erst nach „Los geht’s“; vorher läuft nichts.
 */
export function GapsIntro({ count, backHref, children }: { count: number; backHref: string; children: ReactNode }) {
  const [started, setStarted] = useState(false)
  if (started) return <>{children}</>

  return (
    <div className="min-h-screen bg-[#111827] flex flex-col">
      <header className="px-4 py-3">
        <div className="max-w-md mx-auto flex items-center">
          <Link
            href={backHref}
            aria-label="Zurück"
            className="inline-flex size-11 items-center justify-center rounded-full text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors"
          >
            <ArrowLeft size={22} />
          </Link>
        </div>
      </header>
      <main className="max-w-md mx-auto w-full flex-1 flex flex-col justify-center px-4 pb-10 text-center">
        <Target size={64} className="text-[#FF9600] mx-auto mb-4" aria-hidden="true" />
        <h1 className="text-3xl font-bold tracking-tight text-[#F9FAFB]">Lücken schließen</h1>
        <p className="mt-3 text-[#9CA3AF] leading-relaxed">{GAPS_EXPLANATION}</p>
        <p className="mt-4 text-[#F9FAFB] font-semibold">
          Du hast gerade {gapsLabel(count)}.
        </p>
        <Button
          onClick={() => setStarted(true)}
          className="mt-8 w-full min-h-14 rounded-2xl bg-[#58CC02] hover:bg-[#4CAD02] text-white font-bold text-lg py-6 shadow-lg transition-all duration-200 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          Los geht’s
        </Button>
      </main>
    </div>
  )
}
