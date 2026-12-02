import { describe, it, expect } from 'vitest'
import {
  ausschnitt,
  ilikeMuster,
  schreibweisen,
  codeForm,
  kurz,
  laengstesWort,
  MAX_WOERTER,
  nachRang,
  passtAlle,
  rang,
  suchbar,
  suchWoerterMitVarianten,
  wortFilter,
} from './schnellsuche-server'

const w = (t: string) => suchWoerterMitVarianten(t)

describe('suchWoerterMitVarianten', () => {
  it('kennt Umlaute in beide Richtungen', () => {
    expect(w('Prüfung')[0]).toEqual({ gefaltet: 'pruefung', varianten: ['prüfung', 'pruefung'] })
    expect(w('pruefung')[0].varianten).toEqual(['pruefung', 'prüfung'])
    expect(w('Straße')[0].varianten).toEqual(['straße', 'strasse'])
  })

  it('lässt Wörter ohne Buchstaben/Ziffern und Doppelte weg', () => {
    expect(w('% _ -')).toEqual([])
    expect(w('Fracht fracht FRACHT').length).toBe(1)
  })

  it('begrenzt Wörter und Länge', () => {
    expect(w('a b c d e f g h').length).toBe(MAX_WOERTER)
    expect(w('x'.repeat(500))[0].gefaltet.length).toBe(100)
  })
})

describe('suchbar', () => {
  it('ab 2 Zeichen mit Inhalt', () => {
    expect(suchbar('a')).toBe(false)
    expect(suchbar('  ')).toBe(false)
    expect(suchbar('%%')).toBe(false)
    expect(suchbar('ab')).toBe(true)
    expect(suchbar('ab', 3)).toBe(false)
  })
})

describe('wortFilter', () => {
  it('nimmt % und _ wörtlich und schützt Kommas', () => {
    const filter = wortFilter(['titel'], w('50%,x')[0])
    expect(filter).toBe('titel.ilike."%50\\\\%,x%"')
  })

  it('verbindet alle Spalten und Schreibweisen mit oder', () => {
    const filter = wortFilter(['a', 'b'], w('Bürger')[0], ['id.in.(1)'])
    expect(filter.split(',').length).toBe(5)
    expect(filter).toContain('a.ilike."%bürger%"')
    expect(filter).toContain('b.ilike."%buerger%"')
    expect(filter.endsWith('id.in.(1)')).toBe(true)
  })
})

describe('passtAlle und rang', () => {
  it('alle Wörter müssen vorkommen, Groß/Klein und Umlaute egal', () => {
    expect(passtAlle('Prüfung zur Luftfracht', w('luftfracht pruefung'))).toBe(true)
    expect(passtAlle('Prüfung zur Luftfracht', w('luftfracht see'))).toBe(false)
  })

  it('Titelanfang vor Titel vor Text', () => {
    const woerter = w('fracht')
    expect(rang('Frachtbrief', woerter)).toBe(0)
    expect(rang('Der Frachtbrief', woerter)).toBe(1)
    expect(rang('Luftverkehr', woerter)).toBe(2)
    const sortiert = nachRang(['Luftverkehr', 'Der Frachtbrief', 'Frachtbrief'], (t) => t, woerter)
    expect(sortiert).toEqual(['Frachtbrief', 'Der Frachtbrief', 'Luftverkehr'])
  })
})

describe('ausschnitt', () => {
  it('zeigt die Fundstelle mit Auslassung', () => {
    const text = `${'Vorne steht viel Text. '.repeat(10)}Hier kommt der Frachtbrief vor. ${'Hinten auch. '.repeat(10)}`
    const a = ausschnitt(text, w('frachtbrief'), 60)
    expect(a).toContain('Frachtbrief')
    expect(a.startsWith('… ')).toBe(true)
    expect(a.endsWith(' …')).toBe(true)
  })

  it('findet die Stelle auch hinter Umlauten', () => {
    const text = `${'Ä'.repeat(80)} Ende mit Zoll und mehr ${'x '.repeat(40)}`
    expect(ausschnitt(text, w('zoll'), 40)).toContain('Zoll')
  })

  it('kurze Texte bleiben ganz', () => {
    expect(ausschnitt('  Kurz  und gut ', w('gut'))).toBe('Kurz und gut')
  })
})

describe('Hilfen', () => {
  it('codeForm: ohne Bindestrich, groß, ab 4 Zeichen', () => {
    expect(codeForm(w('abcd-ef12')[0])).toBe('ABCDEF12')
    expect(codeForm(w('ab')[0])).toBeNull()
  })

  it('laengstesWort und kurz', () => {
    expect(laengstesWort(w('a lang mittel'))?.gefaltet).toBe('mittel')
    expect(laengstesWort([])).toBeNull()
    expect(kurz('x'.repeat(200), 10)).toBe(`${'x'.repeat(9)}…`)
  })
})

describe('PROJ-141 QA: Schreibweisen (BUG-1) und Platzhalter', () => {
  it('bildet jede Mischform aus Umlaut und Umschrift', () => {
    expect(schreibweisen('abschlusspruefung')).toEqual(
      expect.arrayContaining(['abschlusspruefung', 'abschlussprüfung', 'abschlußpruefung', 'abschlußprüfung']),
    )
    expect(schreibweisen('steuerpruefung')).toContain('steuerprüfung')
    expect(schreibweisen('zoll')).toEqual(['zoll'])
  })

  it('bleibt bei vielen Stellen klein', () => {
    const viele = schreibweisen('aeoeuessaeoe')
    expect(viele.length).toBeLessThanOrEqual(2)
    expect(viele).toContain('äöüßäö')
  })

  it('Wörter tragen alle Schreibweisen', () => {
    expect(suchWoerterMitVarianten('Abschlussprüfung')[0].varianten).toContain('abschlusspruefung')
    expect(suchWoerterMitVarianten('abschlusspruefung')[0].varianten).toContain('abschlussprüfung')
  })

  it('`*` findet in PostgREST nicht beliebig viel', () => {
    expect(ilikeMuster('a*b')).toBe('%a_b%')
    expect(ilikeMuster('50%')).toBe('%50\\%%')
  })
})
