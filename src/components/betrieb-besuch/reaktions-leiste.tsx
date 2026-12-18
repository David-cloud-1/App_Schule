'use client'

import { REAKTIONEN, REAKTION_ANZEIGE, type Reaktion } from '@/lib/betrieb-besuch'
import { cn } from '@/lib/utils'

interface ReaktionsLeisteProps {
  /** Meine Reaktion von heute */
  gewaehlt: Reaktion | null
  onWaehle: (r: Reaktion) => void
  disabled?: boolean
}

/**
 * Vier feste Reaktionen als Pillen (PROJ-162). Kein Freitext, keine
 * Emoji-Tastatur. Die gewählte ist durch Fläche, Rand und Häkchen-Zustand
 * (`aria-pressed`) erkennbar, nicht nur durch Farbe.
 */
export function ReaktionsLeiste({ gewaehlt, onWaehle, disabled }: ReaktionsLeisteProps) {
  return (
    <div role="group" aria-label="Reagieren" className="grid grid-cols-4 gap-2">
      {REAKTIONEN.map((r) => {
        const an = gewaehlt === r
        const { emoji, label } = REAKTION_ANZEIGE[r]
        return (
          <button
            key={r}
            type="button"
            aria-pressed={an}
            aria-label={label}
            disabled={disabled}
            onClick={() => onWaehle(r)}
            className={cn(
              'flex min-h-11 items-center justify-center rounded-full border-2 text-2xl transition-all duration-200 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-50',
              an ? 'border-[#58CC02] bg-[#58CC02]/20 font-bold shadow-lg' : 'border-[#4B5563] bg-[#1F2937] hover:bg-[#374151]',
            )}
          >
            <span aria-hidden="true">{emoji}</span>
          </button>
        )
      })}
    </div>
  )
}
