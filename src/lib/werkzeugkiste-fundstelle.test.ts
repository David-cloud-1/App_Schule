import { describe, expect, it } from 'vitest'
import { findeDuWort, findeFundstelle, texteVon } from './werkzeugkiste-fundstelle'
import type { Struktur } from './werkzeugkiste-editor'

const S: Struktur = {
  cover: { title: 'Meinungsfreiheit' },
  chapters: [
    {
      title: 'Einstieg',
      elements: [
        { type: 'image', src: 'images/du.png', caption: 'Ein Bild' },
        { type: 'text', content: '<h3>Dein Einstieg</h3><p>Lesen Sie den Text.</p>' },
        { type: 'text', content: '<p>Wir sehen [Beispiel] hier.</p>' },
      ],
    },
    { title: 'Leer', elements: [] },
  ],
}

describe('Du-Wörter (PROJ-156)', () => {
  it('findet das Du-Wort samt Folgewort und schlägt die Sie-Form vor', () => {
    expect(findeDuWort('Dein Einstieg ins Thema')).toEqual({ wort: 'Dein', zitat: 'Dein Einstieg', ersatz: 'Ihr Einstieg' })
    expect(findeDuWort('Hast du Fragen?')?.ersatz).toBe('Sie Fragen')
    expect(findeDuWort('Wir helfen dir.')?.ersatz).toBe('Ihnen')
  })
  it('ignoriert Wörter, die nur so anfangen', () => {
    expect(findeDuWort('Dubai, Dichte und dirigieren')).toBeNull()
    expect(findeDuWort('Lesen Sie den Text.')).toBeNull()
  })
  it('liest nur sichtbaren Text, keine Bildpfade oder Typen', () => {
    expect(texteVon(S.chapters[0].elements[0])).toEqual(['Ein Bild'])
    expect(texteVon(S.chapters[0].elements[1])).toEqual(['Dein Einstieg Lesen Sie den Text.'])
  })
})

describe('Fundstelle eines Vorschlags (PROJ-156)', () => {
  it('Du-Form: springt zum Element mit dem Wort und sagt, was zu tun ist', () => {
    const f = findeFundstelle({ text: 'Kapitel 1 – Du-Form statt Sie-Form', schwere: 'mittel', stellen: [{ kapitel: 0 }] }, S)
    expect(f.ziel).toEqual({ art: 'block', thema: 0, block: 1 })
    expect(f.wort).toBe('Dein')
    expect(f.satz).toBe('Kapitel 1 – Hier steht ‚Dein Einstieg‘. Schülermaterial siezt: ‚Ihr Einstieg‘.')
  })
  it('Platzhalter: findet die eckige Klammer', () => {
    const f = findeFundstelle({ text: 'Kapitel 1 – Platzhalter im Text', schwere: 'hoch', stellen: [{ kapitel: 0 }] }, S)
    expect(f.ziel).toEqual({ art: 'block', thema: 0, block: 2 })
    expect(f.wort).toBe('[Beispiel]')
  })
  it('ohne Fund springt der Klick zum Kapitel, der Satz nennt die Richtung', () => {
    const f = findeFundstelle({ text: 'Kapitel 2 – Du-Form statt Sie-Form', schwere: 'mittel', stellen: [{ kapitel: 1 }] }, S)
    expect(f.ziel).toEqual({ art: 'thema', thema: 1 })
    expect(f.wort).toBeNull()
    expect(f.satz).toContain('du → Sie')
  })
  it('gelöschte Stelle: kein Absturz, kein Ziel jenseits der Struktur', () => {
    expect(findeFundstelle({ text: 'Kapitel 9 – Du-Form statt Sie-Form', schwere: 'mittel', stellen: [{ kapitel: 8 }] }, S).ziel).toBeNull()
    expect(findeFundstelle({ text: 'Kapitel 1 – Kein Merksatz', schwere: 'mittel', stellen: [{ kapitel: 0, element: 7 }] }, S).ziel).toEqual({ art: 'thema', thema: 0 })
  })
  it('unbekannte Titel behalten den übersetzten Satz', () => {
    const f = findeFundstelle({ text: 'Kapitel 1 – Kein Merksatz', schwere: 'mittel', stellen: [{ kapitel: 0, element: 1 }] }, S)
    expect(f.ziel).toEqual({ art: 'block', thema: 0, block: 1 })
    expect(f.satz).toContain('Merksatz')
  })
})
