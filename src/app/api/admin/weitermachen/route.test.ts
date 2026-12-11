import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { chainMock, eqValue, hasCall, selectArg, type ChainResult } from '@/test/supabase-chain-mock'

vi.mock('../_lib/auth', () => ({ requireContentAdmin: vi.fn() }))

import { requireContentAdmin } from '../_lib/auth'
import { parseWeitermachen } from '@/lib/weitermachen'
import { dienstreiseBeantragen } from '@/lib/checklisten/listen/dienstreise-beantragen'
import { sichtbareSchritte } from '@/lib/checklisten/liste'
import { GET } from './route'

type Quellen = { nachweise?: ChainResult; ablaeufe?: ChainResult; seiten?: ChainResult; checklisten?: ChainResult }
let db: ReturnType<typeof chainMock>
const quelleVon = (table: string, calls: Parameters<typeof eqValue>[0]): keyof Quellen =>
  table === 'graded_assessments' ? 'nachweise'
  : table === 'checklisten_durchlaeufe' ? 'checklisten'
  : eqValue(calls, 'status') === 'fertig' ? 'seiten' : 'ablaeufe'

function anmelden(q: Quellen, bereiche: string[] | null = null) {
  db = chainMock((table, calls) => q[quelleVon(table, calls)] ?? { data: [] })
  vi.mocked(requireContentAdmin).mockResolvedValue({
    error: null, user: { id: 'u1' }, supabase: db.client, role: 'teacher', scopeDepartmentIds: bereiche,
  } as never)
}
const abfrage = (quelle: keyof Quellen) => db.queries.find((x) => quelleVon(x.table, x.calls) === quelle)!
const zeit = (tag: number) => `2026-11-${String(tag).padStart(2, '0')}T08:00:00Z`
const nachweis = (id: string, tag: number) => ({ id, title: `Nachweis ${id}`, last_edited_at: zeit(tag) })
const material = (id: string, status: string, tag: number, extra = {}) => ({
  id, werkzeug: 'skript', status, schritt: 3, titel: status === 'fertig' ? `Titel ${id}` : null, datei_name: `${id}.docx`,
  hat_antwort: true, hat_entwurf: status === 'fertig', skript_entfernt_am: null, created_at: zeit(1), updated_at: zeit(tag),
  laeuft_ab_am: null, video_url: null, ergebnis_titel: 'E', ergebnis_format: 'seite', ergebnis_fertig_am: null,
  ergebnis_vorschau: null, ergebnis_text: null, ...extra,
})
const VARIANTE = 'dienstreise-inland'
const SCHRITTE = sichtbareSchritte(dienstreiseBeantragen, VARIANTE).map((s) => s.id)
const durchlauf = (schritte: string[], tag = 5, checkliste = 'dienstreise-beantragen') => ({
  id: `d-${checkliste}-${tag}`, checkliste, variante: VARIANTE,
  checklisten_haken: schritte.map((schritt, i) => ({ schritt, erledigt_am: zeit(tag - Math.min(i, 1)) })),
})
async function liste() {
  const body = await (await GET()).json()
  const gelesen = parseWeitermachen(body)
  // Die Oberfläche verwirft nichts
  expect(gelesen).toHaveLength(body.eintraege.length)
  expect(body.eintraege).toEqual(gelesen)
  return gelesen
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('GET /api/admin/weitermachen', () => {
  it.each([401, 403])('gibt %s der Anmeldeprüfung weiter', async (status) => {
    vi.mocked(requireContentAdmin).mockResolvedValue({ error: NextResponse.json({}, { status }) } as never)
    expect((await GET()).status).toBe(status)
  })

  it('mischt alle Quellen, neueste zuerst, mit Ziel an der Arbeitsstelle', async () => {
    anmelden({
      nachweise: { data: [nachweis('n1', 10)] },
      ablaeufe: { data: [material('a1', 'laeuft', 12)] },
      seiten: { data: [material('s1', 'fertig', 20, { entwurf_am: zeit(11) })] },
      checklisten: { data: [durchlauf(SCHRITTE.slice(0, 2), 13)] },
    })
    expect(await liste()).toEqual([
      { art: 'checkliste', id: expect.any(String), titel: dienstreiseBeantragen.titel, zuletzt: zeit(13), href: '/admin/leitlinien/dienst-und-fortbildungsreise/checkliste/dienstreise-beantragen' },
      { art: 'ablauf', id: 'a1', titel: 'a1.docx', zuletzt: zeit(12), href: '/admin/werkzeugkiste/ablauf/a1?schritt=3' },
      { art: 'seite', id: 's1', titel: 'Titel s1', zuletzt: zeit(11), href: '/admin/werkzeugkiste/bearbeiten/s1' },
      { art: 'nachweis', id: 'n1', titel: 'Nachweis n1', zuletzt: zeit(10), href: '/admin/leistungsnachweise/n1' },
    ])
  })

  it('höchstens vier', async () => {
    anmelden({
      nachweise: { data: [9, 8, 7, 6].map((t) => nachweis(`n${t}`, t)) },
      ablaeufe: { data: [material('a1', 'laeuft', 20)] },
    })
    expect((await liste()).map((e) => e.id)).toEqual(['a1', 'n9', 'n8', 'n7'])
  })

  it('fragt überall nur Eigenes und nur Passendes ab, nie Inhalte', async () => {
    anmelden({})
    expect(await liste()).toEqual([])
    expect(eqValue(abfrage('nachweise').calls, 'created_by')).toBe('u1')
    expect(eqValue(abfrage('nachweise').calls, 'status')).toBe('draft')
    for (const q of ['ablaeufe', 'seiten', 'checklisten'] as const) expect(eqValue(abfrage(q).calls, 'owner_id')).toBe('u1')
    expect(eqValue(abfrage('seiten').calls, 'hat_entwurf')).toBe(true)
    // Verfallene und nicht eingelesene Abläufe fehlen
    expect(abfrage('ablaeufe').calls.find((c) => c.method === 'gt')!.args[0]).toBe('laeuft_ab_am')
    expect(abfrage('ablaeufe').calls).toContainEqual({ method: 'not', args: ['kennzahlen', 'is', null] })
    for (const q of db.queries) expect(selectArg(q.calls)).not.toMatch(/(^|, )(prompt|antwort|entwurf|ergebnis)(,|$)/)
  })

  it('Bereichs-Umschalter gilt nur für Nachweise', async () => {
    anmelden({}, ['dep-1'])
    await GET()
    expect(abfrage('nachweise').calls).toContainEqual({ method: 'in', args: ['department_id', ['dep-1']] })
    for (const q of ['ablaeufe', 'seiten', 'checklisten'] as const) expect(hasCall(abfrage(q).calls, 'in')).toBe(false)
    anmelden({}, null)
    await GET()
    expect(hasCall(abfrage('nachweise').calls, 'in')).toBe(false)
  })

  it('Checklisten: ohne Haken, fertig oder unbekannt erscheinen nicht', async () => {
    expect(SCHRITTE.length).toBeGreaterThan(1)
    anmelden({
      checklisten: {
        data: [durchlauf([]), durchlauf(SCHRITTE), durchlauf(['gibt-es-nicht']), durchlauf(['x'], 5, 'unbekannt')],
      },
    })
    expect(await liste()).toEqual([])
  })

  it.each(['nachweise', 'ablaeufe', 'seiten', 'checklisten'] as const)('fällt „%s“ aus, erscheinen die anderen', async (aus) => {
    const alle: Quellen = {
      nachweise: { data: [nachweis('n1', 10)] },
      ablaeufe: { data: [material('a1', 'laeuft', 12)] },
      seiten: { data: [material('s1', 'fertig', 11, { entwurf_am: zeit(11) })] },
      checklisten: { data: [durchlauf(SCHRITTE.slice(0, 1))] },
    }
    anmelden({ ...alle, [aus]: { error: { message: 'boom' } } })
    expect(await liste()).toHaveLength(3)
  })

  it('fallen alle aus: 500 ohne technische Angaben', async () => {
    const kaputt = { error: { message: 'boom' } }
    anmelden({ nachweise: kaputt, ablaeufe: kaputt, seiten: kaputt, checklisten: kaputt })
    const res = await GET()
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('boom')
  })
})
