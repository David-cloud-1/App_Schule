'use client'

import { useCallback, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { useWorkspace } from '@/components/admin/workspace-provider'
import { fokusAufHilfeKnopf } from '@/components/admin/hilfe/hilfe-knopf'
import { HilfeInhalt } from '@/components/admin/hilfe/hilfe-inhalt'
import { useIsMobile } from '@/hooks/use-mobile'
import { hilfeIdFuer, type HilfeId } from '@/lib/hilfe-seiten'

/** Ab so vielen Pixeln nach unten gewischt schließt die Schublade */
const WISCHEN_AB = 60

/** Hilfe dieser Seite: was die Seite selbst nennt, sonst nach der Adresse */
function useHilfeId(): HilfeId | null {
  const { hilfeDerSeite } = useWorkspace()
  const pathname = usePathname()
  return hilfeDerSeite ?? hilfeIdFuer(pathname ?? '')
}

/** Ist die Hilfe auf dieser Seite offen? Der Rahmen rückt dann ab 1280 px den Inhalt zur Seite. */
export function useHilfeOffen(): boolean {
  const { hilfePfad } = useWorkspace()
  const pathname = usePathname()
  const id = useHilfeId()
  return hilfePfad !== null && hilfePfad === pathname && id !== null
}

function Schliessen({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label="Hilfe schließen"
      className="size-11 shrink-0 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green"
    >
      <X className="size-5" aria-hidden />
    </Button>
  )
}

/**
 * PROJ-140: Das Hilfe-Feld. Am Laptop (ab 1024 px) ein Feld am rechten Rand, das
 * weder abdunkelt noch sperrt und unter jedem Dialog liegt; darunter eine
 * Schublade von unten. Es öffnet nie von selbst und schließt beim Seitenwechsel.
 */
export function HilfeFeld() {
  const { hilfePfad, setHilfePfad } = useWorkspace()
  const pathname = usePathname()
  const mobil = useIsMobile()
  const offen = useHilfeOffen()
  const id = useHilfeId()
  const kopf = useRef<HTMLHeadingElement>(null)
  /** Nur wenn die Lehrkraft selbst schließt, geht der Fokus zum Knopf zurück */
  const vonHand = useRef(false)
  const wischStart = useRef<number | null>(null)
  const rollbereich = useRef<HTMLDivElement>(null)

  // Seitenwechsel schließt; beim Zurückkommen bleibt die Hilfe zu
  useEffect(() => {
    if (hilfePfad !== null && hilfePfad !== pathname) setHilfePfad(null)
  }, [hilfePfad, pathname, setHilfePfad])

  const schliessen = useCallback(() => {
    vonHand.current = true
    setHilfePfad(null)
    if (!mobil) fokusAufHilfeKnopf()
  }, [mobil, setHilfePfad])

  useEffect(() => {
    if (offen) vonHand.current = false
  }, [offen])

  // Laptop: Fokus beim Öffnen auf die Überschrift (ohne ihn festzuhalten)
  useEffect(() => {
    if (offen && !mobil) kopf.current?.focus({ preventScroll: true })
  }, [offen, mobil])

  // Laptop: Esc schließt zuerst einen Dialog oder ein Menü, erst danach die Hilfe
  useEffect(() => {
    if (!offen || mobil) return
    function taste(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      schliessen()
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [offen, mobil, schliessen])

  if (mobil) {
    return (
      <Sheet open={offen} onOpenChange={(neu) => !neu && schliessen()}>
        <SheetContent
          side="bottom"
          className="flex max-h-[85svh] flex-col gap-0 rounded-t-2xl border-ws-line bg-ws-surface p-0 text-ws-text print:hidden [&>button]:hidden"
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            kopf.current?.focus({ preventScroll: true })
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            if (vonHand.current) fokusAufHilfeKnopf()
          }}
          onTouchStart={(e) => {
            // Nur wischen, wenn der Text ganz oben steht, sonst will die Lehrkraft rollen
            const oben = (rollbereich.current?.scrollTop ?? 0) <= 0
            wischStart.current = oben ? (e.touches[0]?.clientY ?? null) : null
          }}
          onTouchEnd={(e) => {
            const start = wischStart.current
            const ende = e.changedTouches[0]?.clientY
            wischStart.current = null
            if (start !== null && ende !== undefined && ende - start > WISCHEN_AB) schliessen()
          }}
        >
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-ws-line" aria-hidden />
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-1">
            <SheetTitle ref={kopf} tabIndex={-1} className="text-lg text-ws-text outline-none">
              Hilfe
            </SheetTitle>
            <Schliessen onClick={schliessen} />
          </div>
          <SheetDescription className="sr-only">Wozu die Seite da ist und wie die häufigsten Aufgaben gehen</SheetDescription>
          <div ref={rollbereich} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-1">
            {offen && id && <HilfeInhalt id={id} onSchliessen={schliessen} />}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  if (!offen || !id) return null

  return (
    <aside
      aria-labelledby="ws-hilfe-titel"
      className="fixed bottom-0 right-0 top-16 z-30 flex w-80 flex-col border-l border-ws-line bg-ws-surface text-ws-text shadow-xl xl:shadow-none print:hidden"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3">
        <h2 id="ws-hilfe-titel" ref={kopf} tabIndex={-1} className="text-lg font-semibold outline-none">
          Hilfe
        </h2>
        <Schliessen onClick={schliessen} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-1">
        <HilfeInhalt id={id} onSchliessen={schliessen} />
      </div>
    </aside>
  )
}
