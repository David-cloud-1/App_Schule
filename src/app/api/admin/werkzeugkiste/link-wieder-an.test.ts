import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { chainMock } from '@/test/supabase-chain-mock'

vi.mock('@/app/api/admin/_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))

import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { PATCH as wiederAn } from './ablaeufe/[id]/link/route'

/** PROJ-155: „Rückgängig“ nach dem Abschalten – PATCH /ablaeufe/:id/link mit `{ code }` */

const A1 = '22222222-2222-4222-8222-222222222222'
const CODE = 'ab12'.repeat(12)
const ctx = { params: Promise.resolve({ id: A1 }) }
const linkJson = { code: CODE, erzeugtAm: '2026-12-14T10:00:00Z', aufrufe: 7, letzterAufruf: null }
const meineSeite = { id: A1, owner_id: 'u1', werkzeug: 'skript', status: 'fertig', ergebnis: { format: 'seite', dateiname: 'a.html' } }

let rpc: ReturnType<typeof vi.fn>
let material: unknown

function anmelden(antwort: { data?: unknown; error?: unknown }) {
  rpc = vi.fn(() => Promise.resolve({ data: null, error: null, ...antwort }))
  const db = chainMock(() => ({ data: material }), { rpc })
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
    error: null,
    user: { id: 'u1', email: 'l@schule.de' },
    supabase: db.client,
    role: 'teacher',
    isSuperAdmin: false,
    isDepartmentAdmin: false,
    suggestedDepartmentId: null,
  } as never)
}

const anfrage = (body: unknown, art = 'azubis') =>
  new Request(`http://x/api?art=${art}`, { method: 'PATCH', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } })

beforeEach(() => {
  vi.resetAllMocks()
  material = meineSeite
})

describe('PATCH /ablaeufe/:id/link (wieder an)', () => {
  it('liefert 401 ohne Anmeldung', async () => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: NextResponse.json({ error: 'x' }, { status: 401 }), user: null, supabase: null } as never)
    expect((await wiederAn(anfrage({ code: CODE }), ctx)).status).toBe(401)
  })

  it('schaltet denselben Link wieder an und reicht Art und Code weiter', async () => {
    anmelden({ data: linkJson })
    const res = await wiederAn(anfrage({ code: CODE }, 'loesungen'), ctx)
    expect(res.status).toBe(200)
    expect((await res.json()).link).toMatchObject({ code: CODE, aufrufe: 7 })
    expect(rpc).toHaveBeenCalledWith('link_wieder_an', { p_ablauf_id: A1, p_art: 'loesungen', p_code: CODE })
  })

  it('lehnt einen ungültigen Code ab, ohne die Datenbank zu fragen', async () => {
    anmelden({ data: linkJson })
    expect((await wiederAn(anfrage({ code: 'kein-code' }), ctx)).status).toBe(400)
    expect((await wiederAn(anfrage(null), ctx)).status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('lehnt eine unbekannte Art ab', async () => {
    anmelden({ data: linkJson })
    expect((await wiederAn(anfrage({ code: CODE }, 'quatsch'), ctx)).status).toBe(400)
  })

  it('fremdes Material: 404', async () => {
    material = { ...meineSeite, owner_id: 'andere' }
    anmelden({ data: linkJson })
    expect((await wiederAn(anfrage({ code: CODE }), ctx)).status).toBe(404)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('zu spät oder schon neuer Link: 409 mit dem Satz der Datenbank', async () => {
    anmelden({ error: { code: 'P0001', message: 'Dieser Link lässt sich nicht mehr zurückholen.' } })
    const res = await wiederAn(anfrage({ code: CODE }), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('Dieser Link lässt sich nicht mehr zurückholen.')
  })
})
