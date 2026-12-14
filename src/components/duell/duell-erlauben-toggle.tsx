'use client'

import { useState } from 'react'
import { Swords } from 'lucide-react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { setDuelChallengesAllowed } from '@/lib/duell-api'

/** Schalter „Andere dürfen mich herausfordern“ im Profil (PROJ-160, Standard: an). */
export function DuellErlaubenToggle({ initialAllowed }: { initialAllowed: boolean }) {
  const [allowed, setAllowed] = useState(initialAllowed)
  const [saving, setSaving] = useState(false)

  async function umschalten(next: boolean) {
    setSaving(true)
    const res = await setDuelChallengesAllowed(next)
    if (res.ok) setAllowed(res.data.allowed)
    else toast.error('Einstellung konnte nicht gespeichert werden. Bitte versuche es erneut.')
    setSaving(false)
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <Swords size={16} className="shrink-0 text-[#9CA3AF]" aria-hidden="true" />
        <div>
          <Label htmlFor="duell-erlauben" className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-[#F9FAFB]">
            Andere dürfen mich herausfordern
          </Label>
          <p className="text-xs text-[#9CA3AF]">
            {allowed
              ? 'An: Azubis deines Bereichs können dich direkt oder per Zufall herausfordern.'
              : 'Aus: Niemand kann dich herausfordern. Selbst herausfordern und annehmen geht weiter.'}
          </p>
        </div>
      </div>
      <Switch
        id="duell-erlauben"
        checked={allowed}
        onCheckedChange={(v) => void umschalten(v)}
        disabled={saving}
        className="data-[state=checked]:bg-[#58CC02]"
      />
    </div>
  )
}
