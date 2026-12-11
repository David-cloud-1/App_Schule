import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { chainMock } from '@/test/supabase-chain-mock'

vi.mock('@/app/api/admin/_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))
vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn() }))

import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { GET as eigenLesen, POST as eigenErzeugen, DELETE as eigenAbschalten } from './ablaeufe/[id]/link/route'
import { GET as regalLesen, POST as regalErzeugen, DELETE as regalAbschalten } from './regal/[id]/link/route'
import { GET as regalListe } from './regal/route'
import { GET as adminListe } from './links/route'
import { GET as materialien } from './materialien/route'

/**
 * Lösungslink (PROJ-151): Schnittstellen. Die Art geht als `?art=loesungen` hinein und
 * kommt als `p_art` bei der Datenbank an. Ohne Angabe bleibt alles wie vor PROJ-151.
 */

const A1 = '22222222-2222-4222-8222-222222222222'
const F1 = '44444444-4444-4444-8444-444444444444'
const CODE = 'ef56'.repeat(12)
const ctxA = { params: Promise.resolve({ id: A1 }) }
const ctxF = { params: Promise.resolve({ id: F1 }) }
const linkJson = { code: CODE, erzeugtAm: '2026-12-10T10:00:00Z', aufrufe: 0, letzterAufruf: null }
const url = (art?: string) => `http://x/api${art === undefined ? '' : `?art=${art}`}`

let rpc: ReturnType<typeof vi.fn>
let db: ReturnType<typeof chainMock>
let tabellen: Record<string, unknown>
let dateiDa: boolean

function anmelden(antworten: Record<string, { data?: unknown; error?: unknown }> = {}) {
  const alle: Record<string, { data?: unknown; error?: unknown }> = {
    regal_anpassen_quelle: { data: [{ ablauf_id: A1, owner_id: 'besitzerin' }] },
    ...antworten,
  }
  rpc = vi.fn((name: string) => Promise.resolve({ data: null, error: null, ...(alle[name] ?? {}) }))
  db = chainMock((t) => ({ data: tabellen[t] ?? null }), { rpc })
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
    error: null,
    user: { id: 'u1', email: 'l@schule.de' },
    supabase: db.client,
    role: 'teacher',
    isSuperAdmin: false,
    isDepartmentAdmin: false,
    suggestedDepartmentId: null,
  } as never)
  const speicher = {
    createSignedUrl: vi.fn(() => Promise.resolve({ data: dateiDa ? { signedUrl: 'https://speicher/x' } : null })),
  }
  const svc = chainMock(() => ({ data: [] }), { storage: { from: () => speicher } })
  vi.mocked(createServiceClient).mockReturnValue(svc.client as never)
}

const meineSeite = {
  id: A1, owner_id: 'u1', werkzeug: 'skript', status: 'fertig', antwort: 'cover: x', einstellungen: { format: 'seite' },
  ergebnis: { format: 'seite', dateiname: 'a.html', titel: 'T' },
}

beforeEach(() => {
  vi.resetAllMocks()
  dateiDa = true
  tabellen = { werkzeug_ablaeufe: meineSeite }
})

describe('Ohne Anmeldung', () => {
  it('liefert 401, auch mit ?art=loesungen', async () => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: NextResponse.json({ error: 'x' }, { status: 401 }), user: null, supabase: null } as never)
    expect((await eigenLesen(new Request(url('loesungen')), ctxA)).status).toBe(401)
    expect((await eigenErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxA)).status).toBe(401)
    expect((await regalLesen(new Request(url('loesungen')), ctxF)).status).toBe(401)
    expect((await regalErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxF)).status).toBe(401)
  })
})

describe('Eigenes Material: /ablaeufe/:id/link?art=loesungen', () => {
  it('liest, erzeugt und schaltet ab mit der Art „loesungen“', async () => {
    anmelden({ link_lesen: { data: linkJson }, link_erzeugen: { data: linkJson } })
    const g = await eigenLesen(new Request(url('loesungen')), ctxA)
    expect(g.status).toBe(200)
    expect((await g.json()).link).toMatchObject({ code: CODE })
    expect(rpc).toHaveBeenCalledWith('link_lesen', { p_ablauf_id: A1, p_art: 'loesungen' })

    expect((await eigenErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxA)).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('link_erzeugen', { p_ablauf_id: A1, p_art: 'loesungen' })

    expect((await eigenAbschalten(new Request(url('loesungen'), { method: 'DELETE' }), ctxA)).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('link_abschalten', { p_ablauf_id: A1, p_art: 'loesungen' })
  })

  it('ohne Angabe gilt „azubis“ (die ausgerollte App läuft weiter)', async () => {
    anmelden({ link_lesen: { data: null } })
    await eigenLesen(new Request(url()), ctxA)
    expect(rpc).toHaveBeenCalledWith('link_lesen', { p_ablauf_id: A1, p_art: 'azubis' })
  })

  it('unbekannte Art: 400, ohne die Datenbank zu fragen', async () => {
    anmelden()
    for (const art of ['alle', 'LOESUNGEN', '']) {
      expect((await eigenLesen(new Request(url(art)), ctxA)).status).toBe(400)
      expect((await eigenErzeugen(new Request(url(art), { method: 'POST' }), ctxA)).status).toBe(400)
      expect((await eigenAbschalten(new Request(url(art), { method: 'DELETE' }), ctxA)).status).toBe(400)
    }
    expect(rpc).not.toHaveBeenCalled()
  })

  it('kein Lösungslink bei H5P (409 mit verständlichem Satz)', async () => {
    tabellen = { werkzeug_ablaeufe: { ...meineSeite, einstellungen: { format: 'h5p' }, ergebnis: { format: 'h5p', dateiname: 'a.h5p' } } }
    anmelden()
    const res = await eigenErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxA)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toMatch(/Interaktiven Seiten/)
    expect(rpc).not.toHaveBeenCalledWith('link_erzeugen', expect.anything())
  })

  it('kein Lösungslink ohne gespeicherten Inhalt (409)', async () => {
    tabellen = { werkzeug_ablaeufe: { ...meineSeite, antwort: null } }
    anmelden()
    const res = await eigenErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxA)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toMatch(/keine Inhalte gespeichert/)
    expect(rpc).not.toHaveBeenCalledWith('link_erzeugen', expect.anything())
  })

  it('fremdes Material: 404', async () => {
    tabellen = { werkzeug_ablaeufe: { ...meineSeite, owner_id: 'jemand' } }
    anmelden()
    expect((await eigenErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxA)).status).toBe(404)
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('Regal: /regal/:id/link?art=loesungen', () => {
  it('liest, erzeugt und schaltet ab mit der Art „loesungen“', async () => {
    anmelden({ regal_link_lesen: { data: { eigen: false, link: linkJson } }, regal_link_erzeugen: { data: { eigen: false, link: linkJson } } })
    expect((await regalLesen(new Request(url('loesungen')), ctxF)).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('regal_link_lesen', { p_freigabe_id: F1, p_art: 'loesungen' })
    expect((await regalErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxF)).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('regal_link_erzeugen', { p_freigabe_id: F1, p_art: 'loesungen' })
    expect((await regalAbschalten(new Request(url('loesungen'), { method: 'DELETE' }), ctxF)).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('regal_link_abschalten', { p_freigabe_id: F1, p_art: 'loesungen' })
  })

  it('fehlende Datei sperrt den Lösungslink nicht (das Blatt braucht sie nicht)', async () => {
    dateiDa = false
    anmelden({ regal_link_lesen: { data: { eigen: false, link: null } }, regal_link_erzeugen: { data: { eigen: false, link: linkJson } } })
    const g = await regalLesen(new Request(url('loesungen')), ctxF)
    expect((await g.json()).dateiFehlt).toBe(false)
    const p = await regalErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxF)
    expect(p.status).toBe(200)
  })

  it('beim Azubi-Link sperrt die fehlende Datei weiterhin', async () => {
    dateiDa = false
    anmelden()
    expect((await regalErzeugen(new Request(url(), { method: 'POST' }), ctxF)).status).toBe(409)
  })

  it('Format-Sperre der Datenbank wird zum Satz (409), Unsichtbares zu 404', async () => {
    anmelden({ regal_link_erzeugen: { error: { code: 'P0001', message: 'Einen Lösungslink gibt es nur bei Interaktiven Seiten mit gespeichertem Inhalt.' } } })
    const res = await regalErzeugen(new Request(url('loesungen'), { method: 'POST' }), ctxF)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toMatch(/Lösungslink/)
    anmelden({ regal_link_lesen: { error: { code: 'P0002', message: 'x' } } })
    expect((await regalLesen(new Request(url('loesungen')), ctxF)).status).toBe(404)
  })

  it('unbekannte Art: 400', async () => {
    anmelden()
    expect((await regalLesen(new Request(url('x')), ctxF)).status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('Listen', () => {
  it('Regal-Liste liefert „mein Lösungslink“', async () => {
    const zeile = {
      freigabe_id: F1, titel: 'Haftung', werkzeug: 'skript', format: 'seite', fach_id: null, fach_name: null,
      notiz: null, besitzer_name: 'Frau Muster', von_mir: false, mit_mir_geteilt: false, hat_datei: true,
      anpassbar: false, geladen: 0, geteilt_am: '2026-12-01', link_moeglich: true, mein_link: false, mein_loesungslink: true, gesamt: 1,
    }
    anmelden({ regal_liste: { data: [zeile] }, regal_filterwerte: { data: [] } })
    const body = await (await regalListe(new Request('http://x/api'))).json()
    expect(body.eintraege[0]).toMatchObject({ meinLink: false, meinLoesungslink: true })
  })

  it('Link-Übersicht nennt die Art', async () => {
    const zeile = (art: string) => ({
      link_id: F1, titel: 'Haftung', werkzeug: 'skript', besitzer_name: 'Frau Muster', link_von_name: 'Frau Muster',
      aus_regal: false, art, erzeugt_am: '2026-12-10T10:00:00Z', aufrufe: '1', letzter_aufruf: null, gesamt: '2',
    })
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
      error: null, user: { id: 'u1' }, supabase: chainMock(() => ({ data: null }), {
        rpc: vi.fn(() => Promise.resolve({ data: [zeile('loesungen'), zeile('azubis')], error: null })),
      }).client, role: 'admin', isSuperAdmin: true, isDepartmentAdmin: false, suggestedDepartmentId: null,
    } as never)
    const body = await (await adminListe(new Request('http://x/api?seite=1'))).json()
    expect(body.eintraege.map((e: { art: string }) => e.art)).toEqual(['loesungen', 'azubis'])
  })

  it('Meine Materialien: Lösungslink ist kein „Für Azubis (Link)“', async () => {
    anmelden()
    tabellen = {
      werkzeug_ablaeufe: [
        { id: A1, status: 'fertig', werkzeug: 'skript', titel: 'Haftung', datei_name: 'h.pdf', ergebnis: { titel: 'Haftung', dateiname: 'a.html', format: 'seite' }, kennzahlen: {}, updated_at: '2026-12-10', skript_hochgeladen_am: '2026-12-10' },
      ],
      regal_freigaben: [],
      werkzeug_links: [{ ablauf_id: A1, aufrufe: '5', art: 'loesungen' }],
    }
    const body = await (await materialien(new Request('http://x/api'))).json()
    expect(body.eintraege[0].oeffentlich).toBeFalsy()
    expect(body.eintraege[0].loesungsLink).toBe(true)
    expect(JSON.stringify(body)).not.toContain(CODE)
  })

  it('Filter „Nur öffentliche“ fragt nur Azubi-Links ab', async () => {
    anmelden()
    tabellen = { werkzeug_ablaeufe: [], regal_freigaben: [], werkzeug_links: [] }
    await materialien(new Request('http://x/api?oeffentlich=1'))
    const abfrage = db.queries.find((q) => q.table === 'werkzeug_links')
    expect(abfrage?.calls.some((c) => c.method === 'eq' && c.args[0] === 'art' && c.args[1] === 'azubis')).toBe(true)
  })
})
