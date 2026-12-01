'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useOptionalWorkspace } from '@/components/admin/workspace-provider'
import { HilfeKnopf } from '@/components/admin/hilfe/hilfe-knopf'
import { hilfeIdFuer, type HilfeId } from '@/lib/hilfe-seiten'
import { cn } from '@/lib/utils'

/**
 * Einheitlicher Seitenkopf im Lehrkräfte-Bereich (PROJ-45): Titel, optional
 * ein Satz Beschreibung, rechts höchstens eine hervorgehobene Hauptaktion
 * (weitere Aktionen als ruhige Buttons daneben).
 *
 * `breadcrumb` setzt auf Detailseiten das letzte Glied der Brotkrumen
 * (z. B. den Titel des Nachweises) — sonst nicht angeben.
 *
 * Den Bereich wählt man nur oben im Menü (PROJ-130), der Seitenkopf nennt ihn nicht.
 *
 * Hat die Seite einen Hilfetext (PROJ-140), setzt der Kopf selbst den Knopf
 * „Hilfe“ ganz rechts oben: am Handy neben den Titel, die Aktionen darunter.
 */
export function AdminPageHeader({
  title,
  description,
  actions,
  breadcrumb,
  hilfe,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  breadcrumb?: string | null
  /** Nur wenn die Adresse nicht reicht: welche Hilfe gilt (PROJ-140, Reiter der Werkzeugkiste) */
  hilfe?: HilfeId
  /** Zusätzliche Zeile unter der Beschreibung, z. B. Kennzahlen oder Status-Badges */
  children?: React.ReactNode
}) {
  const workspace = useOptionalWorkspace()
  const setDetailCrumb = workspace?.setDetailCrumb

  useEffect(() => {
    if (!setDetailCrumb || breadcrumb === undefined) return
    setDetailCrumb(breadcrumb)
    return () => setDetailCrumb(null)
  }, [breadcrumb, setDetailCrumb])

  const setHilfeDerSeite = workspace?.setHilfeDerSeite
  useEffect(() => {
    if (!setHilfeDerSeite || !hilfe) return
    setHilfeDerSeite(hilfe)
    return () => setHilfeDerSeite(null)
  }, [hilfe, setHilfeDerSeite])

  const pathname = usePathname() ?? ''
  const hatHilfe = !!workspace && (hilfe ?? hilfeIdFuer(pathname)) !== null

  return (
    <div
      className={cn(
        'sm:flex-row sm:items-start sm:justify-between',
        hatHilfe
          ? 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-4 sm:flex sm:gap-4'
          : 'flex flex-col gap-4',
      )}
    >
      <div className={cn('min-w-0', hatHilfe && 'sm:min-w-[14rem] sm:flex-1')}>
        <h1 className="break-words text-2xl font-bold tracking-tight text-ws-text">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-sm text-ws-muted">{description}</p>}
        {children && <div className="mt-3">{children}</div>}
      </div>
      {/* Mindestens so hoch wie Filter und Suche darunter, damit die Hauptaktion nicht kleiner wirkt (PROJ-135) */}
      {actions && (
        <div
          className={cn(
            'flex flex-wrap items-center gap-2 print:hidden [&>a]:min-h-11 [&>button]:min-h-11',
            // Mit Hilfe und offenem Feld wird es eng: Dann brechen die Aktionen um, statt den Titel zu quetschen
            hatHilfe ? 'col-span-2 row-start-2 min-w-0 sm:justify-end' : 'shrink-0',
          )}
        >
          {actions}
        </div>
      )}
      {/* Am Handy neben dem Titel, ab 640 px hinter den Aktionen */}
      {hatHilfe && <HilfeKnopf pfad={pathname} className="col-start-2 row-start-1" />}
    </div>
  )
}
