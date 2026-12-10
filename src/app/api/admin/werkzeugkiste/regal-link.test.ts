import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { chainMock } from '@/test/supabase-chain-mock'

vi.mock('@/app/api/admin/_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))
vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn() }))

import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { GET as lesen, POST as erzeugen, DELETE as abschalten } from './regal/[id]/link/route'
import { GET as regalListe } from './regal/route'
import { GET as adminListe } from './links/route'

/**
 * Link für Azubis aus dem Regal (PROJ-150): Schnittstellen. Sichtbarkeit,
 * Format und „ein Link je Person“ prüft die Datenbank; hier wird geprüft, dass
 * die Routen anmelden verlangen, die richtigen Funktionen mit der Freigabe
 * rufen, die fehlende Datei erkennen und Fehler verständlich abbilden.
 */

const F1 = '44444444-4444-4444-8444-444444444444'
const A1 = '22222222-2222-4222-8222-222222222222'
const CODE = 'cd34'.repeat(12)
const ctx = { params: Promise.resolve({ id: F1 }) }
const ctxKaputt = { params: Promise.resolve({ id: 'kein-uuid' }) }
const linkJson = { code: CODE, erzeugtAm: '2026-12-07T10:00:00Z', aufrufe: 2, letzterAufruf: null }

let rpc: ReturnType<typeof vi.fn>
let dateiDa: boolean

function anmelden(opts: { super?: boolean; antworten?: Record<string, { data?: unknown; error?: unknown }> } = {}) {
  const antworten: Record<string, { data?: unknown; error?: unknown }> = {
    regal_anpassen_quelle: { data: [{ ablauf_id: A1, owner_id: 'besitzerin' }] },
    ...(opts.antworten ?? {}),
  }
  rpc = vi.fn((name: string) => Promise.resolve({ data: null, error: null, ...(antworten[name] ?? {}) }))
  const db = chainMock(() => ({ data: null }), { rpc })
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
    error: null,
    user: { id: 'u1', email: 'l@schule.de' },
    supabase: db.client,
    role: opts.super ? 'admin' : 'teacher',
    isSuperAdmin: !!opts.super,
    isDepartmentAdmin: false,
    suggestedDepartmentId: null,
  } as never)
  const speicher = {
    createSignedUrl: vi.fn(() => Promise.resolve({ data: dateiDa ? { signedUrl: 'https://speicher/x' } : null })),
  }
  const svc = chainMock(() => ({ data: [] }), { storage: { from: () => speicher } })
  vi.mocked(createServiceClient).mockReturnValue(svc.client as never)
}

beforeEach(() => {
  vi.resetAllMocks()
  dateiDa = true
})

describe('Ohne Anmeldung', () => {
  it('liefert 401 auf GET, POST und DELETE', async () => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
      error: NextResponse.json({ error: 'x' }, { status: 401 }),
      user: null,
      supabase: null,
    } as never)
    expect((await lesen(new Request('http://x'), ctx)).status).toBe(401)
    expect((await erzeugen(new Request('http://x', { method: 'POST' }), ctx)).status).toBe(401)
    expect((await abschalten(new Request('http://x', { method: 'DELETE' }), ctx)).status).toBe(401)
  })
})

describe('GET /regal/:id/link', () => {
  it('liefert den eigenen Link mit Datei-Stand, nie zwischengespeichert', async () => {
    anmelden({ antworten: { regal_link_lesen: { data: { eigen: false, link: linkJson } } } })
    const res = await lesen(new Request('http://x'), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ eigen: false, link: linkJson, dateiFehlt: false })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(rpc).toHaveBeenCalledWith('regal_link_lesen', { p_freigabe_id: F1, p_art: 'azubis' })
  })

  it('meldet eine fehlende Datei', async () => {
    dateiDa = false
    anmelden({ antworten: { regal_link_lesen: { data: { eigen: false, link: null } } } })
    expect(await (await lesen(new Request('http://x'), ctx)).json()).toEqual({ eigen: false, link: null, dateiFehlt: true })
  })

  it('gibt nie die Kennung oder den Speicherort der Besitzerin heraus', async () => {
    anmelden({ antworten: { regal_link_lesen: { data: { eigen: false, link: linkJson } } } })
    const text = await (await lesen(new Request('http://x'), ctx)).text()
    expect(text).not.toContain('besitzerin')
    expect(text).not.toContain(A1)
  })

  it('sagt 404, wenn das Material nicht (mehr) sichtbar ist, und bei kaputter ID', async () => {
    anmelden({ antworten: { regal_link_lesen: { error: { code: 'P0002', message: 'Dieses Material ist nicht mehr im Regal.' } } } })
    const res = await lesen(new Request('http://x'), ctx)
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('Dieses Material ist nicht mehr im Regal.')
    rpc.mockClear()
    expect((await lesen(new Request('http://x'), ctxKaputt)).status).toBe(404)
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('POST /regal/:id/link', () => {
  it('erzeugt den Link über die Datenbankfunktion mit der Freigabe', async () => {
    anmelden({ antworten: { regal_link_erzeugen: { data: { eigen: false, link: linkJson } } } })
    const res = await erzeugen(new Request('http://x', { method: 'POST' }), ctx)
    expect(res.status).toBe(200)
    expect((await res.json()).link.code).toBe(CODE)
    expect(rpc).toHaveBeenCalledWith('regal_link_erzeugen', { p_freigabe_id: F1, p_art: 'azubis' })
  })

  it('erzeugt keinen Link, wenn die Datei fehlt (409)', async () => {
    dateiDa = false
    anmelden()
    const res = await erzeugen(new Request('http://x', { method: 'POST' }), ctx)
    expect(res.status).toBe(409)
    expect(rpc).not.toHaveBeenCalledWith('regal_link_erzeugen', expect.anything())
  })

  it('zeigt die Format-Sperre als verständlichen Satz (409)', async () => {
    anmelden({ antworten: { regal_link_erzeugen: { error: { code: 'P0001', message: 'Einen Link für Azubis gibt es nur bei der Interaktiven Seite.' } } } })
    const res = await erzeugen(new Request('http://x', { method: 'POST' }), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toContain('Interaktiven Seite')
  })

  it('bildet „nicht erlaubt“ als 404 ab und nennt keine Technik bei unlesbarer Antwort', async () => {
    anmelden({ antworten: { regal_link_erzeugen: { error: { code: '42501', message: 'Nicht erlaubt.' } } } })
    expect((await erzeugen(new Request('http://x', { method: 'POST' }), ctx)).status).toBe(404)
    anmelden({ antworten: { regal_link_erzeugen: { data: { unsinn: true } } } })
    const res = await erzeugen(new Request('http://x', { method: 'POST' }), ctx)
    expect(res.status).toBe(500)
    expect((await res.json()).error).not.toMatch(/unsinn|rpc|supabase/i)
  })
})

describe('DELETE /regal/:id/link', () => {
  it('schaltet den eigenen Link ab', async () => {
    anmelden()
    const res = await abschalten(new Request('http://x', { method: 'DELETE' }), ctx)
    expect(res.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('regal_link_abschalten', { p_freigabe_id: F1, p_art: 'azubis' })
  })
})

describe('Regal-Liste: Filter und Felder', () => {
  const zeile = {
    freigabe_id: F1, titel: 'Haftung', werkzeug: 'skript', format: 'seite', fach_id: null, fach_name: null,
    notiz: null, besitzer_name: 'Frau Muster', von_mir: false, mit_mir_geteilt: false, hat_datei: true,
    anpassbar: false, geladen: 0, geteilt_am: '2026-12-01', link_moeglich: true, mein_link: true, gesamt: 1,
  }

  it('reicht „nur mit meinem Link“ an die Datenbank weiter und liefert die neuen Felder', async () => {
    anmelden({ antworten: { regal_liste: { data: [zeile] }, regal_filterwerte: { data: [] } } })
    const res = await regalListe(new Request('http://x/api?link=mein'))
    expect(res.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('regal_liste', expect.objectContaining({ p_nur_mein_link: true }))
    expect((await res.json()).eintraege[0]).toMatchObject({ linkMoeglich: true, meinLink: true })
  })

  it('ohne Angabe: alle; unbekannter Wert: 400', async () => {
    anmelden({ antworten: { regal_liste: { data: [] }, regal_filterwerte: { data: [] } } })
    await regalListe(new Request('http://x/api'))
    expect(rpc).toHaveBeenCalledWith('regal_liste', expect.objectContaining({ p_nur_mein_link: false }))
    expect((await regalListe(new Request('http://x/api?link=fremd'))).status).toBe(400)
  })

  it('ohne Datei ist kein Link möglich', async () => {
    anmelden({ antworten: { regal_liste: { data: [{ ...zeile, hat_datei: false }] }, regal_filterwerte: { data: [] } } })
    expect((await (await regalListe(new Request('http://x/api'))).json()).eintraege[0].linkMoeglich).toBe(false)
  })
})

describe('Link-Übersicht des Super-Admins', () => {
  it('nennt Besitzerin und „Link von“', async () => {
    const zeile = {
      link_id: F1, titel: 'Haftung', werkzeug: 'skript', besitzer_name: 'Frau Muster', link_von_name: 'Herr Kollege',
      aus_regal: true, erzeugt_am: '2026-12-07T10:00:00Z', aufrufe: '3', letzter_aufruf: null, gesamt: '1',
    }
    anmelden({ super: true, antworten: { link_admin_liste: { data: [zeile] } } })
    const body = await (await adminListe(new Request('http://x/api?seite=1'))).json()
    expect(body.eintraege[0]).toMatchObject({ besitzerName: 'Frau Muster', linkVonName: 'Herr Kollege', ausRegal: true })
  })
})
