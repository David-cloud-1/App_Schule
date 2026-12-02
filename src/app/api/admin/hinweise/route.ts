import { NextRequest, NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '../_lib/auth'
import { HINWEISE_TABELLE, hinweisAbfrageSchema, hinweisSpeichernSchema, type HinweisStand } from '@/lib/hinweise'

const ROUTE = 'api/admin/hinweise'
const KEIN_CACHE = { 'Cache-Control': 'private, no-store' }

const fehler = (text: string, status: number) => NextResponse.json({ error: text }, { status, headers: KEIN_CACHE })
const antwort = (stand: HinweisStand) => NextResponse.json(stand, { headers: KEIN_CACHE })

/** GET ?schluessel= (PROJ-142): Hat dieses Konto den Hinweis ausgeblendet? Jede Lehrer-Rolle. */
export async function GET(request: NextRequest) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error

  const parsed = hinweisAbfrageSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return fehler('Ungültige Anfrage.', 400)
  const { schluessel } = parsed.data

  const { data, error } = await auth.supabase
    .from(HINWEISE_TABELLE)
    .select('schluessel')
    .eq('owner_id', auth.user.id)
    .eq('schluessel', schluessel)
    .maybeSingle()
  if (error) {
    console.error(`[${ROUTE}] GET`, error)
    return fehler('Der Stand konnte gerade nicht geladen werden.', 500)
  }
  return antwort({ schluessel, ausgeblendet: !!data })
}

/** PUT { schluessel, ausgeblendet } (PROJ-142): aus- oder wieder einblenden, nur die eigene Zeile. */
export async function PUT(request: NextRequest) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error

  const parsed = hinweisSpeichernSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fehler('Ungültige Anfrage.', 400)
  const { schluessel, ausgeblendet } = parsed.data

  const tabelle = auth.supabase.from(HINWEISE_TABELLE)
  // ignoreDuplicates: Zweimal ausblenden ist harmlos und braucht kein Änderungsrecht
  const { error } = ausgeblendet
    ? await tabelle.upsert(
        { owner_id: auth.user.id, schluessel },
        { onConflict: 'owner_id,schluessel', ignoreDuplicates: true },
      )
    : await tabelle.delete().eq('owner_id', auth.user.id).eq('schluessel', schluessel)
  if (error) {
    console.error(`[${ROUTE}] PUT`, error)
    return fehler('Das konnte gerade nicht gespeichert werden.', 500)
  }
  return antwort({ schluessel, ausgeblendet })
}
