import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminLoadingState } from '@/components/admin/admin-states'

export const INHALTE_TITEL = 'Lerninhalte'
export const INHALTE_BESCHREIBUNG = 'Fächer, Themen und Fragen, mit denen die Azubis in der App lernen.'

/** Baum links, Fragen rechts als Skeleton (am Handy nur der Baum). */
export function InhalteSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <AdminLoadingState variant="list" rows={6} label="Baum wird geladen" />
      <div className="hidden lg:block">
        <AdminLoadingState variant="table" rows={5} />
      </div>
    </div>
  )
}

/**
 * PROJ-145: Was „Lerninhalte“ sofort nach dem Klick zeigt. Der Kopf steht schon
 * wie auf der fertigen Seite, damit beim Austausch nichts springt.
 */
export function InhalteLadeansicht() {
  return (
    <div className="space-y-6">
      <AdminPageHeader title={INHALTE_TITEL} description={INHALTE_BESCHREIBUNG} />
      <InhalteSkeleton />
    </div>
  )
}
