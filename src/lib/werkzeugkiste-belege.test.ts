import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Struktur } from './werkzeugkiste-editor'
import {
  BELEG_ARTEN,
  FEHLER_AUFTRAG_MARKE,
  FEHLER_REGELN,
  HINWEIS_ECHTE_FIRMEN,
  VORLAGEN,
  belegeAusEinstellung,
  belegeDer,
  ersetzeDatum,
  ersetzeZahl,
  feldName,
  fehlerEinbauen,
  fehlerAuftragAbgleichen,
  fehlerEntfernen,
  fehlerNummern,
  leseDatum,
  leseFeld,
  leseZahl,
  mehrerePackstuecke,
  pruefeBelege,
  pruefeFall,
  unpassendeBelege,
  vorwahl,
  type BelegBlock,
} from './werkzeugkiste-belege'

/** Eine stimmige Lernsituation, wie sie der Kern aus der Antwort der KI macht */
function beispiel(): Struktur {
  const belege: BelegBlock[] = [
    {
      type: 'beleg',
      art: 'speditionsauftrag',
      felder: {
        auftraggeber: 'Feinkost Ostermann KG\nHafenstraße 12\n90451 Nürnberg',
        spediteur: 'Frankenland Spedition GmbH',
        auftragsnummer: 'SA-2027-0412',
        auftragsdatum: '08.03.2027',
        ansprechpartner: '',
        beladestelle: 'Hafenstraße 12, 90451 Nürnberg',
        empfaenger: 'Alimentari Bellini S.r.l.\nVia Roma 5\n20121 Milano, Italien',
        ladedatum: '10.03.2027, 07:00 Uhr',
        liefertermin: '11.03.2027',
        zeichen_nummern: '',
        packstuecke: '18',
        verpackung: 'Europaletten',
        bruttogewicht: '12.600',
        volumen: '',
        warenbezeichnung: 'Molkereiprodukte, gekühlt',
        gefahrgut: 'nein',
        temperatur: '+2 °C bis +6 °C',
        incoterm: 'DAP Milano',
        frankatur: 'frei Haus',
        warenwert: '',
        nachnahme: '4.500,00 €',
        fracht: '1.850,00 €',
        weisungen: '',
        ort_datum: 'Nürnberg, 08.03.2027',
        unterschrift: 'K. Ostermann',
      },
    },
    {
      type: 'beleg',
      art: 'cmr',
      felder: {
        f1: 'Feinkost Ostermann KG, Hafenstraße 12, 90451 Nürnberg, Deutschland',
        f2: 'Alimentari Bellini S.r.l., Via Roma 5, 20121 Milano, Italien',
        f3: 'Milano, Italien',
        f4: 'Nürnberg, Deutschland, 10.03.2027',
        f7: '18',
        f8: 'Europaletten',
        f9: 'Molkereiprodukte, gekühlt',
        f11: '12.600',
        f16: 'Frankenland Spedition GmbH, Nürnberg, Deutschland',
        f21: 'Nürnberg am 10.03.2027',
        f22: 'K. Ostermann',
        f23: 'J. Brandl',
      },
    },
    {
      type: 'beleg',
      art: 'lieferschein',
      felder: {
        lieferant: 'Feinkost Ostermann KG\nHafenstraße 12\n90451 Nürnberg',
        empfaenger: 'Alimentari Bellini S.r.l.\nVia Roma 5\n20121 Milano',
        lieferscheinnummer: 'LS-5521',
        lieferdatum: '10.03.2027',
        packstuecke: '18',
        bruttogewicht: '12.600 kg',
      },
      positionen: [{ pos: '1', artikelnummer: 'M-100', bezeichnung: 'Joghurt', menge: '7.200', einheit: 'Becher' }],
    },
    {
      type: 'beleg',
      art: 'rechnung',
      felder: {
        rechnungssteller: 'Frankenland Spedition GmbH',
        rechnungsempfaenger: 'Feinkost Ostermann KG',
        rechnungsnummer: 'R-2027-118',
        rechnungsdatum: '14.03.2027',
        leistungsdatum: '10.03.–11.03.2027',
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
  ]
  return {
    cover: { title: 'Kühlware nach Mailand' },
    chapters: [
      { title: 'Ausgangssituation', elements: [{ type: 'text', content: '<p>Fall</p>' }] },
      { title: 'Belege', elements: belege },
      { title: 'Arbeitsaufträge', elements: [{ type: 'freitext', question: '<p>A</p>', solution: '<p>L</p>', nur_lehrkraft: true }] },
    ],
  }
}

const ohneHinweis = (s: Struktur, o = {}) => pruefeBelege(s, o).filter((b) => b.text !== HINWEIS_ECHTE_FIRMEN)

describe('Vorlagen (PROJ-164)', () => {
  it('sechs Belege in fester Reihenfolge', () => {
    expect(BELEG_ARTEN).toEqual(['speditionsauftrag', 'cmr', 'lieferschein', 'packliste', 'rechnung', 'email'])
  })

  it('stimmen mit den Vorlagen des Kerns überein (wenn der Kern-Ordner daneben liegt)', () => {
    const pfad = resolve(__dirname, '../../../Werkzeugkiste/belege_vorlagen.json')
    if (!existsSync(pfad)) return
    const kern = JSON.parse(readFileSync(pfad, 'utf8')) as { arten: unknown }
    expect(kern.arten).toEqual(VORLAGEN)
  })

  it('Feldnamen wie im Kern', () => {
    expect(feldName('cmr', 'f11')).toBe('11 Bruttogewicht in kg')
    expect(feldName('rechnung', 'positionen.1.betrag')).toBe('Position 2, Betrag €')
  })
})

describe('Fall und Vorwahl', () => {
  it('Fall zwischen 20 und 1.000 Zeichen', () => {
    expect(pruefeFall('kurz')).toMatch(/mindestens 20/)
    expect(pruefeFall('x'.repeat(1001))).toMatch(/zu lang/)
    expect(pruefeFall('Komplettladung Kühlware von Nürnberg nach Mailand')).toBeNull()
  })

  it('mehrere Packstücke erkennen', () => {
    expect(mehrerePackstuecke('Komplettladung Kühlware, 18 Paletten')).toBe(true)
    expect(mehrerePackstuecke('1 Kiste Ersatzteile')).toBe(false)
    expect(mehrerePackstuecke('eine Maschine als Ganzes')).toBe(false)
    expect(mehrerePackstuecke('Sammelgut in Kartons')).toBe(true)
  })

  it('Vorwahl nach der Tabelle', () => {
    expect(vorwahl({ verkehrstraeger: 'strasse', raum: 'grenzueberschreitend', fall: '18 Paletten nach Mailand' })).toEqual(BELEG_ARTEN)
    expect(vorwahl({ verkehrstraeger: 'luft', raum: 'grenzueberschreitend', fall: 'eine Kiste nach New York' })).toEqual([
      'speditionsauftrag',
      'lieferschein',
      'rechnung',
      'email',
    ])
  })

  it('Hinweis bei CMR außerhalb der Straße oder national', () => {
    expect(unpassendeBelege(['cmr'], { verkehrstraeger: 'luft', raum: 'grenzueberschreitend' })).toEqual(['CMR gilt für den Straßengüterverkehr.'])
    expect(unpassendeBelege(['cmr'], { verkehrstraeger: 'strasse', raum: 'national' })[0]).toMatch(/grenzüberschreitende/)
    expect(unpassendeBelege(['rechnung'], { verkehrstraeger: 'luft', raum: 'national' })).toEqual([])
  })

  it('gewählte Belege aus den Einstellungen, Unbekanntes fällt weg', () => {
    expect(belegeAusEinstellung('rechnung,cmr,quatsch')).toEqual(['cmr', 'rechnung'])
  })
})

describe('Zahlen und Daten in deutscher Schreibweise', () => {
  it.each([
    ['12.600', 12600],
    ['12.600 kg', 12600],
    ['1.850,00 €', 1850],
    ['12,5', 12.5],
    ['0 %', 0],
    ['19 %', 19],
    ['1,850.00', 1850],
    ['1850.5', 1850.5],
    ['abc', null],
    ['', null],
  ])('%s → %s', (text, zahl) => {
    expect(leseZahl(text)).toBe(zahl)
  })

  it('ersetzt Zahlen und behält Einheit und Nachkommastellen', () => {
    expect(ersetzeZahl('12.600 kg', 12900)).toBe('12.900 kg')
    expect(ersetzeZahl('1.850,00 €', 1950)).toBe('1.950,00 €')
    expect(ersetzeZahl('', 5)).toBe('5')
  })

  it('liest und ersetzt Daten', () => {
    expect(leseDatum('Nürnberg, 10.03.2027')).not.toBeNull()
    expect(leseDatum('31.02.2027')).toBeNull()
    const t = leseDatum('08.03.2027')!
    expect(ersetzeDatum('Nürnberg, Deutschland, 10.03.2027', t - 2)).toBe('Nürnberg, Deutschland, 06.03.2027')
  })
})

describe('Prüfung', () => {
  it('eine stimmige Lernsituation hat nur den Hinweis auf echte Firmen', () => {
    const b = pruefeBelege(beispiel())
    expect(b.map((x) => x.text)).toEqual([HINWEIS_ECHTE_FIRMEN])
  })

  it('meldet fehlende Pflichtfelder mit Feld und Stelle', () => {
    const s = beispiel()
    ;(s.chapters[1].elements[1] as BelegBlock).felder.f2 = ''
    const b = ohneHinweis(s).find((x) => x.text.includes('Empfänger') && x.text.includes('fehlt'))!
    expect(b.feld).toBe('f2')
    expect(b.stellen).toEqual([{ kapitel: 1, element: 1 }])
  })

  it('meldet Gewicht, Packstücke, Namen, PLZ und Daten, die nicht zusammenpassen', () => {
    const s = beispiel()
    const [auftrag, cmr, ls] = s.chapters[1].elements as BelegBlock[]
    cmr.felder.f11 = '12.900'
    ls.felder.packstuecke = '17'
    ls.felder.empfaenger = 'Bellini Trasporti\nVia Roma 5\n20121 Milano'
    cmr.felder.f2 = 'Alimentari Bellini S.r.l., Via Roma 5, 20112 Milano'
    auftrag.felder.ladedatum = '07.03.2027'
    const texte = ohneHinweis(s).map((x) => x.text).join('\n')
    expect(texte).toMatch(/Bruttogewicht passt nicht zusammen: .*12\.600.*12\.900/)
    expect(texte).toMatch(/Anzahl Packstücke passt nicht/)
    expect(texte).toMatch(/Empfänger passt nicht zusammen/)
    expect(texte).toMatch(/Postleitzahl des Empfängers/)
    expect(texte).toMatch(/Ladedatum liegt vor dem Auftragsdatum/)
  })

  it('rechnet die Rechnung nach (Positionen, Summe, Umsatzsteuer, Brutto)', () => {
    const s = beispiel()
    const re = s.chapters[1].elements[3] as BelegBlock
    re.positionen![1].betrag = '60,00'
    re.felder.ust_betrag = '360,00 €'
    re.felder.brutto = '2.300,00 €'
    const texte = ohneHinweis(s).map((x) => x.text)
    expect(texte.some((t) => /Position 2 .*50,00 €/.test(t))).toBe(true)
    expect(texte.some((t) => /Summe netto 1\.900,00 € passt nicht.*1\.910,00 €/.test(t))).toBe(true)
    expect(texte.some((t) => /19 % von 1\.900,00 € sind 361,00 €/.test(t))).toBe(true)
    expect(texte.some((t) => /Rechnungsbetrag 2\.300,00 €/.test(t))).toBe(true)
  })

  it('verlangt bei 0 % einen Hinweis auf die Steuerbefreiung', () => {
    const s = beispiel()
    const re = s.chapters[1].elements[3] as BelegBlock
    Object.assign(re.felder, { ust_satz: '0 %', ust_betrag: '0,00 €', brutto: '1.900,00 €' })
    expect(ohneHinweis(s).map((x) => x.text).join()).toMatch(/§ 14 Abs\. 4 Nr\. 8 UStG/)
    re.felder.steuerhinweis = 'Steuerfrei nach § 4 Nr. 3 Buchst. a UStG'
    expect(ohneHinweis(s)).toEqual([])
  })

  it('meldet unlesbare Zahlen, zu lange Felder und nicht gelieferte Belege', () => {
    const s = beispiel()
    const [auftrag, cmr] = s.chapters[1].elements as BelegBlock[]
    auftrag.felder.packstuecke = 'achtzehn'
    cmr.felder.f9 = 'x'.repeat(200)
    s.chapters[1].elements.push({ type: 'beleg', art: 'email', felder: {}, nicht_geliefert: true })
    const texte = ohneHinweis(s).map((x) => x.text)
    expect(texte.some((t) => /keine eindeutige Zahl/.test(t))).toBe(true)
    expect(texte.some((t) => /zu lang für den Beleg/.test(t))).toBe(true)
    expect(texte.some((t) => /E-Mail des Kunden: von der KI nicht geliefert/.test(t))).toBe(true)
    expect(texte.filter((t) => t.startsWith('E-Mail des Kunden:'))).toHaveLength(1)
  })

  it('ohne Belege keine Befunde', () => {
    expect(pruefeBelege({ cover: {}, chapters: [{ title: 'K', elements: [{ type: 'text' }] }] })).toEqual([])
  })
})

describe('Fehler zum Finden', () => {
  it('baut genau so viele Fehler ein wie bestellt, auf verschiedene Belege verteilt', () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const { struktur, eingebaut, fehlend } = fehlerEinbauen(beispiel(), n, `ablauf-${n}`)
      expect(eingebaut).toBe(n)
      expect(fehlend).toBe(0)
      const alle = fehlerNummern(struktur)
      expect(alle).toHaveLength(n)
      const belege = new Set(alle.map((f) => f.stelle.block.art))
      expect(belege.size).toBe(Math.min(n, 4))
    }
  })

  it('jeder Fehler steht in genau einem Feld, mit falschem und richtigem Wert', () => {
    const vorher = beispiel()
    const { struktur } = fehlerEinbauen(vorher, 5, 'eindeutig')
    for (const { stelle, fehler } of fehlerNummern(struktur)) {
      expect(leseFeld(stelle.block, fehler.feld)).toBe(fehler.falsch)
      expect(fehler.falsch).not.toBe(fehler.richtig)
      const original = belegeDer(vorher).find((s) => s.block.art === stelle.block.art)!.block
      expect(leseFeld(original, fehler.feld)).toBe(fehler.richtig)
      expect(fehler.begruendung.length).toBeGreaterThan(20)
    }
    // Felder ohne Fehler sind unverändert
    for (const s of belegeDer(struktur)) {
      const original = belegeDer(vorher).find((x) => x.block.art === s.block.art)!.block
      const fehlerFelder = new Set((s.block.fehler ?? []).map((f) => f.feld))
      for (const k of Object.keys(original.felder)) if (!fehlerFelder.has(k)) expect(s.block.felder[k]).toBe(original.felder[k])
    }
  })

  it('die eingebauten Fehler gelten in der Prüfung nicht als Widerspruch', () => {
    for (const startwert of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const { struktur } = fehlerEinbauen(beispiel(), 5, startwert)
      expect(ohneHinweis(struktur, { fehlerSoll: 5 })).toEqual([])
    }
  })

  it('gleicher Startwert, gleiche Fehler (erneut prüfen ändert nichts)', () => {
    const a = fehlerEinbauen(beispiel(), 3, 'x').struktur
    const b = fehlerEinbauen(beispiel(), 3, 'x').struktur
    expect(a).toEqual(b)
  })

  it('jede Regel kommt mit den Beispielbelegen zum Zug', () => {
    const regeln = new Set<string>()
    for (let i = 0; i < 40; i++) for (const f of fehlerNummern(fehlerEinbauen(beispiel(), 5, `r${i}`).struktur)) regeln.add(f.fehler.regel)
    expect([...regeln].sort()).toEqual([...FEHLER_REGELN].sort())
  })

  it('legt den Auftrag „Fehler finden“ mit Lösung an, nur für Lehrkräfte', () => {
    const { struktur } = fehlerEinbauen(beispiel(), 3, 'auftrag')
    const auftraege = struktur.chapters[2].elements
    expect(auftraege[0][FEHLER_AUFTRAG_MARKE]).toBe(true)
    expect(auftraege[0].nur_lehrkraft).toBe(true)
    expect(String(auftraege[0].question)).toMatch(/sind 3 Fehler/)
    for (const { fehler } of fehlerNummern(struktur)) expect(String(auftraege[0].solution)).toContain(fehler.richtig.replace(/&/g, '&amp;'))
  })

  it('meldet, wenn bei wenigen Belegen nicht alle Fehler gehen', () => {
    const s: Struktur = {
      cover: {},
      chapters: [{ title: 'Belege', elements: [{ type: 'beleg', art: 'email', felder: { von: 'a', an: 'b', datum: '1.1.2027', betreff: 'x', text: 'y' } }] }],
    }
    const r = fehlerEinbauen(s, 3, 'z')
    expect(r.eingebaut).toBe(0)
    expect(r.fehlend).toBe(3)
    expect(pruefeBelege(r.struktur, { fehlerSoll: 3 }).map((b) => b.text).join()).toMatch(/Bestellt waren 3 Fehler zum Finden, eingebaut sind 0/)
  })

  it('Fehler entfernen setzt den richtigen Wert zurück und passt Zahl und Lösung an', () => {
    const { struktur } = fehlerEinbauen(beispiel(), 2, 'weg')
    const [erster] = fehlerNummern(struktur)
    const ohne = fehlerEntfernen(struktur, erster.stelle.kapitel, erster.stelle.element, 0)
    expect(fehlerNummern(ohne)).toHaveLength(1)
    const block = ohne.chapters[erster.stelle.kapitel].elements[erster.stelle.element] as BelegBlock
    expect(leseFeld(block, erster.fehler.feld)).toBe(erster.fehler.richtig)
    expect(String(ohne.chapters[2].elements[0].question)).toMatch(/ist ein Fehler/)
    const leer = fehlerNummern(ohne).reduce((s, f) => fehlerEntfernen(s, f.stelle.kapitel, f.stelle.element, 0), ohne)
    expect(fehlerNummern(leer)).toHaveLength(0)
    expect(leer.chapters[2].elements.some((b) => b[FEHLER_AUFTRAG_MARKE])).toBe(false)
    expect(leer.chapters[1]).toEqual(beispiel().chapters[1])
  })

  it('meldet einen absichtlichen Fehler, dessen Feld inzwischen geändert wurde', () => {
    const { struktur } = fehlerEinbauen(beispiel(), 1, 'geaendert')
    const [f] = fehlerNummern(struktur)
    const block = struktur.chapters[f.stelle.kapitel].elements[f.stelle.element] as BelegBlock
    if (f.fehler.feld.startsWith('positionen.')) block.positionen![Number(f.fehler.feld.split('.')[1])][f.fehler.feld.split('.')[2]] = 'neu'
    else block.felder[f.fehler.feld] = 'neu'
    expect(ohneHinweis(struktur).some((b) => /absichtliche Fehler .* wurde geändert/.test(b.text))).toBe(true)
  })
})

describe('QA (PROJ-164)', () => {
  it('rechnet englische Schreibweise um, wo sie eindeutig ist', () => {
    expect(leseZahl('1,850.00 €')).toBe(1850)
    expect(leseZahl('1850.5 kg')).toBe(1850.5)
    expect(leseZahl('EUR 1.850,-')).toBe(1850)
    expect(leseZahl('12600kg')).toBe(12600)
  })

  it('BUG-2: national ohne CMR gehen 5 Fehler, verteilt auf mehrere Belege, und jeder bleibt eindeutig', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const s = beispiel()
      s.chapters[1].elements = s.chapters[1].elements.filter((b) => b.art !== 'cmr')
      const r = fehlerEinbauen(s, 5, seed)
      expect(r.eingebaut).toBe(5)
      expect(new Set(fehlerNummern(r.struktur).map((f) => f.stelle.block.art)).size).toBeGreaterThanOrEqual(3)
      expect(ohneHinweis(r.struktur, { fehlerSoll: 5 })).toEqual([])
    }
  })

  it('BUG-2: kein Fehler liegt auf einem Feld, das einen anderen Fehler beweist', () => {
    for (let i = 0; i < 60; i++) {
      const alle = fehlerNummern(fehlerEinbauen(beispiel(), 5, `beweis-${i}`).struktur)
      const orte = alle.map((f) => `${f.stelle.block.art}:${f.fehler.feld}`)
      // Lade- und Lieferdatum belegen sich gegenseitig: nie beide zugleich
      expect(orte.includes('speditionsauftrag:ladedatum') && orte.includes('lieferschein:lieferdatum')).toBe(false)
      expect(orte.includes('speditionsauftrag:ladedatum') && alle.some((f) => f.fehler.regel === 'datum')).toBe(false)
    }
  })

  it('BUG-3: Leerzeichen als Tausendertrenner (auch geschützt)', () => {
    expect(leseZahl('ca. 12 600 kg')).toBe(12600)
    expect(leseZahl('1 850,00 €')).toBe(1850)
    expect(leseZahl('12\u00A0600 kg')).toBe(12600)
    expect(leseZahl('18 Paletten')).toBe(18)
    expect(ersetzeZahl('12 600 kg', 12900)).toBe('12 900 kg')
    expect(ersetzeZahl('1 850,00 €', 1950)).toBe('1 950,00 €')
  })

  it('BUG-3: Gewichte mit Leerzeichen passen zusammen und bekommen einen sinnvollen Fehler', () => {
    const s = beispiel()
    for (const b of belegeDer(s)) {
      for (const k of ['bruttogewicht', 'f11']) if (b.block.felder[k]) b.block.felder[k] = '12 600 kg'
    }
    expect(ohneHinweis(s)).toEqual([])
    for (let i = 0; i < 30; i++) {
      const g = fehlerNummern(fehlerEinbauen(s, 5, `leer-${i}`).struktur).find((f) => f.fehler.regel === 'gewicht')
      if (!g) continue
      const n = leseZahl(g.fehler.falsch)!
      expect(n).not.toBe(12600)
      expect(Math.abs(n - 12600)).toBeLessThan(1500)
      expect(g.fehler.falsch).toMatch(/^\d{1,3} \d{3} kg$/)
      expect(g.fehler.begruendung).toContain('12.600')
    }
  })

  it('BUG-1: Auftrag „Fehler finden“ zählt nach dem Löschen eines Belegs richtig', () => {
    const { struktur } = fehlerEinbauen(beispiel(), 3, 'x')
    const [erster] = fehlerNummern(struktur)
    const s2 = JSON.parse(JSON.stringify(struktur)) as Struktur
    s2.chapters[1].elements.splice(erster.stelle.element, 1)
    const neu = fehlerAuftragAbgleichen(s2)
    const auftrag = neu.chapters[2].elements.find((b) => b[FEHLER_AUFTRAG_MARKE])!
    const n = fehlerNummern(neu).length
    expect(n).toBeLessThan(3)
    expect(String(auftrag.question)).toMatch(n === 1 ? /ist ein Fehler/ : new RegExp(`sind ${n} Fehler`))
    expect(String(auftrag.solution)).not.toContain(erster.fehler.richtig.replace(/&/g, '&amp;'))
  })

  it('BUG-1: ohne Änderung an den Fehlern bleibt alles (auch eigener Text der Lehrkraft)', () => {
    const { struktur } = fehlerEinbauen(beispiel(), 2, 'y')
    expect(fehlerAuftragAbgleichen(struktur)).toBe(struktur)
    const eigen = JSON.parse(JSON.stringify(struktur)) as Struktur
    const a = eigen.chapters[2].elements.find((b) => b[FEHLER_AUFTRAG_MARKE])!
    a.question = '<p>Mein eigener Text</p>'
    expect(fehlerAuftragAbgleichen(eigen)).toBe(eigen)
  })

  it('BUG-1: gelöschter Auftrag wird nicht wieder angelegt; ohne Fehler verschwindet er', () => {
    const { struktur } = fehlerEinbauen(beispiel(), 2, 'z')
    const ohne = JSON.parse(JSON.stringify(struktur)) as Struktur
    ohne.chapters[2].elements = ohne.chapters[2].elements.filter((b) => !b[FEHLER_AUFTRAG_MARKE])
    expect(fehlerAuftragAbgleichen(ohne)).toBe(ohne)
    const keine = JSON.parse(JSON.stringify(struktur)) as Struktur
    for (const b of belegeDer(keine)) delete b.block.fehler
    expect(fehlerAuftragAbgleichen(keine).chapters[2].elements.some((b) => b[FEHLER_AUFTRAG_MARKE])).toBe(false)
  })
})
