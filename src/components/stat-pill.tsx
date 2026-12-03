'use client'

import type { ReactNode } from 'react'
import { Info, X } from 'lucide-react'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface StatPillProps {
  /** Symbol (Lucide, erbt keine Farbe – Farbe am Symbol setzen) */
  icon: ReactNode
  /** Die Zahl, schon formatiert („1.234“, ab 10.000 kurz: „25,8 Tsd.“) */
  value: string
  /** Kurzes sichtbares Wort neben der Zahl („Tage“, „XP“, „Münzen“) */
  word: string
  /** Vorlesetext mit Wort und Zahl („12 Tage Streak“) */
  ariaLabel: string
  /** Überschrift im Fenster */
  title: string
  /** Ein Satz Erklärung */
  text: string
  /** Optional: nächstes Ziel („Noch 38 XP bis Level 5“) */
  goal?: string
  className?: string
}

/**
 * Zahl mit Wort und Erklärfenster (PROJ-147, B96). Oben Symbol und Zahl, darunter
 * das Wort – so passen drei Pillen samt Wort bei 360 px, das Wort wird nie gekürzt.
 * Große Zahlen kürzt `compactNumber`. Die Pille ist sichtbar klein,
 * die Tippfläche aber mindestens 44 px hoch. Das Fenster schließt per Tippen
 * daneben, Esc oder „×“ (Radix-Popover).
 */
export function StatPill({ icon, value, word, ariaLabel, title, text, goal, className }: StatPillProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${ariaLabel} – Erklärung öffnen`}
        className={cn(
          'group inline-flex min-h-11 shrink-0 items-center rounded-2xl focus-visible:outline-none',
          className,
        )}
      >
        <span className="flex min-h-11 flex-col items-center justify-center whitespace-nowrap rounded-2xl bg-[#1F2937] px-2 py-1 leading-none transition-colors duration-200 group-hover:bg-[#374151] group-focus-visible:ring-2 group-focus-visible:ring-[#58CC02] group-data-[state=open]:bg-[#374151]">
          <span className="flex items-center gap-1">
            <span aria-hidden="true" className="flex shrink-0">
              {icon}
            </span>
            <span className="text-xs font-bold tabular-nums text-[#F9FAFB]">{value}</span>
          </span>
          <span className="mt-1 text-[11px] text-[#9CA3AF]">{word}</span>
        </span>
      </PopoverTrigger>
      <ExplainContent title={title} text={text} goal={goal} />
    </Popover>
  )
}

function ExplainContent({ title, text, goal }: { title: string; text: string; goal?: string }) {
  return (
    <PopoverContent
      align="start"
      collisionPadding={12}
      className="w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border-[#4B5563] bg-[#1F2937] p-4 text-[#F9FAFB] shadow-lg motion-reduce:animate-none"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="pt-2 font-bold">{title}</p>
        <PopoverClose
          aria-label="Schließen"
          className="-mr-2 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] hover:bg-[#374151] hover:text-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#58CC02]"
        >
          <X className="size-5" />
        </PopoverClose>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[#D1D5DB]">{text}</p>
      {goal && <p className="mt-2 text-sm font-semibold text-[#58CC02]">{goal}</p>}
    </PopoverContent>
  )
}

/**
 * Kleiner Erklär-Knopf mit Text (PROJ-147, B97), z. B. „Was zählt?“.
 * Gleiches Fenster wie StatPill, 44 px Tippfläche.
 */
export function InfoHint({ label, title, text, className }: { label: string; title: string; text: string; className?: string }) {
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          'inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-semibold text-[#9CA3AF] transition-colors duration-200 hover:text-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#58CC02]',
          className,
        )}
      >
        <Info className="size-4" aria-hidden="true" />
        {label}
      </PopoverTrigger>
      <ExplainContent title={title} text={text} />
    </Popover>
  )
}
