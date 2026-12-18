import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { chainMock } from '@/test/supabase-chain-mock'

vi.mock('@/app/api/admin/_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))
vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn() }))

import { NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '@/app/api/admin/_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import { findeWerkzeug } from '@/lib/werkzeugkiste'
import { FEHLER_AUFTRAG_MARKE, HINWEIS_ECHTE_FIRMEN } from '@/lib/werkzeugkiste-belege'
import { fehlerSoll } from '@/lib/werkzeugkiste-belege-server'
import type { Struktur } from '@/lib/werkzeugkiste-editor'
import { anderesWerkzeugErlaubt } from '@/lib/werkzeugkiste-materialien'
import { POST as neuerAblauf } from './ablaeufe/route'
import { PATCH as ablaufSpeichern } from './ablaeufe/[id]/route'
import { POST as pruefen } from './ablaeufe/[id]/pruefen/route'
import { POST as kopieren } from './ablaeufe/[id]/kopie/route'

/**
 * PROJ-164 Belege-Werkstatt: Anlegen mit Fall, Prüfen (Umwandeln, Fehler einbauen, Belege prüfen)
 * und die Sperren (kein Wechsel, keine Kopie). Das Werkzeug ist bis zum Frontend nicht freigeschaltet;
 * der Test schaltet es für sich frei.
 */

const ID = '11111111-1111-4111-8111-111111111111'
const ctx = { params: Promise.resolve({ id: ID }) }
const FALL = 'Komplettladung Kühlware (18 Paletten, 12,6 t) von Nürnberg nach Mailand, Abholung am 10.03.'

const werkzeug = findeWerkzeug('belege')!
const warAktiv = werkzeug.aktiv

const BASIS_ZEILE = {
  id: ID,
  owner_id: 'u1',
  werkzeug: 'belege',
  status: 'laeuft',
  schritt: 3,
  datei_name: null,
  datei_groesse: null,
  kennzahlen: { seiten: 0, loesungen: 0, bilder: 0, tabellen: 0, zeichen: FALL.length, fall: FALL },
  gliederung: [],
  auswahl: { seiten: '', abschnitte: [] },
  einstellungen: { format: 'seite', niveau: 'mittel', bildungsgang: 'auto', lernfeld: '', umfang: '', fehler: 'an', fehlerzahl: '2', belege: 'rechnung' },
  prompt: 'Auftrag',
  antwort: null,
  pruefung: null,
  ergebnis: null,
  updated_at: '2026-12-18T08:00:00Z',
}

/** Was der Kern aus einer Antwort der KI macht: eine stimmige Rechnung */
function seite(): Struktur {
  return {
    cover: { title: 'Kühlware nach Mailand' },
    chapters: [
      { title: 'Ausgangssituation', elements: [{ type: 'text', content: '<p>Fall</p>' }] },
      {
        title: 'Belege',
        elements: [
          {
            type: 'beleg',
            art: 'rechnung',
            felder: {
              rechnungssteller: 'Frankenland Spedition GmbH',
              rechnungsempfaenger: 'Feinkost Ostermann KG',
              rechnungsnummer: 'R-2027-118',
              rechnungsdatum: '14.03.2027',
              leistungsdatum: '10.03.2027',
              steuernummer: 'DE 123 456 789',
              netto: '1.900,00 €',
              ust_satz: '19 %',
              ust_betrag: '361,00 €',
              brutto: '2.261,00 €',
            },
            positionen: [
              { pos: '1', beschreibung: 'Komplettladung', menge: '1', einheit: 'Ladung', einzelpreis: '1.850,00', betrag: '1.850,00' },
              { pos: '2', beschreibung: 'Nachnahmegebühr', menge: '1', einheit: 'Stück', einzelpreis: '50,00', betrag: '50,00' },
            ],
          },
        ],
      },
      { title: 'Arbeitsaufträge', elements: [{ type: 'freitext', question: '<p>A</p>', solution: '<p>L</p>', nur_lehrkraft: true }] },
    ],
  }
}

let zeile: Record<string, unknown> | null
let db: ReturnType<typeof chainMock>
let speicher: Record<string, ReturnType<typeof vi.fn>>
let kernFetch: ReturnType<typeof vi.fn>

function anmelden() {
  db = chainMock(
    (_table, calls) => {
      const methods = calls.map((c) => c.method)
      if (methods.includes('update')) {
        const upd = calls.find((c) => c.method === 'update')!.args[0] as Record<string, unknown>
        zeile = zeile ? { ...zeile, ...upd } : null
        return { data: zeile }
      }
      if (methods.includes('delete')) return { data: null }
      if (methods.includes('insert')) {
        const ins = calls.find((c) => c.method === 'insert')!.args[0] as Record<string, unknown>
        zeile = { ...BASIS_ZEILE, ...ins, schritt: 1, kennzahlen: null, prompt: null }
        return { data: zeile }
      }
      return { data: zeile, count: 0 }
    },
    { rpc: vi.fn().mockResolvedValue({ data: 0, error: null }) },
  )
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

function json(body: unknown, method = 'POST') {
  return new Request('http://test.local', { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } })
}

function kernAntwort(body: unknown, status = 200) {
  kernFetch.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }))
}

function kernAufruf(pfad: string) {
  const i = kernFetch.mock.calls.findIndex((c) => String(c[0]).endsWith(pfad))
  return i < 0 ? null : JSON.parse((kernFetch.mock.calls[i][1] as RequestInit).body as string)
}

beforeEach(() => {
  vi.clearAllMocks()
  werkzeug.aktiv = true
  zeile = { ...BASIS_ZEILE }
  speicher = {
    createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'https://speicher.test/lesen?token=t' } }),
    createSignedUploadUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'https://speicher.test/schreiben?token=t' } }),
    list: vi.fn().mockResolvedValue({ data: [{ name: 'einlesung.zip' }] }),
    remove: vi.fn().mockResolvedValue({ data: [] }),
  }
  vi.mocked(createServiceClient).mockReturnValue({ storage: { from: () => speicher } } as never)
  kernFetch = vi.fn()
  vi.stubGlobal('fetch', kernFetch)
  vi.stubEnv('WERKZEUGKISTE_KERN_URL', 'https://kern.test')
  vi.stubEnv('WERKZEUGKISTE_KERN_SECRET', 'geheim')
  anmelden()
})

afterAll(() => {
  werkzeug.aktiv = warAktiv
})

describe('Belege-Werkstatt: anlegen (PROJ-164)', () => {
  it('legt den Ablauf mit dem Fall an und übernimmt die Einstellungen', async () => {
    kernAntwort({ zeichen: FALL.length })
    const res = await neuerAblauf(
      json({ werkzeug: 'belege', fall: FALL, einstellungen: { verkehrstraeger: 'strasse', raum: 'grenzueberschreitend', unbekannt: 'x' } }),
    )
    expect(res.status).toBe(201)
    expect(kernAufruf('/api/einlesen-fall')).toMatchObject({ fall: FALL })
    expect(kernAufruf('/api/einlesen-fall').einlesung_ziel.url).toContain('schreiben')
    const insert = db.writes.find((w) => w.method === 'insert')!.payload as { einstellungen: Record<string, string> }
    expect(insert.einstellungen).toMatchObject({ raum: 'grenzueberschreitend', verkehrstraeger: 'strasse', format: 'seite' })
    expect(insert.einstellungen).not.toHaveProperty('unbekannt')
    const update = db.writes.find((w) => w.method === 'update')!.payload as { kennzahlen: Record<string, unknown>; schritt: number }
    expect(update.kennzahlen).toMatchObject({ zeichen: FALL.length, fall: FALL })
    expect(update.schritt).toBe(2)
  })

  it('weist einen zu kurzen Fall verständlich ab, ohne etwas anzulegen', async () => {
    const res = await neuerAblauf(json({ werkzeug: 'belege', fall: 'zu kurz' }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/mindestens 20/)
    expect(kernFetch).not.toHaveBeenCalled()
    expect(db.writes).toHaveLength(0)
  })

  it('ein Fall nur für die Belege-Werkstatt, die Belege-Werkstatt nicht mit Datei', async () => {
    expect((await neuerAblauf(json({ werkzeug: 'skript', fall: FALL }))).status).toBe(400)
    const mitDatei = await neuerAblauf(json({ werkzeug: 'belege', datei: { name: 'a.pdf', groesse: 10, typ: '' } }))
    expect(mitDatei.status).toBe(400)
    expect(db.writes).toHaveLength(0)
  })

  it('solange nicht freigeschaltet, legt niemand einen Ablauf an', async () => {
    werkzeug.aktiv = false
    const res = await neuerAblauf(json({ werkzeug: 'belege', fall: FALL }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/freigeschaltet/)
  })

  it('ohne Anmeldung: 401', async () => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValueOnce({ error: NextResponse.json({ error: 'Nicht angemeldet' }, { status: 401 }) } as never)
    expect((await neuerAblauf(json({ werkzeug: 'belege', fall: FALL }))).status).toBe(401)
  })

  it('räumt auf, wenn der Kern den Fall ablehnt', async () => {
    kernAntwort({ error: 'Der Fall ist zu kurz.' }, 400)
    const res = await neuerAblauf(json({ werkzeug: 'belege', fall: FALL }))
    expect(res.status).toBe(400)
    expect(db.writes.some((w) => w.method === 'delete')).toBe(true)
  })
})

describe('Belege-Werkstatt: Antwort prüfen (PROJ-164)', () => {
  it('wandelt um, baut die Fehler zum Finden ein, speichert die Seite und meldet die Befunde der Belege', async () => {
    kernAntwort({ lesbar: true, fehler: null, struktur: seite(), umgewandelt: true, nicht_geliefert: [], ueberzaehlig: [] })
    kernAntwort({ antwort: 'cover:\n  title: Kühlware nach Mailand\n' })
    kernAntwort({ lesbar: true, fehler: null, befunde: [{ text: 'Befund des Kerns' }], korrekturen: 0, nachbesserungsPrompt: null })
    const res = await pruefen(json({ antwort: 'title: Kühlware\nbelege: []' }), ctx)
    expect(res.status).toBe(200)

    expect(kernAufruf('/api/belege-umwandeln')).toMatchObject({ antwort: 'title: Kühlware\nbelege: []', einstellungen: { fehler: 'an' } })
    const yaml = kernAufruf('/api/editor/yaml') as { struktur: Struktur }
    const rechnung = yaml.struktur.chapters[1].elements[0] as { fehler?: unknown[] }
    expect(rechnung.fehler?.length).toBe(2)
    const auftraege = yaml.struktur.chapters[2].elements
    expect(auftraege[0]).toMatchObject({ type: 'freitext', nur_lehrkraft: true, [FEHLER_AUFTRAG_MARKE]: true })
    // Der Kern prüft die umgewandelte Seite, nicht die Antwort der KI
    expect(kernAufruf('/api/pruefen').antwort).toBe('cover:\n  title: Kühlware nach Mailand\n')

    const update = db.writes.find((w) => w.method === 'update')!.payload as {
      antwort: string
      pruefung: { lesbar: boolean; befunde: { text: string }[] }
    }
    expect(update.antwort).toBe('cover:\n  title: Kühlware nach Mailand\n')
    expect(update.pruefung.lesbar).toBe(true)
    const texte = update.pruefung.befunde.map((b) => b.text)
    expect(texte).toContain(HINWEIS_ECHTE_FIRMEN)
    expect(texte[texte.length - 1]).toBe('Befund des Kerns')
  })

  it('eine unlesbare Antwort bleibt stehen und sperrt das Bauen', async () => {
    kernAntwort({ lesbar: false, fehler: 'Die Antwort enthält keine Belege.', struktur: null, umgewandelt: false, nicht_geliefert: [], ueberzaehlig: [] })
    const res = await pruefen(json({ antwort: 'Hallo' }), ctx)
    expect(res.status).toBe(200)
    expect(kernAufruf('/api/editor/yaml')).toBeNull()
    const update = db.writes.find((w) => w.method === 'update')!.payload as { antwort: string; pruefung: { lesbar: boolean; fehler: string } }
    expect(update.antwort).toBe('Hallo')
    expect(update.pruefung).toMatchObject({ lesbar: false, fehler: 'Die Antwort enthält keine Belege.' })
  })

  it('erneut prüfen (schon eine Seite): keine weiteren Fehler', async () => {
    kernAntwort({ lesbar: true, fehler: null, struktur: seite(), umgewandelt: false, nicht_geliefert: [], ueberzaehlig: [] })
    kernAntwort({ antwort: 'cover: {}' })
    kernAntwort({ lesbar: true, fehler: null, befunde: [], korrekturen: 0, nachbesserungsPrompt: null })
    await pruefen(json({ antwort: 'cover: {}' }), ctx)
    const yaml = kernAufruf('/api/editor/yaml') as { struktur: Struktur }
    expect((yaml.struktur.chapters[1].elements[0] as { fehler?: unknown[] }).fehler).toBeUndefined()
  })

  it('ohne den Schalter „Fehler zum Finden“ baut die App keine Fehler ein', async () => {
    zeile = { ...BASIS_ZEILE, einstellungen: { ...BASIS_ZEILE.einstellungen, fehler: 'aus' } }
    kernAntwort({ lesbar: true, fehler: null, struktur: seite(), umgewandelt: true, nicht_geliefert: [], ueberzaehlig: [] })
    kernAntwort({ antwort: 'cover: {}' })
    kernAntwort({ lesbar: true, fehler: null, befunde: [], korrekturen: 0, nachbesserungsPrompt: null })
    await pruefen(json({ antwort: 'title: x' }), ctx)
    const yaml = kernAufruf('/api/editor/yaml') as { struktur: Struktur }
    expect((yaml.struktur.chapters[1].elements[0] as { fehler?: unknown[] }).fehler).toBeUndefined()
    expect(yaml.struktur.chapters[2].elements).toHaveLength(1)
  })

  it('Fehlerzahl wird auf 1 bis 5 begrenzt', () => {
    expect(fehlerSoll({ fehler: 'aus', fehlerzahl: '3' })).toBe(0)
    expect(fehlerSoll({ fehler: 'an', fehlerzahl: '9' })).toBe(5)
    expect(fehlerSoll({ fehler: 'an', fehlerzahl: '0' })).toBe(1)
    expect(fehlerSoll({ fehler: 'an', fehlerzahl: 'x' })).toBe(3)
  })
})

describe('Belege-Werkstatt: Sperren (PROJ-164)', () => {
  it('kein Wechsel zu einem Skript-Werkzeug', async () => {
    const res = await ablaufSpeichern(json({ werkzeug: 'skript' }, 'PATCH'), ctx)
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/Belege-Werkstatt/)
  })

  it('keine Kopie und kein „Anderes Werkzeug“', async () => {
    zeile = { ...BASIS_ZEILE, status: 'fertig' }
    const res = await kopieren(json({}), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toMatch(/eigenen Fall/)
    expect(anderesWerkzeugErlaubt({ ...BASIS_ZEILE, status: 'fertig' } as never).erlaubt).toBe(false)
  })
})
