'use client'

import { Coins } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DUEL_STAKE_OPTIONS, type DuelStakeChoice } from '@/lib/duell'
import { einsatzOptionen } from '@/lib/duell-text'
import { cn } from '@/lib/utils'

interface EinsatzWahlProps {
  value: number
  onChange: (stake: number) => void
  /** Auswahl vom Server (Münzstand, gesperrte Werte mit Grund) */
  choice: DuelStakeChoice | undefined
  currencyWord: string
  disabled?: boolean
}

/**
 * Einsatz beim Herausfordern (PROJ-161): 0 · 10 · 25 · 50 als Segmente.
 * Zu teure Werte sind gesperrt, der Grund steht darunter (nicht nur in der Farbe).
 */
export function EinsatzWahl({ value, onChange, choice, currencyWord, disabled = false }: EinsatzWahlProps) {
  const optionen = einsatzOptionen(DUEL_STAKE_OPTIONS, choice)
  // Ersten Sperrgrund unter den Segmenten nennen (nicht nur über die Farbe)
  const grund = optionen.find((o) => o.gesperrt && o.grund)?.grund ?? null

  return (
    <section aria-labelledby="duell-einsatz" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 id="duell-einsatz" className="text-base font-bold text-[#F9FAFB]">
          Einsatz
        </h3>
        {choice && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9CA3AF]">
            <Coins className="size-3.5 text-[#FFD700]" aria-hidden="true" />
            Du hast {choice.balance} {currencyWord}
          </span>
        )}
      </div>
      <ToggleGroup
        type="single"
        value={String(value)}
        onValueChange={(v) => {
          if (v) onChange(Number(v))
        }}
        disabled={disabled}
        aria-label="Einsatz in Münzen"
        className="grid grid-cols-4 gap-2"
      >
        {optionen.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={String(o.value)}
            disabled={o.gesperrt}
            aria-label={o.value === 0 ? 'Ohne Einsatz' : `${o.value} ${currencyWord}${o.grund ? `. ${o.grund}` : ''}`}
            className={cn(
              'min-h-11 rounded-2xl border-2 border-[#4B5563] bg-[#1F2937] text-base font-bold text-[#F9FAFB] transition-all duration-200',
              'hover:bg-[#374151] hover:text-[#F9FAFB] data-[state=on]:border-[#58CC02] data-[state=on]:bg-[#58CC02]/15 data-[state=on]:text-[#58CC02]',
              'disabled:opacity-50',
            )}
          >
            {o.value}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-xs leading-relaxed text-[#9CA3AF]">
        {value > 0
          ? `Wer gewinnt, bekommt ${value * 2} ${currencyWord}. Der Gegner muss gleich viel setzen, sonst kann er ablehnen.`
          : 'Ohne Einsatz spielst du nur um Punkte.'}
        {grund ? ` ${grund}.` : ''}
      </p>
    </section>
  )
}

interface EinsatzBannerProps {
  stake: number
  currencyWord: string
  /** Eigener Münzstand jetzt; ohne Angabe keine zweite Zeile */
  balance?: number | null
}

/** Große Zeile vor dem Annehmen (PROJ-161) */
export function EinsatzBanner({ stake, currencyWord, balance = null }: EinsatzBannerProps) {
  return (
    <section
      aria-label="Einsatz"
      className="flex items-center gap-3 rounded-2xl border border-[#FFD700]/40 bg-[#FFD700]/10 p-4"
      data-testid="duell-einsatz-banner"
    >
      <Coins className="size-7 shrink-0 text-[#FFD700]" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="text-base font-bold leading-snug text-[#F9FAFB]">
          Einsatz: {stake} {currencyWord} – wer gewinnt, bekommt {stake * 2}
        </p>
        {balance !== null && (
          <p className="text-sm text-[#9CA3AF]" data-testid="duell-muenzstand">
            Dein Stand: {balance} {currencyWord}
          </p>
        )}
      </div>
    </section>
  )
}
