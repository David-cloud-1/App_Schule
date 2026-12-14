'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, BookOpen, Warehouse, Store, Trophy, User, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { bottomNavActiveHref, showBottomNav } from '@/lib/bottom-nav'
import { useOffeneDuelle } from '@/hooks/use-offene-duelle'
import { offeneDuelleAnzeige, offeneDuelleText } from '@/lib/duell-text'

interface BottomNavProps {
  /** Bereich hat „Mein Betrieb“ (PROJ-34) — sonst führt der Eintrag zum Shop. */
  hatBetrieb: boolean
  /** Kurzname aus dem Fachbereich, z. B. „Betrieb“ oder „Resort“. */
  betriebLabel: string
}

/**
 * Feste Navigation der Spieler-Hauptbereiche (PROJ-41). Sitzt im Grundlayout
 * und blendet sich anhand der Adresse selbst aus (Quiz, Blitzrunde, Prüfung,
 * Leistungsnachweis, Admin, Login …).
 */
export function BottomNav({ hatBetrieb, betriebLabel }: BottomNavProps) {
  const pathname = usePathname()
  const sichtbar = showBottomNav(pathname)
  // PROJ-159: Zahl der Duelle, die auf mich warten, am Eintrag „Heute“
  const offeneDuelle = useOffeneDuelle(sichtbar, pathname)
  if (!sichtbar) return null

  const betriebHref = hatBetrieb ? '/betrieb' : '/shop'
  const items: { href: string; label: string; icon: LucideIcon }[] = [
    { href: '/', label: 'Heute', icon: Home },
    { href: '/subjects', label: 'Lernen', icon: BookOpen },
    { href: betriebHref, label: betriebLabel, icon: hatBetrieb ? Warehouse : Store },
    { href: '/leaderboard', label: 'Rangliste', icon: Trophy },
    { href: '/profile', label: 'Ich', icon: User },
  ]
  const activeHref = bottomNavActiveHref(pathname, betriebHref)

  return (
    <>
      {/* Platzhalter, damit der Seiteninhalt nicht hinter der Leiste verschwindet */}
      <div aria-hidden className="h-[calc(4.5rem+env(safe-area-inset-bottom))] bg-[#111827]" />
      <nav
        aria-label="Hauptnavigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#111827]/95 backdrop-blur border-t border-[#374151] pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="max-w-md mx-auto grid grid-cols-5">
          {items.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref
            const zahl = href === '/' ? offeneDuelle : 0
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  aria-label={zahl > 0 ? `${label}, ${offeneDuelleText(zahl)}` : undefined}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1 min-h-[60px] px-1 transition-colors duration-200 active:scale-95',
                    active ? 'text-[#58CC02]' : 'text-[#9CA3AF] hover:text-[#F9FAFB]',
                  )}
                >
                  <span className="relative">
                    <Icon className="size-6" strokeWidth={active ? 2.5 : 2} />
                    {zahl > 0 && (
                      <span
                        aria-hidden="true"
                        data-testid="nav-duell-zahl"
                        className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF9600] px-1 text-[11px] font-bold leading-none text-[#111827]"
                      >
                        {offeneDuelleAnzeige(zahl)}
                      </span>
                    )}
                  </span>
                  <span className={cn('text-[11px] leading-none truncate max-w-full', active ? 'font-bold' : 'font-medium')}>
                    {label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}
