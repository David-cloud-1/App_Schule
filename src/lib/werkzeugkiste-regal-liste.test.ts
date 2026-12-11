import { describe, expect, it } from 'vitest'
import type { RegalKarte } from '@/lib/werkzeugkiste-regal'
import { geladenKurz, leseSortierung, regalAktionen, regalUntertitel, SORT_RICHTUNG } from './werkzeugkiste-regal-liste'

function karte(extra: Partial<RegalKarte> = {}): RegalKarte {
  return {
    id: 'f1',
    titel: 'Haftung',
    werkzeug: 'skript',
    format: 'seite',
    fachId: null,
    fachName: null,
    notiz: null,
    besitzerName: 'Frau Meier',
    vonMir: false,
    mitMirGeteilt: false,
    hatDatei: true,
    anpassbar: false,
    geladen: 0,
    geteiltAm: '2026-12-01T10:00:00Z',
    linkMoeglich: false,
    meinLink: false,
    ...extra,
  }
}

describe('regalAktionen (PROJ-149)', () => {
  it('Interaktive Seite: Ansehen sichtbar, Lösungen, Lösungslink und Herunterladen im Menü', () => {
    expect(regalAktionen(karte())).toEqual({ sichtbar: 'ansehen', menue: ['loesungen', 'loesungslink', 'herunterladen'] })
  })

  it('fremdes anpassbares Material bekommt „Kopie bearbeiten“, eigenes nie', () => {
    expect(regalAktionen(karte({ anpassbar: true })).menue).toContain('kopie')
    expect(regalAktionen(karte({ anpassbar: true, vonMir: true })).menue).not.toContain('kopie')
  })

  it('H5P: Herunterladen sichtbar und nicht doppelt im Menü, keine Lösungen', () => {
    expect(regalAktionen(karte({ format: 'h5p' }))).toEqual({ sichtbar: 'herunterladen', menue: [] })
  })

  it('H5P ohne Datei: kein sichtbarer Knopf', () => {
    expect(regalAktionen(karte({ format: 'h5p', hatDatei: false })).sichtbar).toBeNull()
  })

  it('nur Texte: Ansehen ja, Herunterladen fehlt', () => {
    expect(regalAktionen(karte({ werkzeug: 'arbeitsblatt', format: 'docx', hatDatei: false }))).toEqual({ sichtbar: 'ansehen', menue: [] })
  })
})

describe('Link für Azubis im Menü (PROJ-150)', () => {
  it('steht als letzter Punkt, wenn ein Link möglich ist – auch bei eigenen Materialien', () => {
    expect(regalAktionen(karte({ linkMoeglich: true })).menue.at(-1)).toBe('link')
    expect(regalAktionen(karte({ linkMoeglich: true, vonMir: true })).menue).toContain('link')
  })

  it('fehlt bei H5P und ohne Datei', () => {
    expect(regalAktionen(karte({ format: 'h5p', linkMoeglich: false })).menue).not.toContain('link')
    expect(regalAktionen(karte({ hatDatei: false, linkMoeglich: false })).menue).not.toContain('link')
  })
})

describe('Anzeige und Adresse', () => {
  it('Geladen kurz', () => {
    expect(geladenKurz(0)).toBe('Noch nie')
    expect(geladenKurz(1)).toBe('1-mal')
    expect(geladenKurz(12)).toBe('12-mal')
  })

  it('Untertitel ohne leere Teile', () => {
    expect(regalUntertitel('Haftung', 'Ganzes Skript', 'Interaktive Seite', true)).toBe('Ganzes Skript · Interaktive Seite · mit dir geteilt')
    expect(regalUntertitel('Quiz zu Incoterms', 'Kahoot-Quiz', null, false)).toBe('Kahoot-Quiz')
    // PROJ-150: eigener Link als Text, keine Pille
    expect(regalUntertitel('Haftung', 'Ganzes Skript', 'Interaktive Seite', false, true)).toBe('Ganzes Skript · Interaktive Seite · Link für Azubis an')
    // PROJ-151
    expect(regalUntertitel('Haftung', 'Ganzes Skript', 'Interaktive Seite', false, false, true)).toBe('Ganzes Skript · Interaktive Seite · Lösungen per Link an')
  })

  it('BUG-1: wiederholt den Werkzeugnamen nicht, wenn der Titel nur der Werkzeugname ist', () => {
    expect(regalUntertitel('Kahoot-Quiz', 'Kahoot-Quiz', null, false)).toBe('')
    expect(regalUntertitel(' kahoot-quiz ', 'Kahoot-Quiz', null, true)).toBe('mit dir geteilt')
    expect(regalUntertitel('Ganzes Skript', 'Ganzes Skript', 'Interaktive Seite', false)).toBe('Interaktive Seite')
  })

  it('liest die Sortierung, auch alte Lesezeichen, und fällt sonst auf „neueste“ zurück', () => {
    expect(leseSortierung('geladen')).toBe('geladen')
    expect(leseSortierung('titel')).toBe('titel')
    expect(leseSortierung('fach')).toBe('fach')
    expect(leseSortierung('quatsch')).toBe('neueste')
    expect(leseSortierung(null)).toBe('neueste')
  })

  it('feste Richtung je Spalte', () => {
    expect(SORT_RICHTUNG).toEqual({ titel: 'asc', fach: 'asc', neueste: 'desc', geladen: 'desc' })
  })
})
