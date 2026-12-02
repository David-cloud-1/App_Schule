'use client'

import { usePathname } from 'next/navigation'
import { ArrowLeft, Eye } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useOffeneVerlassenFrage } from '@/hooks/use-verlassen-frage'
import { zeigtAzubiLeiste } from '@/lib/azubi-ansicht'
import { TEACHER_HOME_PATH } from '@/lib/roles'

const KNOPF =
  'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-[#1CB0F6] px-3 text-sm font-bold text-[#F9FAFB] transition-colors hover:bg-[#1CB0F6]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#58CC02]'

/**
 * Leiste für Lehrkräfte auf den Schülerseiten (PROJ-144). Das Grundlayout
 * rendert sie nur für Lehrer-Rollen. `data-azubi-leiste` verschiebt die
 * Kopfzeilen darunter (globals.css). „Zurück“ ist bewusst ein normaler Link:
 * voller Seitenaufruf, kein Vorausladen (siehe Spec).
 */
export function AzubiAnsichtLeiste() {
  const pathname = usePathname()
  const frage = useOffeneVerlassenFrage()
  if (!zeigtAzubiLeiste(pathname)) return null

  const inhalt = (
    <>
      <ArrowLeft className="size-4" aria-hidden />
      Zurück
    </>
  )

  return (
    <div
      data-azubi-leiste
      role="region"
      aria-label="Azubi-Ansicht"
      className="sticky top-0 z-30 h-12 border-b border-[#1CB0F6]/50 bg-[#0F2E42]"
    >
      <div className="mx-auto flex h-full max-w-md items-center justify-between gap-2 px-3">
        <p className="flex min-w-0 items-center gap-2 text-xs text-[#F9FAFB] sm:text-sm">
          <Eye className="hidden size-4 shrink-0 text-[#1CB0F6] min-[360px]:block" aria-hidden />
          <span className="truncate">
            Du siehst die App wie ein Azubi
            <span className="hidden text-[#9CA3AF] sm:inline"> · eigener Spielstand</span>
          </span>
        </p>
        {frage ? (
          <AlertDialog>
            <AlertDialogTrigger className={KNOPF}>{inhalt}</AlertDialogTrigger>
            <AlertDialogContent className="max-w-sm rounded-2xl border-[#4B5563] bg-[#1F2937] text-[#F9FAFB]">
              <AlertDialogHeader>
                <AlertDialogTitle>{frage.titel}</AlertDialogTitle>
                <AlertDialogDescription className="text-[#9CA3AF]">{frage.text}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="min-h-11 rounded-2xl border-0 bg-[#58CC02] font-bold text-white hover:bg-[#4CAD02] hover:text-white">
                  Hierbleiben
                </AlertDialogCancel>
                <AlertDialogAction
                  asChild
                  className="min-h-11 rounded-2xl border border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
                >
                  <a href={TEACHER_HOME_PATH}>Trotzdem zurück</a>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <a href={TEACHER_HOME_PATH} className={KNOPF}>
            {inhalt}
          </a>
        )}
      </div>
    </div>
  )
}
