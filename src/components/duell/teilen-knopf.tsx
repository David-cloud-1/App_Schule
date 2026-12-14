'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { einladungsLink, einladungsText } from '@/lib/duell-text'
import { cn } from '@/lib/utils'

interface TeilenKnopfProps {
  /** Zufälliger Einladungscode des Duells */
  code: string
  subjectName: string | null
  /** primary = grün gefüllt (Hauptaktion), outline = in Karten */
  variant?: 'primary' | 'outline'
  className?: string
}

/**
 * „Link teilen“ (PROJ-159): Teilen-Menü des Handys, sonst Kopieren. Der Link
 * enthält nur den zufälligen Code, nie einen Namen. Klappt auch das Kopieren
 * nicht, steht der Link zum Markieren da.
 */
export function TeilenKnopf({ code, subjectName, variant = 'outline', className }: TeilenKnopfProps) {
  const [state, setState] = useState<'idle' | 'kopiert' | 'manuell'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const link = typeof window === 'undefined' ? '' : einladungsLink(window.location.origin, code)

  async function teilen() {
    const url = einladungsLink(window.location.origin, code)
    const text = einladungsText(subjectName)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Duell', text, url })
        return
      } catch (err) {
        // Abbrechen im Teilen-Menü ist keine Störung
        if ((err as { name?: string })?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`)
      setState('kopiert')
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setState('idle'), 3000)
    } catch {
      setState('manuell')
    }
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Button
        type="button"
        onClick={() => void teilen()}
        variant={variant === 'primary' ? 'default' : 'outline'}
        className={cn(
          'min-h-11 w-full rounded-2xl font-bold transition-all duration-200 active:scale-95',
          variant === 'primary'
            ? 'bg-[#58CC02] py-6 text-white shadow-lg hover:bg-[#4CAD02]'
            : 'border-[#58CC02]/60 bg-transparent text-[#58CC02] hover:bg-[#58CC02]/10 hover:text-[#58CC02]',
        )}
      >
        {state === 'kopiert' ? <Check className="size-5" aria-hidden="true" /> : <Share2 className="size-5" aria-hidden="true" />}
        {state === 'kopiert' ? 'Link kopiert' : 'Link teilen'}
      </Button>
      <span role="status" className="sr-only">
        {state === 'kopiert' ? 'Der Link ist kopiert. Du kannst ihn jetzt einfügen und verschicken.' : ''}
      </span>
      {state === 'manuell' && (
        <div className="space-y-1">
          <p className="text-xs text-[#9CA3AF]">Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn selbst:</p>
          <Input
            readOnly
            value={link}
            aria-label="Einladungslink"
            onFocus={(e) => e.currentTarget.select()}
            className="min-h-11 rounded-xl border-[#4B5563] bg-[#111827] text-[#F9FAFB]"
          />
        </div>
      )}
    </div>
  )
}
