import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireTeacherOrAdmin } from '../_lib/auth'
import { ERSTE_SCHRITTE_AKTIONEN } from '@/lib/erste-schritte'
import { ladeErsteSchritte, merkeSchritt, setzeAusgeblendet } from '@/lib/erste-schritte-server'

const ROUTE = 'api/admin/erste-schritte'
const KEIN_CACHE = { 'Cache-Control': 'private, no-store' }

const aktionSchema = z.object({ aktion: z.enum(ERSTE_SCHRITTE_AKTIONEN) }).strict()

const fehler = (text: string, status: number) => NextResponse.json({ error: text }, { status, headers: KEIN_CACHE })

/** Jede Lehrer-Rolle außer dem Super-Admin: Er sieht die Karte nie (E3) */
async function anmeldung() {
  const auth = await requireTeacherOrAdmin()
  if (!auth.error && auth.isSuperAdmin) {
    return { ...auth, error: fehler('Erste Schritte gibt es für den Super-Admin nicht.', 403) }
  }
  return auth
}

/** GET (PROJ-140): eigener Stand; hält dabei neu Erreichtes fest */
export async function GET() {
  const auth = await anmeldung()
  if (auth.error) return auth.error
  try {
    return NextResponse.json(await ladeErsteSchritte(auth), { headers: KEIN_CACHE })
  } catch (err) {
    console.error(`[${ROUTE}] GET`, err)
    return fehler('Der Stand konnte gerade nicht geladen werden.', 500)
  }
}

/** POST (PROJ-140): aus- und einblenden, „Fragen angesehen“ melden. Andere Schritte erkennt nur der Server. */
export async function POST(request: NextRequest) {
  const auth = await anmeldung()
  if (auth.error) return auth.error

  const parsed = aktionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fehler('Ungültige Anfrage.', 400)

  const { aktion } = parsed.data
  try {
    if (aktion === 'fragen-angesehen') {
      if (!(await merkeSchritt(auth, 'fragen'))) return fehler('Das konnte gerade nicht gespeichert werden.', 500)
    } else {
      await setzeAusgeblendet(auth, aktion === 'ausblenden')
    }
  } catch (err) {
    console.error(`[${ROUTE}] POST`, err)
    return fehler('Das konnte gerade nicht gespeichert werden.', 500)
  }
  return NextResponse.json({ ok: true }, { headers: KEIN_CACHE })
}
