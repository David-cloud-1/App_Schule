import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { BesucherListe } from '@/components/betrieb-besuch/besucher-liste'

export default async function BesucherPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=%2Fbetrieb%2Fbesucher')

  return <BesucherListe />
}
