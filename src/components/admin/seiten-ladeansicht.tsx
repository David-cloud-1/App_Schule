'use client'

import { usePathname } from 'next/navigation'
import { AdminLoadingState } from '@/components/admin/admin-states'
import { Skeleton } from '@/components/ui/skeleton'

/** Platzhalter für Titel und Beschreibung, so hoch wie der Seitenkopf */
function KopfSkeleton() {
  return (
    <div className="space-y-2" aria-hidden>
      <Skeleton className="h-8 w-52 max-w-full bg-ws-raised" />
      <Skeleton className="h-5 w-96 max-w-full bg-ws-raised" />
    </div>
  )
}

/**
 * PROJ-145: Ladeanzeige beim Seitenwechsel im Lehrkräfte-Bereich. Rahmen, Menü
 * und Suche bleiben stehen; der Klick wirkt sofort sichtbar. Der Start ist
 * schmal und zeigt Zeilen, alle anderen Seiten die volle Breite.
 */
export function SeitenLadeansicht() {
  if (usePathname() === '/admin') {
    return (
      <div className="mx-auto max-w-3xl space-y-10">
        <KopfSkeleton />
        <AdminLoadingState variant="list" rows={3} />
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <KopfSkeleton />
      <AdminLoadingState variant="table" rows={5} />
    </div>
  )
}
