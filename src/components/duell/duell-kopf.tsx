'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DuellKopfProps {
  title: string
  /** Wohin der Pfeil führt; ohne Angabe gibt es keinen Pfeil */
  backHref?: string
  backLabel?: string
  /** Platz rechts, z. B. Ton-Knopf oder Punkte */
  right?: ReactNode
}

/** Kopfzeile aller Duell-Seiten (Schülerseite, immer dunkel). */
export function DuellKopf({ title, backHref, backLabel = 'Zurück', right }: DuellKopfProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-[#374151] bg-[#111827]/95 backdrop-blur px-4 py-3">
      <div className="mx-auto flex max-w-md items-center gap-2">
        {backHref && (
          <Link
            href={backHref}
            aria-label={backLabel}
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] transition-colors duration-200 hover:bg-[#374151] hover:text-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6]"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Link>
        )}
        <h1 className={cn('min-w-0 flex-1 truncate text-lg font-bold tracking-tight text-[#F9FAFB]', !backHref && 'text-2xl')}>
          {title}
        </h1>
        {right}
      </div>
    </header>
  )
}

/** Fach als kleine Pille („STG“); der volle Name steht im `title`. */
export function FachPille({ code, name }: { code: string | null; name?: string | null }) {
  if (!code) return null
  return (
    <span
      title={name ?? undefined}
      className="inline-flex shrink-0 items-center rounded-full border border-[#1CB0F6]/40 bg-[#1CB0F6]/10 px-2.5 py-0.5 text-xs font-bold text-[#1CB0F6]"
    >
      {code}
    </span>
  )
}
