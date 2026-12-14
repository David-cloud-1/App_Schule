/**
 * PROJ-159: Wer schaut sich die Duell-Seiten an? (Nur auf dem Server benutzen.)
 * Azubis spielen und fordern heraus; Lehrkräfte in der Schüleransicht
 * (PROJ-144) sehen die Seiten nur.
 */
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { getCurrentDepartment } from '@/lib/departments-server'

export interface DuellViewer {
  istAzubi: boolean
  currencyName: string | undefined
}

export async function getDuellViewer(returnTo: string): Promise<DuellViewer> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(returnTo)}`)

  const [{ data: profile }, department] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    getCurrentDepartment(),
  ])
  return {
    istAzubi: (profile as { role?: string } | null)?.role === 'student',
    currencyName: department?.currencyName,
  }
}
