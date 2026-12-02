'use client'

import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useHinweis } from '@/components/admin/use-hinweis'

/** PROJ-142: Punkt in der Hilfe des Reiters „Werkzeuge“, nur wenn die Karte ausgeblendet ist */
export function KiWegEinblenden({ onEingeblendet }: { onEingeblendet: () => void }) {
  const { ausgeblendet, blendeEin } = useHinweis('werkzeugkiste-ki-weg')
  const [laeuft, setLaeuft] = useState(false)
  if (!ausgeblendet) return null

  async function klick() {
    setLaeuft(true)
    if (await blendeEin()) onEingeblendet()
    else setLaeuft(false)
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={laeuft}
      onClick={() => void klick()}
      className="h-auto min-h-11 w-full whitespace-normal rounded-xl border-ws-line bg-transparent py-2 text-ws-text hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green"
    >
      <RotateCcw className="mr-2 size-4 shrink-0" aria-hidden />
      So funktioniert die Werkzeugkiste wieder anzeigen
    </Button>
  )
}
