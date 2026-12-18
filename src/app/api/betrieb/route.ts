import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { ladeBetriebStand } from '@/lib/betrieb-stand-server'

/**
 * GET /api/betrieb – Stand von „Mein Betrieb" (PROJ-34): Land, Items, Lager.
 *
 * Alle Käufe kommen über die Service-Rolle, weil Azubis deaktivierte Items nicht
 * mehr per RLS lesen dürfen, sie aber weiter besitzen und setzen können (wie in
 * PROJ-20 BUG-2). Strikt auf die eigenen Käufe des angemeldeten Nutzers begrenzt.
 */
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const stand = await ladeBetriebStand(createServiceClient(), user.id)
  if (!stand) return NextResponse.json({ error: 'Failed to load Betrieb' }, { status: 500 })
  return NextResponse.json(stand)
}
