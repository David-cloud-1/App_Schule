'use client'

import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { restzeitKnapp, restzeitText } from '@/lib/duell-text'
import { cn } from '@/lib/utils'

/** Aktuelle Zeit, die sich alle `intervalMs` erneuert (für Restzeit-Anzeigen). */
export function useJetzt(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

/** „noch 23 h 12 min“; unter 3 Stunden orange. Ohne Frist erscheint nichts. */
export function Restzeit({ deadlineAt, className }: { deadlineAt: string | null; className?: string }) {
  const now = useJetzt()
  const text = restzeitText(deadlineAt, now)
  if (!text) return null
  const knapp = restzeitKnapp(deadlineAt, now)
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-semibold', knapp ? 'text-[#FF9600]' : 'text-[#9CA3AF]', className)}>
      <Clock className="size-3.5" aria-hidden="true" />
      {text}
    </span>
  )
}
