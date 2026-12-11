import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireTeacherOrAdmin } from '../../../_lib/auth'
import { NOT_FOUND, NO_STORE, fehlerAntwort, leitlinieAusAdresse } from '../../_lib/leitlinien-api'

const ROUTE = 'api/admin/leitlinien/[slug]/anheften'
const schema = z.object({ angeheftet: z.boolean({ message: 'Ungültige Eingabe.' }) }).strict()

type Ctx = { params: Promise<{ slug: string }> }

/**
 * PUT /api/admin/leitlinien/[slug]/anheften {angeheftet} (PROJ-151): heftet an oder löst.
 * Gewünschter Zustand statt „umschalten“ (Doppelklick und zwei Geräte schaden nicht).
 * Höchstens 10 angeheftete; die Grenze prüft die Datenbank atomar (409 mit verständlichem Satz).
 */
export async function PUT(request: NextRequest, ctx: Ctx) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const { slug } = await ctx.params
  const leitlinie = leitlinieAusAdresse(slug)
  if (!leitlinie) return NOT_FOUND()

  let roh: unknown
  try {
    roh = await request.json()
  } catch {
    return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 })
  }
  const body = schema.safeParse(roh)
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? 'Ungültige Eingabe.' }, { status: 400 })

  const { data, error } = await auth.supabase.rpc('leitlinie_anheften', {
    p_leitlinie: leitlinie.slug,
    p_angeheftet: body.data.angeheftet,
  })
  if (error) return fehlerAntwort(ROUTE, error)
  return NextResponse.json({ angeheftet: data === true }, { headers: NO_STORE })
}
