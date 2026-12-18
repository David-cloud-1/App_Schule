'use client'

import { useState } from 'react'
import { Store } from 'lucide-react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useDepartment } from '@/components/department-provider'
import { setzeBesucheErlaubt } from '@/lib/betrieb-besuch-api'
import { hofAkkusativ } from '@/lib/betrieb-besuch'

/** Schalter „Andere dürfen meinen Betrieb/Resort ansehen“ im Profil (PROJ-162, Standard: an). */
export function BesucheErlaubenToggle({ initialAllowed }: { initialAllowed: boolean }) {
  const { hofShortName } = useDepartment()
  const hof = hofShortName || 'Betrieb'
  const [allowed, setAllowed] = useState(initialAllowed)
  const [saving, setSaving] = useState(false)

  async function umschalten(next: boolean) {
    setSaving(true)
    const res = await setzeBesucheErlaubt(next)
    if (res.ok) setAllowed(res.data.erlaubt)
    else toast.error('Einstellung konnte nicht gespeichert werden. Bitte versuche es erneut.')
    setSaving(false)
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <Store size={16} className="shrink-0 text-[#9CA3AF]" aria-hidden="true" />
        <div>
          <Label htmlFor="besuche-erlauben" className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-[#F9FAFB]">
            Andere dürfen {hofAkkusativ(hof, 'mein')} ansehen
          </Label>
          <p className="text-xs text-[#9CA3AF]">
            {allowed
              ? 'An: Azubis deines Bereichs können dich in der Rangliste besuchen und mit einem Symbol reagieren.'
              : `Aus: Niemand kann ${hofAkkusativ(hof, 'dein')} ansehen. Deine bisherigen Besucher der letzten 7 Tage siehst du weiter.`}
          </p>
        </div>
      </div>
      <Switch
        id="besuche-erlauben"
        checked={allowed}
        onCheckedChange={(v) => void umschalten(v)}
        disabled={saving}
        className="data-[state=checked]:bg-[#58CC02]"
      />
    </div>
  )
}
