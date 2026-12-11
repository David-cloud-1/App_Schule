import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { dateien, sichtbareTexte } from '@/test/sichtbare-texte'
import { ALTE_BEGRIFFE } from './begriffe'
import { HILFE_IDS, hilfeIdFuer } from './hilfe-seiten'
import { HILFE_TEXTE, type HilfeText } from './hilfe-texte'
import { WERKZEUGKISTE_REITER } from './werkzeugkiste'

/** Wächter für die Hilfetexte (PROJ-140, Abschnitt D) */

const alle = Object.entries(HILFE_TEXTE)
const schritte = (t: HilfeText) => t.aufgaben.flatMap((a) => a.schritte)
/** Alles, was jemand liest, ohne die Sternchen */
const texte = (t: HilfeText) =>
  [t.titel, t.wozu, ...t.aufgaben.map((a) => a.titel), ...schritte(t), ...(t.begriffe ?? []).flatMap((b) => [b.wort, b.bedeutung])].map((s) =>
    s.replaceAll('**', ''),
  )
const woerter = (s: string) => s.replaceAll('**', '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const saetze = (s: string) => s.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length

/** Seiten aus Abschnitt C der Spec */
const SEITEN: Record<string, string> = {
  '/admin': 'start',
  '/admin/leistungsnachweise': 'nachweise',
  '/admin/leistungsnachweise/neu': 'nachweis-anlegen',
  '/admin/leistungsnachweise/abc': 'nachweis-detail',
  '/admin/leistungsnachweise/abc/fragen': 'nachweis-detail',
  '/admin/leistungsnachweise/schluessel': 'notenschluessel',
  '/admin/exam-sets': 'uebungspruefungen',
  '/admin/inhalte': 'lerninhalte',
  '/admin/werkzeugkiste': 'werkzeuge',
  '/admin/kalender': 'abwesenheiten',
  '/admin/nachschlagen': 'nachschlagen',
  '/admin/schulrecht': 'schulrecht',
  '/admin/leitlinien': 'leitlinien',
  '/admin/leitlinien/krank-und-gesundmeldung-personal': 'leitlinien',
  '/admin/leitlinien/dienst-und-fortbildungsreise/checkliste/dienstreise-beantragen': 'leitlinien',
  '/admin/lehrerzimmer': 'lehrerzimmer',
  '/admin/lehrerzimmer/neu': 'lehrerzimmer',
  '/admin/lehrerzimmer/abc/bearbeiten': 'lehrerzimmer',
  '/admin/users': 'nutzer',
  '/admin/department-settings': 'bereich',
  '/admin/shop-items': 'shop',
  '/admin/audit-log': 'protokoll',
  '/admin/konto': 'konto',
  '/admin/my-subjects': 'faecher',
}

describe('Zuordnung Seite → Hilfetext', () => {
  it.each(Object.entries(SEITEN))('%s → %s', (pfad, id) => {
    expect(hilfeIdFuer(pfad)).toBe(id)
  })

  it.each([
    '/admin/departments',
    '/admin/teacher-assignments',
    '/admin/kalender/arten',
    '/admin/users/abc',
    '/admin/users/aus-liste',
    '/admin/leistungsnachweise/abc/druck/klasse',
    '/admin/leistungsnachweise/abc/druck/loesung',
    // Werkzeug-Abläufe, Baukasten und Aktennotiz behalten ihre eigene Hilfe bzw. ihren eigenen Rahmen
    '/admin/werkzeugkiste/neu',
    '/admin/werkzeugkiste/ablauf/abc',
    '/admin/werkzeugkiste/bearbeiten/abc',
    '/admin/schulrecht/fall/abc',
    '/admin/gibtsnicht',
    '/admin/constructor',
    'toString',
  ])('%s hat keine Hilfe', (pfad) => {
    expect(hilfeIdFuer(pfad)).toBeNull()
  })

  it('jeder Text ist erreichbar: über die Adresse oder einen Reiter der Werkzeugkiste', () => {
    const reiter = WERKZEUGKISTE_REITER.map((r) => r.id as string)
    const erreichbar = new Set([...Object.values(SEITEN), ...reiter])
    expect([...erreichbar].sort()).toEqual([...HILFE_IDS].sort())
    expect(Object.keys(HILFE_TEXTE).sort()).toEqual([...HILFE_IDS].sort())
  })
})

describe('Hilfetexte: Aufbau und Längen', () => {
  it.each(alle)('%s', (_, t) => {
    expect(saetze(t.wozu)).toBeLessThanOrEqual(2)
    expect(t.aufgaben.length).toBeGreaterThanOrEqual(2)
    expect(t.aufgaben.length).toBeLessThanOrEqual(5)
    expect((t.begriffe ?? []).length).toBeLessThanOrEqual(5)
    for (const a of t.aufgaben) {
      expect(a.schritte.length, a.titel).toBeGreaterThanOrEqual(1)
      expect(a.schritte.length, a.titel).toBeLessThanOrEqual(5)
      expect(new Set(a.schritte).size, a.titel).toBe(a.schritte.length)
      for (const s of a.schritte) expect(woerter(s), s).toBeLessThanOrEqual(20)
    }
    expect(new Set(t.aufgaben.map((a) => a.titel)).size).toBe(t.aufgaben.length)
  })
})

describe('Hilfetexte: Sprache', () => {
  const TECHNIK =
    /\b(API|URL|Server|Datenbank|Cookies?|Token|JSON|HTML|Cache|Backend|Frontend|Button|Toast|Modal|Dropdown|Checkbox|Tabs?|Sidebar|Header|Upload|Download|Default|Feature|User|Login|klick\w*)\b/i

  it.each(alle)('%s: Wörterliste, keine Technik-Wörter, duzen', (_, t) => {
    for (const text of texte(t)) {
      for (const r of ALTE_BEGRIFFE) expect(r.muster.test(text), `„${r.stattdessen}“: ${text}`).toBe(false)
      expect(text).not.toMatch(TECHNIK)
      expect(text).not.toMatch(/\b(Ihnen|Ihrem|Ihres)\b|\bSie (können|müssen|sollten|dürfen|haben)\b/)
    }
  })

  it('erklärt, was die Spec verlangt', () => {
    const d = texte(HILFE_TEXTE['nachweis-detail']).join(' ')
    for (const wort of ['Entwurf', 'Offen', 'Geschlossen', 'Freigegeben', 'freigeben', 'verlängern', 'Testlauf', 'Trennschärfe']) expect(d).toContain(wort)
    const l = texte(HILFE_TEXTE.lerninhalte).join(' ')
    expect(l).toMatch(/Ausblenden/)
    expect(l).toMatch(/Löschen/)
  })
})

describe('Hilfetexte: Knopfnamen stimmen wörtlich', () => {
  const glatt = (s: string) => s.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
  const quellen = [
    ...['src/app/admin', 'src/components'].flatMap(dateien),
    ...fs.readdirSync('src/lib').filter((n) => n.endsWith('.ts') && !n.includes('.test.') && !n.startsWith('hilfe-')).map((n) => path.join('src/lib', n)),
  ].filter((p) => !p.includes('/admin/hilfe/'))
  const oberflaeche = new Set<string>()
  for (const datei of quellen) {
    for (const { text } of sichtbareTexte(datei, fs.readFileSync(datei, 'utf8'))) oberflaeche.add(glatt(text))
  }

  it('liest die Oberfläche', () => {
    expect(oberflaeche.size).toBeGreaterThan(3000)
    expect(oberflaeche.has('Neuer Leistungsnachweis')).toBe(true)
    expect(oberflaeche.has('Diesen Knopf gibt es nicht')).toBe(false)
  })

  it.each(alle)('%s', (_, t) => {
    for (const s of schritte(t)) expect((s.match(/\*\*/g) ?? []).length % 2, s).toBe(0)
    // Titel und Wörter werden nicht fett aufbereitet, dort dürfen keine Sternchen stehen
    for (const s of [t.titel, t.wozu, ...t.aufgaben.map((a) => a.titel), ...(t.begriffe ?? []).flatMap((b) => [b.wort, b.bedeutung])]) expect(s).not.toContain('**')
    const namen = schritte(t).flatMap((s) => [...s.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]))
    expect(namen.filter((n) => !oberflaeche.has(n))).toEqual([])
  })
})
