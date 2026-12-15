import { Flame, Snowflake } from 'lucide-react'
import { cn } from '@/lib/utils'
import { freezeRescueText, streakBonusLine } from '@/lib/streak-text'

interface StreakResultCardProps {
  /** Serie nach dieser Runde (0 = keine) */
  streak: number
  /** PROJ-158: Serien-Bonus dieser Runde in XP (0/fehlt = keiner) */
  bonusXp?: number
  /** PROJ-158: So viele Freezes haben die Serie gerettet (0/fehlt = keiner) */
  freezeRescued?: number
  /** Text, wenn keine Serie läuft */
  emptyText?: string
  className?: string
}

/**
 * Tagesserie am Rundenende – eine Karte für Quiz, Lücken schließen und Blitzrunde.
 * Zeigt außerdem den Serien-Bonus mit Grund und, einmalig, die Rettung durch einen Freeze.
 */
export function StreakResultCard({ streak, bonusXp = 0, freezeRescued = 0, emptyText, className }: StreakResultCardProps) {
  const active = streak > 0
  return (
    <div className={cn('w-full', className)}>
      {freezeRescued > 0 && (
        <div
          role="status"
          className="mb-2 flex items-center gap-3 rounded-2xl border border-[#1CB0F6]/40 bg-[#1CB0F6]/10 p-4"
        >
          <Snowflake size={24} aria-hidden="true" className="shrink-0 text-[#1CB0F6]" />
          <p className="text-sm font-semibold text-[#F9FAFB]">❄️ {freezeRescueText(freezeRescued)}</p>
        </div>
      )}
      <div
        className={cn(
          'flex items-center justify-between rounded-2xl border bg-[#1F2937] p-4',
          active ? 'border-[#FF9600]/30' : 'border-[#4B5563]',
        )}
      >
        <div>
          <p className="text-sm text-[#9CA3AF]">Tagesserie</p>
          {active ? (
            <p className="text-xl font-bold text-[#FF9600]">
              {streak} {streak === 1 ? 'Tag' : 'Tage'} 🔥
            </p>
          ) : (
            <p className="text-sm font-semibold text-[#6B7280]">{emptyText ?? 'Morgen wieder einloggen!'}</p>
          )}
          {active && bonusXp > 0 && (
            <p className="mt-1 text-sm font-semibold text-[#58CC02]">{streakBonusLine(bonusXp, streak)}</p>
          )}
        </div>
        <Flame size={28} className={active ? 'text-[#FF9600]' : 'text-[#4B5563]'} />
      </div>
    </div>
  )
}
