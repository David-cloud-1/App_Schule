'use client'

import { CircleHelp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useOptionalWorkspace } from '@/components/admin/workspace-provider'
import { GEWAEHLT } from '@/components/admin/auswahl-optik'
import { cn } from '@/lib/utils'

/** Beim Schließen der Hilfe geht der Fokus hierhin zurück */
export const HILFE_KNOPF_ID = 'ws-hilfe-knopf'

export function fokusAufHilfeKnopf() {
  document.getElementById(HILFE_KNOPF_ID)?.focus({ preventScroll: true })
}

/**
 * PROJ-140: Knopf „Hilfe“ im Seitenkopf, immer Umriss. Am Handy nur das
 * Fragezeichen (der Name bleibt als Vorlesetext), ab 640 px mit Wort.
 */
export function HilfeKnopf({ pfad, className }: { pfad: string; className?: string }) {
  const workspace = useOptionalWorkspace()
  if (!workspace) return null
  const offen = workspace.hilfePfad === pfad

  return (
    <Button
      id={HILFE_KNOPF_ID}
      type="button"
      variant="outline"
      onClick={() => workspace.setHilfePfad(offen ? null : pfad)}
      aria-expanded={offen}
      aria-label="Hilfe"
      className={cn(
        'size-11 shrink-0 gap-2 rounded-xl border-ws-line bg-transparent p-0 text-ws-text hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green sm:w-auto sm:px-3 print:hidden',
        offen && GEWAEHLT,
        className,
      )}
    >
      <CircleHelp className="size-5" aria-hidden />
      <span className="hidden sm:inline">Hilfe</span>
    </Button>
  )
}
