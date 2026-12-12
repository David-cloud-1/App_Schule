import { describe, expect, it } from 'vitest'
import daten from '@/lib/checklisten/daten/leitlinien.json'
import { blockText, findeAnker, setzeLeitlinie, woerter } from '@/lib/checklisten/setzer'
import { findeLeitlinie } from '@/lib/checklisten/leitlinien'
import { LEITLINIEN } from './inhalt'
import { leitlinieDetail } from './server'
import { veredle } from './veredeln'
import { leseNotfall, telHref, THV_NUMMER, THV_PLATZHALTER, SEKRETARIAT_NUMMER } from './notfall'
import { ANGELEGENHEITEN, alleZitate, angelegenheitenFuer } from './weitergabe'

const NORMEN = (daten as { normen: { kennung: string; text: string }[] }).normen
const MIT_ART = LEITLINIEN.filter((l) => l.art)
const ohneFormzeichen = (w: string[]) => w.filter((x) => !/^\d+\.$/.test(x) && x !== '=')

function text(slug: string): string {
  const l = LEITLINIEN.find((x) => x.slug === slug)!
  return findeLeitlinie(l.kennung)!.text
}
const flach = (s: string) => s.replace(/\s+/g, ' ')

describe('PROJ-124: Arten', () => {
  it('genau diese acht Leitlinien haben eine Art', () => {
    expect(MIT_ART.map((l) => `${l.slug}:${l.art}`).sort()).toEqual(
      [
        'aufsichtspflicht:info',
        'erste-hilfe-im-unterricht:notfall',
        'freie-unterrichtstage:info',
        'stundenausfall-und-stundenmehrung:info',
        'teamstunden:info',
        'wahl-ausschuesse:info',
        'weitergabe-von-informationen:entscheidung',
        'zustaendigkeiten-abwesenheit-schulleitung:info',
      ].sort(),
    )
  })
})

describe('PROJ-124: Veredeln (Zitat, Liste, Tabelle)', () => {
  it.each(MIT_ART.map((l) => [l.slug] as const))('lässt bei „%s“ kein Wort weg und ändert keins', (slug) => {
    const l = LEITLINIEN.find((x) => x.slug === slug)!
    const quelle = text(slug)
    const bloecke = veredle(setzeLeitlinie(quelle))
    expect(ohneFormzeichen(woerter(bloecke.map(blockText).join(' ')))).toEqual(ohneFormzeichen(woerter(quelle)))
    expect(l.slug).toBe(slug)
  })

  it('setzt MLDO-Paragrafen als Zitat, auch die Fortsetzung nach einem Zeilenumbruch', () => {
    const b = leitlinieDetail('freie-unterrichtstage')!.original.bloecke
    const zitate = b.filter((x) => x.art === 'zitat')
    expect(zitate.length).toBeGreaterThan(10)
    expect(zitate.some((x) => blockText(x).startsWith('§ 9 Allgemeine Dienstpflichten'))).toBe(true)
    expect(zitate.some((x) => blockText(x).startsWith('Verpflichtung, sich selbst fortzubilden'))).toBe(true)
    // Der eigene Text der Schule bleibt kein Zitat
    expect(b.find((x) => blockText(x).startsWith('Anspruch auf freie Tage'))?.art).toBe('absatz')
  })

  it('setzt „bezahlte Std. → Unterrichtstage“ als Tabelle mit allen fünf Zeilen', () => {
    const t = leitlinieDetail('freie-unterrichtstage')!.original.bloecke.find((x) => x.art === 'tabelle')
    expect(t).toMatchObject({
      art: 'tabelle',
      zeilen: [
        ['1 - 5,49 bezahlte Std.', '1 Unterrichtstag'],
        ['5,5 - 10,49 bezahlte Std.', '2 Unterrichtstage'],
        ['10,5 -15,49 bezahlte Std.', '3 Unterrichtstage'],
        ['15,5 - 20,49 bezahlte Std.', '4 Unterrichtstage'],
        ['Über 20,49 bezahlte Std.', '5 Unterrichtstage'],
      ],
    })
  })

  it('setzt die Reihenfolge der Vertretung der Schulleitung als nummerierte Liste (mit Namen, E4)', () => {
    const n = leitlinieDetail('zustaendigkeiten-abwesenheit-schulleitung')!.original.bloecke.find((x) => x.art === 'nummeriert')
    expect(n).toMatchObject({ art: 'nummeriert' })
    expect((n as { punkte: string[] }).punkte).toEqual([
      'Ulrike Peters',
      'Frank Necker',
      'Petra Schweiger',
      'Thomas Wagner',
      'Irene Riegelsberger',
      'Sebastian Schuster',
    ])
  })

  it('macht aus „1. Gesetzliche Grundlagen“ und „2. Allgemeine Grundlagen“ keine Liste (die stehen nicht untereinander)', () => {
    const b = leitlinieDetail('freie-unterrichtstage')!.original.bloecke
    expect(b.filter((x) => x.art === 'ueberschrift').map(blockText)).toEqual(
      expect.arrayContaining(['1. Gesetzliche Grundlagen M/L*DO', '2. Allgemeine Grundlagen', '3. Umsetzung im Stundenplan']),
    )
  })

  it('lässt Texte ohne Muster unverändert', () => {
    const b = setzeLeitlinie('Titel\nEin ganz normaler Satz.')
    expect(veredle(b)).toEqual(b)
  })

  it('Leitlinien ohne Art bekommen weder Zitate noch Tabellen, nur Reihenfolgen als nummerierte Liste (PROJ-154)', () => {
    const d = leitlinieDetail('zeugniserstellung')!
    expect(d.art).toBeNull()
    expect(d.original.bloecke.some((x) => x.art === 'zitat' || x.art === 'tabelle')).toBe(false)
  })

  it('„1. … 8. …“ mit längeren Namen wird eine nummerierte Liste (PROJ-154)', () => {
    const d = leitlinieDetail('abgabe-klassentagebuecher')!
    const liste = d.original.bloecke.find((x) => x.art === 'nummeriert')
    expect(liste && liste.art === 'nummeriert' ? liste.punkte.length : 0).toBeGreaterThanOrEqual(8)
  })
})

describe('PROJ-124: Wahl der Ausschüsse ohne Namen (E2)', () => {
  // Namen aus dem PDF „Wahl Ausschüsse mit Namen“; die Liste steht nur im Test, nicht in der App
  const NAMEN = ['Marquard', 'Navarra', 'Finkbohner', 'Riedesser', 'Westendorf', 'Riegelsberger', 'Necker', 'Peters', 'Schweiger']
  it('der angezeigte Text enthält keinen Namen', () => {
    const d = leitlinieDetail('wahl-ausschuesse')!
    const alles = d.original.bloecke.map(blockText).join(' ')
    for (const n of NAMEN) expect(alles).not.toContain(n)
  })
  it('es gibt dazu kein PDF (E4 aus PROJ-152)', () => {
    expect(leitlinieDetail('wahl-ausschuesse')!.pdf).toBe(false)
  })
})

describe('PROJ-124: Notfall-Ansicht', () => {
  const roh = text('erste-hilfe-im-unterricht')
  const n = leseNotfall(roh)!

  it('liest alle vier Abschnitte', () => {
    expect(n).not.toBeNull()
    expect(n.schritte).toHaveLength(7)
    expect(n.chronisch).toHaveLength(6)
    expect(n.medikamente).toHaveLength(2)
    expect(n.epilepsie).toHaveLength(7)
  })

  it('die Reihenfolge der Schritte entspricht der Leitlinie', () => {
    const s = n.schritte
    expect(s[0]).toMatch(/^Erste Hilfe Maßnahmen einleiten/)
    expect(s[1]).toBe('Notruf selbst absetzen: 112')
    expect(s[2]).toMatch(/^Sekretariat persönlich telefonisch informieren 089 233 32601; ersatzweise THV/)
    expect(s[3]).toMatch(/^Andere Lehrkraft/)
    expect(s[4]).toMatch(/^Einweisung der Rettungskräfte sicherstellen: Schranke öffnen/)
    expect(s[5]).toBe('Rettungskräfte nach Zielkrankenhaus fragen.')
    expect(s[6]).toMatch(/^Bei Minderjährigen sollte sichergestellt sein, dass die Erziehungsberechtigten informiert werden/)
  })

  it('Sekretariat und THV stehen mit der Nummer im Schritt; die Sekretariatsnummer stammt aus dem Original', () => {
    expect(roh).toContain(SEKRETARIAT_NUMMER)
    expect(roh).toContain(THV_PLATZHALTER)
    expect(n.schritte[2]).toContain(THV_NUMMER)
    expect(n.schritte[2]).not.toContain('Original-PDF')
  })

  it('Medikamente und Epilepsie stehen wortgleich im Original', () => {
    const quelle = flach(roh)
    for (const p of [...n.medikamente, ...n.epilepsie, ...n.chronisch]) expect(quelle).toContain(p)
  })

  it('alle Wörter der Leitlinie kommen in der Ansicht vor, in der Reihenfolge', () => {
    const ansicht = [n.einleitung, 'Akute Notfälle', ...n.schritte, 'Schwere chronische Erkrankungen', ...n.chronisch, 'Abgabe Medikamente', ...n.medikamente, 'Erste Hilfe bei epileptischem Anfall', ...n.epilepsie].join(' ')
    expect(woerter(ansicht.replace(THV_NUMMER, THV_PLATZHALTER))).toEqual(woerter(roh))
  })

  it('liefert ohne die Abschnittsüberschriften keine Ansicht', () => {
    expect(leseNotfall('HLL Erste Hilfe Text ohne Abschnitte')).toBeNull()
  })

  it('der Server gibt die Notfall-Abschnitte nur bei dieser Leitlinie mit', () => {
    expect(leitlinieDetail('erste-hilfe-im-unterricht')!.notfall).not.toBeNull()
    expect(leitlinieDetail('teamstunden')!.notfall).toBeNull()
  })

  it('die Nummern der Knöpfe stammen aus dem Text der Leitlinie; ändert sie sich, ändert sich der Knopf mit (Opus-Befund)', () => {
    expect(n.nummern).toEqual({ sekretariat: SEKRETARIAT_NUMMER, thv: THV_NUMMER })
    const neu = leseNotfall(roh.replace('089 233 32601', '089 111 22233'))!
    expect(neu.nummern.sekretariat).toBe('089 111 22233')
    expect(neu.schritte[2]).toContain('089 111 22233')
  })

  it('wählbare Nummern ohne Leerzeichen', () => {
    expect(telHref('089 233 32601')).toBe('tel:089233 32601'.replace(' ', ''))
    expect(telHref('0152 5794 6576')).toBe('tel:015257946576')
    expect(telHref('112')).toBe('tel:112')
  })
})

describe('PROJ-124: Entscheidungshilfe „Darf ich weitergeben?“', () => {
  const quelle = flach(text('weitergabe-von-informationen'))

  it('jedes Zitat steht wörtlich im Originaltext', () => {
    for (const z of alleZitate()) expect(quelle, z).toContain(flach(z))
  })

  it('jedes Zitat liegt in einem Block, zu dem die Seite springen kann', () => {
    const bloecke = leitlinieDetail('weitergabe-von-informationen')!.original.bloecke
    for (const z of alleZitate()) expect(findeAnker(bloecke, z), z).not.toBeNull()
  })

  it('Noten: telefonisch und Notenblatt nur mit Einwilligung, schriftlich nicht vorgesehen', () => {
    const noten = ANGELEGENHEITEN.find((a) => a.id === 'b-noten')!
    const art = (id: string) => noten.wege!.find((w) => w.id === id)!.antwort.art
    expect(art('telefon')).toBe('mit-einwilligung')
    expect(art('notenblatt')).toBe('mit-einwilligung')
    expect(art('schriftlich')).toBe('nicht-vorgesehen')
  })

  it('Betrieb: die vier Pflichtangaben sind Pflicht, Eltern: Fehltage und Beurlaubungen', () => {
    const pflicht = (id: string) => ANGELEGENHEITEN.find((a) => a.id === id)!.antwort!.art
    for (const id of ['b-ausbildung', 'b-fehltage', 'b-massnahmen', 'b-leistung', 'e-fehltage', 'e-beurlaubungen']) {
      expect(pflicht(id)).toBe('pflicht')
    }
  })

  it('was die Leitlinie nicht klärt, heißt „nicht geregelt“ und erfindet nichts', () => {
    for (const id of ['e-sonst', 'a-sonst', 'b-sonst']) {
      expect(ANGELEGENHEITEN.find((a) => a.id === id)!.antwort!.art).toBe('nicht-geregelt')
    }
  })

  it('jede Angelegenheit hat entweder eine Antwort oder Wege, nie beides oder nichts', () => {
    for (const a of ANGELEGENHEITEN) expect(Boolean(a.antwort) !== Boolean(a.wege)).toBe(true)
  })

  it('jeder Empfänger hat Angelegenheiten zur Auswahl', () => {
    for (const e of ['betrieb', 'eltern', 'andere'] as const) expect(angelegenheitenFuer(e).length).toBeGreaterThan(0)
  })

  it('Noten telefonisch: auch „Betrieb persönlich bekannt“ ist Bedingung (Opus-Befund)', () => {
    const noten = ANGELEGENHEITEN.find((a) => a.id === 'b-noten')!
    const telefon = noten.wege!.find((w) => w.id === 'telefon')!.antwort
    expect(telefon.text).toMatch(/persönlich kennt/)
    expect(telefon.text).toMatch(/erst recht unzulässig/)
    expect(telefon.zitat).toContain('bei persönlicher Kenntnis der Schule')
  })

  it('Deutlicher Leistungsabfall: kein „zum Weg nichts“, sondern der Hinweis zur telefonischen Auskunft (Opus-Befund)', () => {
    const a = ANGELEGENHEITEN.find((x) => x.id === 'b-leistung')!.antwort!
    expect(a.text).not.toMatch(/sagt die Leitlinie hier nichts/)
    expect(a.hinweise?.[0].text).toMatch(/telefonische Auskunft über Leistungen/)
    expect(a.hinweise?.[0].text).not.toMatch(/gehören nicht dazu/)
  })

  it('Schriftlich und Notenblatt nennen Umschlag, Notenblatt auch das Telefax-Risiko', () => {
    const noten = ANGELEGENHEITEN.find((a) => a.id === 'b-noten')!
    const hinweis = (id: string) => noten.wege!.find((w) => w.id === id)!.antwort.hinweise!.map((h) => h.text).join(' ')
    expect(hinweis('schriftlich')).toMatch(/Umschlag/)
    expect(hinweis('notenblatt')).toMatch(/Telefax/)
    expect(hinweis('notenblatt')).toMatch(/Möglicherweise nur dann/)
    expect(hinweis('schriftlich')).toMatch(/Unbefugte/)
  })

  it('die Pflichten für Erziehungsberechtigte stehen als eigene Liste, die Sprungstelle liegt vor ihr (Opus-Befund)', () => {
    const b = leitlinieDetail('weitergabe-von-informationen')!.original.bloecke
    const sprung = findeAnker(b, 'Die Erziehungsberechtigten über:')!
    const i = b.findIndex((x) => x.id === sprung)
    expect(blockText(b[i])).toBe('Die Erziehungsberechtigten über:')
    expect(b[i + 1]).toMatchObject({ art: 'nummeriert', punkte: ['Fehltage', 'Beurlaubungen'] })
    expect(b.some((x) => x.art === 'nummeriert' && 'punkte' in x && x.punkte.some((p) => p.includes('Die Erziehungsberechtigten')))).toBe(false)
  })

  it('„BSO § 25 regelt …“ ist Text der Schule, kein Gesetzeszitat; „BaySchO § 7“ mit Absätzen schon (Opus-Befund)', () => {
    const w = leitlinieDetail('weitergabe-von-informationen')!.original.bloecke
    expect(w.find((x) => blockText(x).startsWith('BSO § 25 regelt'))?.art).toBe('absatz')
    const a = leitlinieDetail('wahl-ausschuesse')!.original.bloecke
    expect(a.find((x) => blockText(x).startsWith('BaySchO § 7'))?.art).toBe('zitat')
    expect(a.find((x) => blockText(x).startsWith('BayEUG Art. 58'))?.art).toBe('zitat')
    expect(a.find((x) => blockText(x).startsWith('BSO § 19'))?.art).not.toBe('zitat')
  })

  it('NORMEN-Bestand unverändert (Schutz gegen versehentliches Umschreiben der Momentaufnahme)', () => {
    expect(NORMEN).toHaveLength(25)
  })
})
