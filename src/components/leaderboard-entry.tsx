'use client'

import Link from 'next/link'
import { Store, Swords, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getLevelColor } from '@/lib/xp-utils'

export interface LeaderboardEntryData {
  id: string
  display_name: string | null
  total_xp: number
  level: number
  rank: number
  is_current_user?: boolean
  is_opted_out?: boolean
  /** PROJ-160: Knopf „Duell“ */
  can_challenge?: boolean
  /** Von mir läuft schon ein Duell gegen die Person */
  duel_waiting?: boolean
  /** Person direkt vor mir */
  is_ahead?: boolean
  /** PROJ-162: Knopf „Betrieb ansehen“ */
  can_visit?: boolean
}

interface LeaderboardEntryProps {
  entry: LeaderboardEntryData
  currentUserId?: string
  /** PROJ-162: „Betrieb“ oder „Resort“ für den Besuchsknopf */
  hofName?: string
}

const RANK_STYLES: Record<number, { bg: string; border: string; rankText: string; icon: string }> = {
  1: { bg: 'bg-[#2A2410]', border: 'border-[#FFD700]', rankText: 'text-[#FFD700]', icon: '🥇' },
  2: { bg: 'bg-[#1E2328]', border: 'border-[#C0C0C0]', rankText: 'text-[#C0C0C0]', icon: '🥈' },
  3: { bg: 'bg-[#221A10]', border: 'border-[#CD7F32]', rankText: 'text-[#CD7F32]', icon: '🥉' },
}

function getAvatarColor(id: string): string {
  const colors = [
    '#58CC02', '#1CB0F6', '#FF9600', '#FF4B4B',
    '#9B59B6', '#E74C3C', '#3498DB', '#2ECC71',
  ]
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

function getInitials(displayName: string | null, id: string): string {
  if (!displayName) {
    // Fallback: first char of id
    return id.slice(0, 2).toUpperCase()
  }
  const parts = displayName.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return displayName.slice(0, 2).toUpperCase()
}

export function LeaderboardEntry({ entry, hofName = 'Betrieb' }: LeaderboardEntryProps) {
  const isTopThree = entry.rank <= 3
  const style = isTopThree ? RANK_STYLES[entry.rank] : null
  const isCurrentUser = entry.is_current_user
  const isOptedOut = entry.is_opted_out
  const avatarColor = getAvatarColor(entry.id)
  const initials = getInitials(entry.display_name, entry.id)
  const displayName = isOptedOut ? 'Du (anonym)' : (entry.display_name ?? 'Azubi')

  const duell = !isCurrentUser && (entry.duel_waiting || entry.can_challenge)
  const besuch = !isCurrentUser && !!entry.can_visit

  return (
    <div
      className={[
        'flex items-center rounded-2xl p-3 border transition-all',
        duell || besuch ? 'gap-2' : 'gap-3',
        isCurrentUser
          ? 'bg-[#1A2B1A] border-[#58CC02] ring-1 ring-[#58CC02]/30'
          : style
          ? `${style.bg} ${style.border}`
          : 'bg-[#1F2937] border-[#4B5563]',
      ].join(' ')}
    >
      {/* Rank */}
      <div className="w-7 flex-shrink-0 flex items-center justify-center">
        {isTopThree ? (
          <span className="text-xl leading-none">{style!.icon}</span>
        ) : (
          <span className={`text-sm font-bold ${isCurrentUser ? 'text-[#58CC02]' : 'text-[#9CA3AF]'}`}>
            #{entry.rank}
          </span>
        )}
      </div>

      {/* Avatar */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white"
        style={{ backgroundColor: avatarColor }}
      >
        {initials}
      </div>

      {/* Name */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold truncate ${isCurrentUser ? 'text-[#58CC02]' : 'text-[#F9FAFB]'}`}>
          {displayName}
          {isCurrentUser && !isOptedOut && (
            <span className="ml-2 text-xs font-normal text-[#9CA3AF]">Du</span>
          )}
        </p>
        {entry.is_ahead && entry.can_challenge && !entry.duel_waiting && (
          <p className="text-xs font-semibold text-[#FF9600]">Überhol im Duell</p>
        )}
      </div>

      {/* Level Badge */}
      <div className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${getLevelColor(entry.level)}`}>
        Lv.{entry.level}
      </div>

      {/* XP */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <Zap size={13} className={isCurrentUser ? 'text-[#58CC02]' : 'text-[#FFD700]'} />
        <span className={`text-sm font-bold ${isCurrentUser ? 'text-[#58CC02]' : 'text-[#F9FAFB]'}`}>
          {entry.total_xp.toLocaleString('de-DE')}
        </span>
      </div>

      {duell &&
        (entry.duel_waiting ? (
          <Button
            type="button"
            variant="outline"
            disabled
            aria-label={`Wartet: Duell gegen ${displayName} läuft schon`}
            className="h-11 shrink-0 rounded-2xl border-[#4B5563] bg-transparent px-2 text-xs font-semibold text-[#9CA3AF]"
          >
            Wartet
          </Button>
        ) : (
          <Button
            asChild
            variant="outline"
            className="size-11 shrink-0 rounded-2xl border-[#4B5563] bg-transparent p-0 text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
          >
            <Link href={`/duell/neu?gegner=${encodeURIComponent(entry.id)}`} aria-label={`${displayName} zum Duell herausfordern`}>
              <Swords className="size-5" aria-hidden="true" />
            </Link>
          </Button>
        ))}
      {besuch && (
        <Button
          asChild
          variant="outline"
          className="size-11 shrink-0 rounded-2xl border-[#4B5563] bg-transparent p-0 text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
        >
          <Link href={`/betrieb/besuch/${encodeURIComponent(entry.id)}`} aria-label={`${hofName} von ${displayName} ansehen`}>
            <Store className="size-5" aria-hidden="true" />
          </Link>
        </Button>
      )}
    </div>
  )
}
