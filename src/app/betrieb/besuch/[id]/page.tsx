import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { BesuchClient } from '@/components/betrieb-besuch/besuch-client'

export default async function BetriebBesuchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/betrieb/besuch/${id}`)}`)

  return <BesuchClient besitzerId={id} />
}
