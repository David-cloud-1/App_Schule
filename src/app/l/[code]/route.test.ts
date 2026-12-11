import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn() }))
vi.mock('next/server', async (orig) => ({ ...(await orig<typeof import('next/server')>()), after: (f: () => unknown) => void f() }))
vi.mock('@/lib/werkzeugkiste-server', async (orig) => ({
  ...(await orig<typeof import('@/lib/werkzeugkiste-server')>()),
  kern: vi.fn(),
  dateiVorhanden: vi.fn(() => Promise.resolve(false)),
}))

import { createServiceClient } from '@/lib/supabase-server'
import { kern } from '@/lib/werkzeugkiste-server'
import { linkBremseZuruecksetzen } from '@/lib/werkzeugkiste-links-server'
import { oeffentlichesLoesungsblatt } from '@/lib/werkzeugkiste-loesungslink-server'
import { GET } from './route'

const CODE = 'ab12'.repeat(12)
const OWNER = '11111111-1111-4111-8111-111111111111'
const ABLAUF = '22222222-2222-4222-8222-222222222222'
const ctx = (code: string) => ({ params: Promise.resolve({ code }) })
const anfrage = (ip = '1.2.3.4') => new Request(`http://localhost/l/${CODE}`, { headers: { 'x-forwarded-for': ip } })

const BLATT = `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'">
<title>Lösungen: Alt</title></head><body><h1>Lösungen: Haftung</h1><p>Aufgabe 1 · Lösung B</p></body></html>`

const treffer = { ablauf_id: ABLAUF, owner_id: OWNER, titel: 'Haftung', werkzeug: 'skript', antwort: 'cover: x', einstellungen: { format: 'seite' } }
let rpc: ReturnType<typeof vi.fn>

function dienst(opts: { zeile?: unknown; rpcFehler?: boolean } = {}) {
  rpc = vi.fn((name: string) => {
    if (name === 'loesungslink_nachschlagen') {
      return Promise.resolve(opts.rpcFehler ? { data: null, error: { message: 'x' } } : { data: opts.zeile === undefined ? [treffer] : opts.zeile, error: null })
    }
    return Promise.resolve({ data: null, error: null })
  })
  vi.mocked(createServiceClient).mockReturnValue({ rpc, storage: { from: () => ({ createSignedUrl: vi.fn() }) } } as never)
}

beforeEach(() => {
  vi.clearAllMocks()
  linkBremseZuruecksetzen()
  vi.mocked(kern).mockResolvedValue({ html: BLATT, aufgaben: 1, hinweise: ['stand_abweichend'], unfertig: 2 } as never)
})

describe('GET /l/:code (PROJ-151)', () => {
  it('liefert das Lösungsblatt ohne Anmeldung, in der Sandbox, ohne Zwischenspeicher', async () => {
    dienst()
    const res = await GET(anfrage(), ctx(CODE))
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toContain('text/html')
    const csp = res.headers.get('Content-Security-Policy') ?? ''
    expect(csp).toContain('sandbox allow-scripts allow-modals')
    expect(csp).not.toContain('allow-same-origin')
    // Nur Stile dürfen inline sein, Skripte nur über die Prüfsumme
    const skriptRegel = csp.split(';').map((t) => t.trim()).find((t) => t.startsWith('script-src')) ?? ''
    expect(skriptRegel).not.toContain('unsafe-inline')
    expect(csp).toMatch(/script-src 'sha256-[A-Za-z0-9+/=]+'/)
    expect(csp).toContain("connect-src 'none'")
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(res.headers.get('X-Robots-Tag')).toContain('noindex')
    expect(res.headers.get('Referrer-Policy')).toBe('no-referrer')
    const html = await res.text()
    expect(html).toContain('Aufgabe 1 · Lösung B')
  })

  it('fragt nur Lösungslinks ab und baut das Blatt aus dem gespeicherten Inhalt', async () => {
    dienst()
    await GET(anfrage(), ctx(CODE))
    expect(rpc).toHaveBeenCalledWith('loesungslink_nachschlagen', { p_code: CODE })
    expect(rpc).not.toHaveBeenCalledWith('link_nachschlagen', expect.anything())
    expect(kern).toHaveBeenCalledWith('/api/loesungen', expect.objectContaining({ antwort: 'cover: x', titel: 'Haftung' }), expect.any(Number))
  })

  it('zeigt keine Hinweise aus dem Fenster der Lehrkraft und keine Namen', async () => {
    dienst()
    const html = await (await GET(anfrage(), ctx(CODE))).text()
    expect(html).not.toMatch(/anderen Stand|unfertig|Baue die Einheit/)
    expect(html).not.toContain(OWNER)
    expect(html).not.toContain(ABLAUF)
  })

  it('zählt den Aufruf, ohne Besucherdaten zu übergeben', async () => {
    dienst()
    await GET(anfrage('8.8.8.8'), ctx(CODE))
    expect(rpc).toHaveBeenCalledWith('link_aufruf_zaehlen', { p_code: CODE })
    expect(JSON.stringify(rpc.mock.calls)).not.toContain('8.8.8.8')
  })

  it('ungültig, abgeschaltet, Fehler oder ohne Inhalt: überall dasselbe 404', async () => {
    for (const fall of [{ zeile: [] }, { zeile: null }, { rpcFehler: true }, { zeile: [{ ...treffer, antwort: null }] }]) {
      linkBremseZuruecksetzen()
      dienst(fall)
      const res = await GET(anfrage(), ctx(CODE))
      expect(res.status).toBe(404)
      expect(await res.text()).toContain('Dieser Link ist nicht mehr aktiv.')
    }
    dienst()
    expect((await GET(anfrage(), ctx('kein-code'))).status).toBe(404)
    expect((await GET(anfrage(), ctx(CODE.toUpperCase()))).status).toBe(404)
    expect(kern).not.toHaveBeenCalled()
  })

  it('zählt nicht, wenn nichts ausgeliefert wird', async () => {
    dienst({ zeile: [] })
    await GET(anfrage(), ctx(CODE))
    expect(rpc).not.toHaveBeenCalledWith('link_aufruf_zaehlen', expect.anything())
  })

  it('Kern nicht erreichbar: ruhige Seite mit 503, kein technischer Text, kein Zählen', async () => {
    dienst()
    vi.mocked(kern).mockRejectedValue(new Error('ECONNREFUSED kern.intern:8080'))
    const res = await GET(anfrage(), ctx(CODE))
    expect(res.status).toBe(503)
    const text = await res.text()
    expect(text).toContain('gerade nicht angezeigt')
    expect(text).not.toContain('ECONNREFUSED')
    expect(rpc).not.toHaveBeenCalledWith('link_aufruf_zaehlen', expect.anything())
  })

  it('bremst viele Aufrufe (429) und fragt dann den Kern nicht', async () => {
    dienst()
    let letzte = 200
    for (let i = 0; i < 61; i++) letzte = (await GET(anfrage('5.5.5.5'), ctx(CODE))).status
    expect(letzte).toBe(429)
    expect(vi.mocked(kern).mock.calls.length).toBe(60)
  })
})

describe('Öffentliches Blatt (oeffentlichesLoesungsblatt)', () => {
  it('setzt den Titel „Lösungen: <Titel>“ und noindex, entfernt die Regel im Dokument', () => {
    const html = oeffentlichesLoesungsblatt(BLATT, 'Haftung')
    expect(html).toContain('<title>Lösungen: Haftung</title>')
    expect(html).not.toContain('Lösungen: Alt</title>')
    expect(html).toContain('name="robots" content="noindex')
    expect(html).not.toMatch(/http-equiv\s*=\s*["']?content-security-policy/i)
  })

  it('maskiert den Titel', () => {
    const html = oeffentlichesLoesungsblatt(BLATT, '<img src=x onerror=alert(1)>')
    expect(html).toContain('<title>Lösungen: &lt;img src=x onerror=alert(1)&gt;</title>')
  })

  it('hat genau ein Skript: den Druck-Knopf, dessen Prüfsumme in der Regel steht', async () => {
    const html = oeffentlichesLoesungsblatt(BLATT, 'Haftung')
    const skripte = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    expect(skripte).toHaveLength(1)
    expect(skripte[0]).toContain('window.print()')
    expect(html).toContain('<button type="button" id="ll-drucken">Drucken</button>')
    const { LOESUNGSLINK_CSP } = await import('@/lib/werkzeugkiste-loesungslink-server')
    const hash = createHash('sha256').update(skripte[0], 'utf8').digest('base64')
    expect(LOESUNGSLINK_CSP).toContain(`'sha256-${hash}'`)
  })

  it('entfernt fremde Skripte vorsorglich', () => {
    const boese = BLATT.replace('<p>', '<script>alert(1)</script><SCRIPT src="x"></SCRIPT><p>')
    const html = oeffentlichesLoesungsblatt(boese, 'Haftung')
    expect(html).not.toContain('alert(1)')
    expect(html.match(/<script/gi)).toHaveLength(1)
  })

  it('BUG-2: entfernt Beschreibung, og:/twitter:-Angaben und Weiterleitungen, damit die Vorschau-Karte nur den Titel zeigt', () => {
    const kopf =
      '<meta name="description" content="Aufgabe 1: Lösung B">' +
      '<meta property="og:description" content="Lösung B"><meta property=og:title content="Lösung B">' +
      "<meta name='twitter:description' content='Lösung B'>" +
      '<meta http-equiv="refresh" content="0;url=https://example.com">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">'
    const html = oeffentlichesLoesungsblatt(BLATT.replace('</head>', `${kopf}</head>`), 'Haftung')
    expect(html).not.toMatch(/description|og:|twitter:|refresh/i)
    expect(html).toContain('name="viewport"')
    expect(html).toContain('<title>Lösungen: Haftung</title>')
  })

  it('kommt auch mit einem Blatt ohne head und body zurecht', () => {
    const html = oeffentlichesLoesungsblatt('<p>Lösung</p>', 'T')
    expect(html).toContain('<title>Lösungen: T</title>')
    expect(html).toContain('id="ll-drucken"')
    expect(html).toContain('<p>Lösung</p>')
  })

  it('blendet die Leiste beim Drucken aus', () => {
    expect(oeffentlichesLoesungsblatt(BLATT, 'T')).toContain('@media print{.ll-leiste{display:none}}')
  })
})
