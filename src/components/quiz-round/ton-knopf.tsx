'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTon } from '@/hooks/use-ton'
import { cn } from '@/lib/utils'

/**
 * PROJ-157: Lautsprecher-Knopf in der Kopfzeile von Quiz, „Lücken schließen“
 * und Blitzrunde. Startet aus; die Wahl merkt sich das Gerät.
 */
export function TonKnopf({ className }: { className?: string }) {
  const [an, umschalten] = useTon()
  const label = an ? 'Ton aus' : 'Ton an'
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={umschalten}
      aria-label={label}
      title={label}
      data-testid="ton-knopf"
      className={cn(
        // 44 × 44 px Tippfläche, ohne die Kopfzeile höher zu machen
        '-my-3 size-11 shrink-0 rounded-full hover:bg-[#374151]',
        an ? 'text-[#F9FAFB]' : 'text-[#9CA3AF] hover:text-[#F9FAFB]',
        className,
      )}
    >
      {an ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
    </Button>
  )
}
