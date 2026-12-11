import { NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '../../../_lib/auth'
import { NOT_FOUND, NO_STORE, fehlerAntwort, leitlinieAusAdresse } from '../../_lib/leitlinien-api'

const ROUTE = 'api/admin/leitlinien/[slug]/geoeffnet'

type Ctx = { params: Promise<{ slug: string }> }

/** POST /api/admin/leitlinien/[slug]/geoeffnet (PROJ-151): trägt die Leitlinie in „Zuletzt geöffnet“ ein (letzte 5). */
export async function POST(_request: Request, ctx: Ctx) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const { slug } = await ctx.params
  const leitlinie = leitlinieAusAdresse(slug)
  if (!leitlinie) return NOT_FOUND()

  const { error } = await auth.supabase.rpc('leitlinie_geoeffnet', { p_leitlinie: leitlinie.slug })
  if (error) return fehlerAntwort(ROUTE, error)
  return NextResponse.json({ ok: true }, { headers: NO_STORE })
}
