// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { chainMock } from '@/test/supabase-chain-mock'

vi.mock('@/app/api/admin/_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))
vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn() }))

import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { hinweisText, LOESUNGS_HINWEISE, loesungsDateiname } from '@/lib/werkzeugkiste-loesungen'
import { GET as eigen } from './ablaeufe/[id]/loesungen/route'
import { GET as regal } from './regal/[id]/loesungen/route'

const ID = '11111111-1111-4111-8111-111111111111'
const FREI = '44444444-4444-4444-8444-444444444444'
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const req = new Request('http://t/')

let zeile: Record<string, unknown> | null
let quelle: Record<string, unknown> | null
let rpcFehler: unknown
let dateiDa: boolean
let kernAntwort: () => Response
let kernBody: Record<string, unknown> | null
let schreiben: string[]
const rpc = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  zeile = { id: ID, owner_id: 'u1', werkzeug: 'skript', status: 'fertig', schritt: 5, einstellungen: { format: 'seite' }, antwort: 'cover: x', ergebnis: { titel: 'T', format: 'seite' }, titel: 'Haftung: Teil 1/2', hat_entwurf: false }
  quelle = { ablauf_id: ID, owner_id: 'u2', titel: 'Regal-Heft', werkzeug: 'skript', antwort: 'cover: y', einstellungen: {}, ergebnis: { format: 'seite' }, besitzer_name: 'Frau Geheim', von_mir: false }
  rpcFehler = null
  dateiDa = true
  kernBody = null
  schreiben = []
  kernAntwort = () => new Response(JSON.stringify({ html: '<html>Lösungen</html>', titel: 'x', aufgaben: 3, hinweise: ['stand_abweichend', 'fremd'], unfertig: 0 }))
  const db = chainMock((_t, calls) => {
    for (const c of calls) if (['insert', 'update', 'delete', 'upsert'].includes(c.method)) schreiben.push(c.method)
    return { data: zeile }
  })
  rpc.mockImplementation(async () => ({ data: quelle ? [quelle] : [], error: rpcFehler }))
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: null, user: { id: 'u1' }, supabase: { ...db.client, rpc }, role: 'teacher' } as never)
  vi.mocked(createServiceClient).mockReturnValue({
    storage: {
      from: () => ({
        list: vi.fn(async () => ({ data: dateiDa ? [{ name: 'ausgabe' }] : [], error: null })),
        createSignedUrl: vi.fn(async (p: string) => ({ data: { signedUrl: `https://s.test/${p}` } })),
      }),
    },
  } as never)
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: { body: string }) => {
    kernBody = JSON.parse(init.body)
    return kernAntwort()
  }))
  vi.stubEnv('WERKZEUGKISTE_KERN_URL', 'https://kern.test')
  vi.stubEnv('WERKZEUGKISTE_KERN_SECRET', 'geheim')
})

describe.each([
  ['eigenes Material', () => eigen(req, ctx(ID))],
  ['Regal', () => regal(req, ctx(FREI))],
])('Zugriff: %s', (_n, ruf) => {
  it.each([401, 403])('ohne Lehrkraft-Anmeldung %i, der Kern wird nie gefragt', async (status) => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: NextResponse.json({}, { status }) } as never)
    expect((await ruf()).status).toBe(status)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('liefert das Blatt, ohne etwas zu speichern oder zwischenzuspeichern', async () => {
    const res = await ruf()
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('no-store')
    const b = await res.json()
    expect(Object.keys(b).sort()).toEqual(['aufgaben', 'dateiname', 'hinweise', 'html', 'titel', 'unfertig'])
    expect(b.hinweise).toEqual(['stand_abweichend'])
    expect(JSON.stringify(b)).not.toMatch(/Geheim|u2|cover/)
    expect(schreiben).toEqual([])
    expect(kernBody?.datum).toMatch(/^\d{2}\.\d{2}\.\d{4}$/)
  })
  it('ohne fertige Datei fragt er den Kern ohne Adresse', async () => {
    dateiDa = false
    await ruf()
    expect(kernBody).not.toHaveProperty('datei')
  })
  it('Kern-Fehler werden ruhig gemeldet', async () => {
    kernAntwort = () => new Response(JSON.stringify({ error: 'Unlesbar.', hint: 'Neu bauen.' }), { status: 422 })
    const res = await ruf()
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Unlesbar.', hint: 'Neu bauen.' })
    kernAntwort = () => new Response('{}')
    expect((await ruf()).status).toBe(500)
  })
})

describe('Eigenes Material', () => {
  it('fremd, unbekannt oder ungültig → 404', async () => {
    zeile!.owner_id = 'u2'
    expect((await eigen(req, ctx(ID))).status).toBe(404)
    zeile = null
    expect((await eigen(req, ctx(ID))).status).toBe(404)
    expect((await eigen(req, ctx('x'))).status).toBe(404)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('H5P → 400, ohne Inhalt → 409, nie übernommene eigene Seite → 409', async () => {
    zeile!.ergebnis = { format: 'h5p' }
    expect((await eigen(req, ctx(ID))).status).toBe(400)
    zeile!.ergebnis = { format: 'seite' }
    zeile!.antwort = null
    expect((await eigen(req, ctx(ID))).status).toBe(409)
    Object.assign(zeile!, { werkzeug: 'eigen', ergebnis: null })
    expect((await eigen(req, ctx(ID))).status).toBe(409)
  })
  it('liest die eigene Datei, meldet offenen Entwurf und Unfertiges', async () => {
    zeile!.hat_entwurf = true
    kernAntwort = () => new Response(JSON.stringify({ html: 'x', aufgaben: 1, hinweise: [], unfertig: 2 }))
    const b = await (await eigen(req, ctx(ID))).json()
    expect(b.hinweise).toEqual(['entwurf_offen', 'unfertig'])
    expect((kernBody?.datei as { url: string }).url).toContain(`u1/${ID}/`)
    expect(kernBody?.titel).toBe('Haftung: Teil 1/2')
    expect(b.dateiname).toBe('Haftung Teil 1 2 – Lösungen.html')
  })
})

describe('Regal', () => {
  it('nicht sichtbar (zurückgenommen, entnommen, unbekannt) → 404', async () => {
    quelle = null
    expect((await regal(req, ctx(FREI))).status).toBe(404)
    expect((await regal(req, ctx('x'))).status).toBe(404)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('Sichtbarkeit prüft nur die Datenbankfunktion, es zählt kein Download', async () => {
    await regal(req, ctx(FREI))
    expect(rpc.mock.calls).toEqual([['regal_anpassen_quelle', { p_freigabe_id: FREI }]])
    expect((kernBody?.datei as { url: string }).url).toContain(`u2/${ID}/`)
  })
  it('Datenbankfehler → 500, anderes Format → 400, ohne Inhalt → 409', async () => {
    rpcFehler = { message: 'geheim' }
    const res = await regal(req, ctx(FREI))
    expect(res.status).toBe(500)
    expect(await res.text()).not.toContain('geheim')
    rpcFehler = null
    quelle!.ergebnis = { format: 'word' }
    expect((await regal(req, ctx(FREI))).status).toBe(400)
    quelle!.ergebnis = { format: 'seite' }
    quelle!.antwort = null
    expect((await regal(req, ctx(FREI))).status).toBe(409)
  })
})

describe('Wörter', () => {
  it('Dateiname ist immer als Lösungen erkennbar', () => {
    expect(loesungsDateiname('../../Übung „CMR“')).toBe('Übung CMR – Lösungen.html')
    expect(loesungsDateiname('???')).toBe('Einheit – Lösungen.html')
  })
  it('jeder Hinweis hat einen Satz; im Regal ohne Aufforderung zum Neubauen', () => {
    for (const h of LOESUNGS_HINWEISE) expect(hinweisText(h, true, 2)).toMatch(/\.$/)
    expect(hinweisText('stand_abweichend', false)).not.toContain('Baue')
    expect(hinweisText('unfertig', true, 1)).toContain('Ein unfertiger')
  })
})
