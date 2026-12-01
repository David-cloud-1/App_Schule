'use client'

import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import { blendeEin, useErsteSchritte } from '@/components/admin/use-erste-schritte'

/**
 * PROJ-140: Punkt in der Hilfe der Startseite, nur wenn die Karte ausgeblendet
 * ist. Der Super-Admin sieht ihn nie.
 */
export function ErsteSchritteEinblenden({ onEingeblendet }: { onEingeblendet: () => void }) {
  const rolle = useOptionalAdminRole()
  const { stand } = useErsteSchritte(!!rolle && !rolle.isSuperAdmin)
  const [laeuft, setLaeuft] = useState(false)
  if (!stand?.ausgeblendet) return null

  async function klick() {
    setLaeuft(true)
    if (await blendeEin()) {
      toast.success('Erste Schritte sind wieder auf dem Start.')
      onEingeblendet()
    } else setLaeuft(false)
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={laeuft}
      onClick={() => void klick()}
      className="min-h-11 w-full rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green"
    >
      <RotateCcw className="mr-2 size-4" aria-hidden />
      Erste Schritte wieder einblenden
    </Button>
  )
}
