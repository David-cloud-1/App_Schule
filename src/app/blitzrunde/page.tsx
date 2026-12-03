import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { toBerlinDateStr } from '@/lib/home-today'
import { BlitzRoundClient } from './blitz-round-client'

export default async function BlitzrundePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // PROJ-147 (B93): Schon heute gespielt? Dann gleich „Heute schon erledigt“
  // statt „Bereit?“. Die Runde selbst entsteht erst auf „Los geht’s“.
  const { data: playedRow } = await supabase
    .from('blitz_rounds')
    .select('id')
    .eq('user_id', user.id)
    .eq('calendar_day', toBerlinDateStr(new Date()))
    .maybeSingle()

  return <BlitzRoundClient playedToday={!!playedRow} />
}
