import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireContentAdmin } from '../_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { saeubern, SUCH_GRUPPEN, type SuchAntwort, type SuchGruppe, type SuchGruppeId } from '@/lib/schnellsuche'
import { suchbar, suchWoerterMitVarianten } from '@/lib/schnellsuche-server'
import { BEREICHS_GRUPPEN, GRUPPEN_SUCHE, type SuchKontext } from './_lib/gruppen'

/** Braucht eine Gruppe länger, gilt sie als ausgefallen; die anderen erscheinen trotzdem */
export const GRUPPEN_FRIST_MS = 2000

const Anfrage = z.object({
  // Lange Texte werden still auf 100 Zeichen gekürzt (Edge Case), nur Unsinn wird abgelehnt
  q: z.string().max(5000),
  bereich: z.string().uuid().optional(),
})

const KEIN_CACHE = { 'Cache-Control': 'no-store' }

function mitFrist<T>(arbeit: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const uhr = setTimeout(() => reject(new Error('Frist abgelaufen')), ms)
    arbeit.then(
      (wert) => {
        clearTimeout(uhr)
        resolve(wert)
      },
      (fehler) => {
        clearTimeout(uhr)
        reject(fehler)
      },
    )
  })
}

async function suche(ctx: SuchKontext, gruppen: readonly SuchGruppeId[]) {
  const ergebnisse = await Promise.allSettled(gruppen.map((id) => mitFrist(GRUPPEN_SUCHE[id](ctx), GRUPPEN_FRIST_MS)))
  const fertig: SuchGruppe[] = []
  const ausgefallen: SuchGruppeId[] = []
  ergebnisse.forEach((e, i) => {
    if (e.status === 'fulfilled') fertig.push(e.value)
    // Nur die Gruppe protokollieren, nie den Suchtext
    else {
      ausgefallen.push(gruppen[i])
      console.error('[POST /api/admin/schnellsuche] Gruppe ausgefallen:', gruppen[i])
    }
  })
  return { fertig, ausgefallen }
}

/**
 * POST /api/admin/schnellsuche (PROJ-141) — durchsucht alle Inhaltsgruppen gleichzeitig mit den
 * Rechten der Person. Rein lesend; der Suchtext kommt nur im Nachrichtenkörper und wird weder
 * gespeichert noch protokolliert. Gebremst wird im Proxy (Zähler „suche“).
 */
export async function POST(request: NextRequest) {
  const auth = await requireContentAdmin()
  if (auth.error) return auth.error

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 })
  }
  const parsed = Anfrage.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 })

  const text = saeubern(parsed.data.q)
  const leer: SuchAntwort = { gruppen: [], ausgefallen: [] }
  // Nur Leerzeichen oder Sonderzeichen: keine Suche, kein Fehler
  if (!suchbar(text)) return NextResponse.json(leer, { headers: KEIN_CACHE })

  // Bereich: nach Klick auf den Hinweis der genannte (jede Lehrer-Rolle darf jeden Bereich
  // wählen, PROJ-70), sonst der Umschalter beim Absenden
  const angefragt = parsed.data.bereich
  if (angefragt && !auth.departmentIds.includes(angefragt)) {
    return NextResponse.json({ error: 'Diesen Bereich gibt es nicht.' }, { status: 400 })
  }
  const bereiche = angefragt ? [angefragt] : auth.scopeDepartmentIds

  const { data: deps } = await auth.supabase.from('departments').select('id, name')
  const bereichName = new Map(((deps ?? []) as { id: string; name: string }[]).map((d) => [d.id, d.name]))

  let service: SupabaseClient | null = null
  const ctx: SuchKontext = {
    supabase: auth.supabase,
    service: () => (service ??= createServiceClient() as unknown as SupabaseClient),
    userId: auth.user.id,
    isSuperAdmin: auth.isSuperAdmin,
    bereiche,
    bereichName,
    text,
    woerter: suchWoerterMitVarianten(text),
  }

  const { fertig, ausgefallen } = await suche(ctx, SUCH_GRUPPEN)
  const antwort: SuchAntwort = {
    gruppen: SUCH_GRUPPEN.map((id) => fertig.find((g) => g.id === id)).filter((g): g is SuchGruppe => !!g && g.gesamt > 0),
    ausgefallen,
  }

  // E3: Im gewählten Bereich nichts (bei den Bereichs-Gruppen), aber woanders? Nur mit Umschalter
  // (mehr als ein Bereich) und nur ohne ausdrücklich angefragten Bereich.
  const imBereichLeer = !fertig.some((g) => BEREICHS_GRUPPEN.includes(g.id) && g.gesamt > 0)
  if (!angefragt && bereiche?.length === 1 && auth.departmentIds.length > 1 && imBereichLeer) {
    const andere = auth.departmentIds.filter((id) => id !== bereiche[0])
    const zaehlung = await Promise.all(
      andere.map(async (id) => {
        const { fertig: dort } = await suche({ ...ctx, bereiche: [id] }, BEREICHS_GRUPPEN)
        return { id, name: bereichName.get(id) ?? 'Anderer Bereich', anzahl: dort.reduce((s, g) => s + g.gesamt, 0) }
      }),
    )
    const mitTreffern = zaehlung.filter((b) => b.anzahl > 0)
    if (mitTreffern.length > 0) antwort.andereBereiche = mitTreffern
  }

  return NextResponse.json(antwort, { headers: KEIN_CACHE })
}
