// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { chainMock } from '@/test/supabase-chain-mock'

vi.mock('@/app/api/admin/_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))
vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn() }))

import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { ANSEHEN_META_CSP, seiteMitSperre } from '@/lib/werkzeugkiste-ansehen-server'
import { nurWerkzeugname, titelVorschlag } from '@/lib/werkzeugkiste-regal'
import { GET as ansehen } from './regal/[id]/ansehen/route'
import { GET as freigabeLesen, PUT as freigabeSetzen } from './ablaeufe/[id]/freigabe/route'

/** PROJ-143: „Ansehen“ im Regal und sprechende Titel beim Teilen */

const F1 = '11111111-1111-4111-8111-111111111111'
const A1 = '22222222-2222-4222-8222-222222222222'
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const req = new Request('http://t/')

let quelle: Record<string, unknown> | null
let zeile: Record<string, unknown>
let geschrieben: unknown[]
let vorschauDa: boolean
const rpc = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  quelle = { ablauf_id: A1, owner_id: 'u2', titel: 'Heft', werkzeug: 'skript', antwort: 'GEHEIME-ANTWORT', einstellungen: {}, ergebnis: { format: 'seite' } }
  zeile = { id: A1, owner_id: 'u1', werkzeug: 'kahoot', status: 'fertig', titel: 'Kahoot-Quiz', datei_name: 'Incoterms.pdf', ergebnis: { format: 'xlsx' }, auszug_am: '2026-11-01', antwort: null }
  geschrieben = []
  vorschauDa = true
  const db = chainMock((_t, calls) => {
    for (const c of calls) if (c.method === 'update') geschrieben.push(c.args[0])
    return { data: zeile }
  })
  rpc.mockImplementation(async (name: string) => ({ data: name === 'regal_anpassen_quelle' ? (quelle ? [quelle] : []) : null, error: null }))
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: null, user: { id: 'u1' }, supabase: { ...db.client, rpc }, role: 'teacher' } as never)
  vi.mocked(createServiceClient).mockReturnValue({
    storage: {
      from: () => ({
        createSignedUrl: vi.fn(async (p: string) => ({ data: { signedUrl: `https://s.test/${p}` } })),
        download: vi.fn(async () => (vorschauDa ? { data: new Blob(['<p>Vorschau</p>']), error: null } : { data: null, error: {} })),
      }),
    },
  } as never)
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html><html><head><title>Ü</title></head><body>Seite</body></html>')))
})

describe('Ansehen', () => {
  it('ohne Anmeldung 401', async () => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: NextResponse.json({}, { status: 401 }) } as never)
    expect((await ansehen(req, ctx(F1))).status).toBe(401)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('nicht sichtbar, unbekannt oder ungültig: dasselbe 404', async () => {
    quelle = null
    const a = await ansehen(req, ctx(F1))
    const b = await ansehen(req, ctx('x'))
    expect([a.status, b.status]).toEqual([404, 404])
    expect(await a.json()).toEqual(await b.json())
    expect(fetch).not.toHaveBeenCalled()
  })
  it('Interaktive Seite: abgeschottet, ohne Download-Zähler und ohne KI-Antwort', async () => {
    const res = await ansehen(req, ctx(F1))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('no-store')
    expect(res.headers.get('content-security-policy')).toContain('sandbox')
    expect(res.headers.get('content-security-policy')).not.toContain('allow-same-origin')
    const html = await res.text()
    expect(html).toContain(`<head><meta http-equiv="Content-Security-Policy" content="${ANSEHEN_META_CSP}">`)
    expect(html).toContain('<title>Ü</title>')
    expect(html).not.toContain('GEHEIME')
    expect(rpc.mock.calls.map((c) => c[0])).toEqual(['regal_anpassen_quelle'])
  })
  it('Datei zeigt die Vorschau; H5P und fehlende Vorschau → 422', async () => {
    quelle = { ...quelle!, werkzeug: 'kahoot', ergebnis: { format: 'xlsx' } }
    expect(await (await ansehen(req, ctx(F1))).text()).toBe('<p>Vorschau</p>')
    vorschauDa = false
    expect((await ansehen(req, ctx(F1))).status).toBe(422)
    quelle = { ...quelle, ergebnis: { format: 'h5p' } }
    expect((await ansehen(req, ctx(F1))).status).toBe(422)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('große Seiten in Stücken bleiben unverändert, auch Umlaute an Stückgrenzen', async () => {
    const text = `<html><head></head><body>${'ä€'.repeat(4000)}</body></html>`
    const bytes = new TextEncoder().encode(text)
    const quelleStrom = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < bytes.length; i += 999) c.enqueue(bytes.slice(i, i + 999))
        c.close()
      },
    })
    const aus = await new Response(seiteMitSperre(quelleStrom)).text()
    expect(aus.replace(/<meta[^>]*>/, '')).toBe(text)
  })
})

describe('Sprechender Titel beim Teilen', () => {
  const setze = (body: object) => freigabeSetzen(new Request('http://t/', { method: 'PUT', body: JSON.stringify(body) }), ctx(A1))

  it('Regel: nur der Werkzeugname zählt als nichtssagend', () => {
    expect(nurWerkzeugname('  kahoot-quiz ', 'kahoot')).toBe(true)
    expect(nurWerkzeugname('Kahoot-Quiz Incoterms', 'kahoot')).toBe(false)
    expect(titelVorschlag('kahoot', 'Incoterms.pdf')).toBe('Kahoot-Quiz: Incoterms')
    expect(titelVorschlag('kahoot', null)).toBe('')
    expect(titelVorschlag('kahoot', `${'x'.repeat(200)}.docx`).length).toBe(120)
  })
  it('Lesen meldet, ob ein Titel nötig ist, mit Vorschlag', async () => {
    expect(await (await freigabeLesen(req, ctx(A1))).json()).toEqual({ freigabe: null, titelNoetig: true, titelVorschlag: 'Kahoot-Quiz: Incoterms' })
    zeile.titel = 'Incoterms-Quiz'
    expect(await (await freigabeLesen(req, ctx(A1))).json()).toEqual({ freigabe: null, titelNoetig: false, titelVorschlag: '' })
  })
  it.each([{}, { titel: 'KAHOOT-QUIZ' }, { titel: 'ab' }])('ohne brauchbaren Titel 400, nichts gespeichert (%o)', async (extra) => {
    expect((await setze({ stufe: 'alle', ...extra })).status).toBe(400)
    expect(geschrieben).toEqual([])
    expect(rpc).not.toHaveBeenCalled()
  })
  it('mit neuem Titel: erst speichern, dann teilen', async () => {
    expect((await setze({ stufe: 'alle', titel: ' Incoterms-Quiz ' })).status).toBe(200)
    expect(geschrieben).toEqual([expect.objectContaining({ titel: 'Incoterms-Quiz' })])
    expect(rpc).toHaveBeenCalledWith('regal_freigabe_setzen', expect.objectContaining({ p_ablauf_id: A1 }))
  })
  it('sprechender Titel: ohne neuen Titel teilen wie bisher', async () => {
    zeile.titel = 'Incoterms-Quiz'
    expect((await setze({ stufe: 'alle' })).status).toBe(200)
    expect(geschrieben).toEqual([])
  })
})
