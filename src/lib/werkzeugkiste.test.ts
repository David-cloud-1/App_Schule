import { describe, expect, it } from 'vitest'
import {
  ablaufHref,
  ablaufKurzinfo,
  auswahlArt,
  einstellungenFuerWerkzeug,
  feldOptionen,
  feldSetzen,
  feldStandards,
  formatiereGroesse,
  istAblaufPfad,
  istAltesFormat,
  neuerAblaufHref,
  pruefeSkriptDatei,
  reiterAusParam,
  schrittAusParam,
  schrittErlaubt,
  WERKZEUG_GRUPPEN,
  WERKZEUGE,
  werkzeugeDerGruppe,
  type AblaufEinstellungen,
} from './werkzeugkiste'

const EINST: AblaufEinstellungen = { format: 'h5p', niveau: 'mittel', bildungsgang: 'auto', lernfeld: '', umfang: '' }

describe('Werkzeugliste', () => {
  it('hat dreizehn Werkzeuge mit Ablauf in vier Gruppen (PROJ-164: Belege-Werkstatt) und eines ohne (PROJ-94), alle mit eindeutigen IDs', () => {
    expect(WERKZEUGE.filter((w) => !w.ohneAblauf)).toHaveLength(13)
    expect(WERKZEUGE.filter((w) => w.ohneAblauf).map((w) => w.id)).toEqual(['eigen'])
    expect(new Set(WERKZEUGE.map((w) => w.id)).size).toBe(14)
    // Die Belege-Werkstatt ist bis zum Frontend nicht freigeschaltet und zählt in den Gruppen noch nicht mit
    expect(WERKZEUG_GRUPPEN.map((g) => werkzeugeDerGruppe(g.id).length)).toEqual([3, 4, 3, 1])
  })

  it('schaltet bis Paket D elf Werkzeuge frei; „Ganzes Skript“ bietet H5P vor der Seite', () => {
    expect(WERKZEUGE.filter((w) => w.aktiv).map((w) => w.id)).toEqual([
      'skript',
      'kreativ',
      'differenzierung',
      'kahoot',
      'moodle',
      'learningapps',
      'youtube',
      'arbeitsblatt',
      'lernsituation',
      'pruefung',
      'lied',
    ])
    expect(WERKZEUGE.find((w) => w.id === 'skript')?.formate.map((f) => f.id)).toEqual(['h5p', 'seite'])
  })
})

describe('Adressen', () => {
  it('liest den Reiter und fällt sonst auf „Werkzeuge“ zurück', () => {
    expect(reiterAusParam('regal')).toBe('regal')
    expect(reiterAusParam('materialien')).toBe('materialien')
    expect(reiterAusParam('quatsch')).toBe('werkzeuge')
    expect(reiterAusParam(null)).toBe('werkzeuge')
  })

  it('baut die Adressen für neuen und laufenden Ablauf', () => {
    expect(neuerAblaufHref()).toBe('/admin/werkzeugkiste/neu')
    expect(neuerAblaufHref('skript')).toBe('/admin/werkzeugkiste/neu?werkzeug=skript')
    expect(ablaufHref('abc', 3)).toBe('/admin/werkzeugkiste/ablauf/abc?schritt=3')
  })

  it('erkennt die Ablauf-Seiten ohne Seitenleiste, nicht aber die Startseite', () => {
    expect(istAblaufPfad('/admin/werkzeugkiste/neu')).toBe(true)
    expect(istAblaufPfad('/admin/werkzeugkiste/ablauf/abc')).toBe(true)
    expect(istAblaufPfad('/admin/werkzeugkiste')).toBe(false)
    expect(istAblaufPfad('/admin/werkzeugkiste/neues-ding')).toBe(false)
    expect(istAblaufPfad(null)).toBe(false)
  })
})

describe('Datei-Prüfung', () => {
  it('nimmt die erlaubten Formate bis 50 MB an', () => {
    for (const name of ['a.docx', 'b.PDF', 'c.pptx', 'd.doc', 'e.ppt', 'f.txt']) {
      expect(pruefeSkriptDatei({ name, size: 1000 })).toBeNull()
    }
    expect(pruefeSkriptDatei({ name: 'gross.pdf', size: 50 * 1024 * 1024 })).toBeNull()
  })

  it('lehnt falsche Formate, zu große und leere Dateien verständlich ab', () => {
    expect(pruefeSkriptDatei({ name: 'bild.jpg', size: 10 })).toMatch(/Format geht nicht/)
    expect(pruefeSkriptDatei({ name: 'ohne-endung', size: 10 })).toMatch(/Format geht nicht/)
    expect(pruefeSkriptDatei({ name: 'riesig.pdf', size: 50 * 1024 * 1024 + 1 })).toMatch(/größer als 50 MB/)
    expect(pruefeSkriptDatei({ name: 'leer.docx', size: 0 })).toMatch(/leer/)
  })

  it('kennt alte Formate und die passende Auswahl-Art', () => {
    expect(istAltesFormat('alt.doc')).toBe(true)
    expect(istAltesFormat('neu.docx')).toBe(false)
    expect(auswahlArt('a.docx')).toBe('abschnitte')
    expect(auswahlArt('a.pdf')).toBe('seiten')
    expect(auswahlArt('a.pptx')).toBe('seiten')
    expect(auswahlArt('a.txt')).toBeNull()
  })

  it('formatiert Größen deutsch', () => {
    expect(formatiereGroesse(500)).toBe('1 KB')
    expect(formatiereGroesse(13_378_001)).toBe('12,8 MB')
  })
})

describe('Schritte', () => {
  const leer = { schritt: 1 as const, kennzahlen: null, prompt: null, ergebnis: null }
  const kennzahlen = { seiten: 4, loesungen: 3, bilder: 1, tabellen: 0 }
  const mitPrompt = { ...leer, schritt: 3 as const, kennzahlen, prompt: 'p' }
  const fertig = {
    ...mitPrompt,
    schritt: 5 as const,
    ergebnis: { titel: 't', dateiname: 't.h5p', format: 'h5p', kapitel: 1, aufgaben: 2 },
  }

  it('öffnet vorwärts nur vorbereitete Schritte', () => {
    expect(schrittErlaubt(leer, 1)).toBe(true)
    expect(schrittErlaubt(leer, 2)).toBe(false)
    expect(schrittErlaubt({ ...leer, kennzahlen }, 2)).toBe(true)
    expect(schrittErlaubt({ ...leer, kennzahlen }, 3)).toBe(false)
    expect(schrittErlaubt(mitPrompt, 4)).toBe(true)
    expect(schrittErlaubt(mitPrompt, 5)).toBe(false)
    expect(schrittErlaubt(fertig, 5)).toBe(true)
  })

  it('nimmt den Schritt aus der Adresse, sonst den erreichten, und begrenzt nach unten', () => {
    expect(schrittAusParam(null, mitPrompt)).toBe(3)
    expect(schrittAusParam('2', mitPrompt)).toBe(2)
    expect(schrittAusParam('5', mitPrompt)).toBe(4)
    expect(schrittAusParam('9', mitPrompt)).toBe(3)
    expect(schrittAusParam('abc', leer)).toBe(1)
    expect(schrittAusParam('4', { ...leer, kennzahlen })).toBe(2)
  })
})

describe('Einstellungen & Kurzinfo', () => {
  it('setzt beim Werkzeugwechsel nur das Format zurück', () => {
    expect(einstellungenFuerWerkzeug('podcast', { ...EINST, format: 'seite', niveau: 'schwer' })).toEqual({
      ...EINST,
      format: '',
      niveau: 'schwer',
    })
    expect(einstellungenFuerWerkzeug('skript', { ...EINST, format: '' }).format).toBe('h5p')
  })

  it('fasst den laufenden Ablauf in einer Zeile zusammen', () => {
    expect(
      ablaufKurzinfo({ werkzeug: 'skript', einstellungen: EINST, datei: { name: 'heft.docx', groesse: 1 } }, 'mittel'),
    ).toBe('heft.docx · Ganzes Skript · H5P für Moodle · mittel')
    expect(ablaufKurzinfo({ werkzeug: 'skript', einstellungen: EINST, datei: null })).toBe('Ganzes Skript · H5P für Moodle')
  })
})

describe('Einstellungsfelder (PROJ-54)', () => {
  it('hat für jedes freigeschaltete Werkzeug kurze Tipps', () => {
    for (const w of WERKZEUGE.filter((x) => x.aktiv)) {
      expect(w.tipps?.length, w.name).toBeGreaterThanOrEqual(3)
      for (const t of w.tipps ?? []) expect(t.length, t).toBeLessThan(260)
    }
  })

  it('zeigt je Werkzeug höchstens drei Einstellungen direkt', () => {
    for (const w of WERKZEUGE) {
      expect(w.felder.filter((f) => f.ort === 'direkt').length, w.name).toBeLessThanOrEqual(3)
    }
  })

  it('hat nur eindeutige Feld-Schlüssel je Werkzeug', () => {
    for (const w of WERKZEUGE) {
      const ids = w.felder.map((f) => f.id)
      expect(new Set(ids).size, w.name).toBe(ids.length)
    }
  })

  it('kennt die Standardwerte der alten Werkzeugkiste', () => {
    expect(feldStandards('arbeitsblatt')).toMatchObject({ niveau: 'mittel', anzahl: '12', dauer: '60' })
    expect(feldStandards('lernsituation')).toMatchObject({ sozialform: 'auto', dauer: '60' })
    expect(feldStandards('differenzierung')).toMatchObject({ art: 'lernniveau', stufen: 'leicht,mittel,schwer' })
  })

  it('Differenzierung zeigt weder Niveau noch Bildungsgang (wirken im Prompt nicht)', () => {
    const ids = WERKZEUGE.find((w) => w.id === 'differenzierung')!.felder.map((f) => f.id)
    expect(ids).toEqual(['art', 'stufen'])
  })

  it('bietet das Format „Seite“ nur Werkzeugen mit Seiten-Ausgabe an', () => {
    const mitSeite = WERKZEUGE.filter((w) => w.formate.some((f) => f.id === 'seite')).map((w) => w.id)
    expect(mitSeite).toEqual(['skript', 'kreativ', 'differenzierung', 'arbeitsblatt', 'lernsituation', 'belege', 'eigen'])
  })

  it('setzt Stufen auf den Standard der neuen Art zurück', () => {
    const e = { ...feldStandards('differenzierung'), format: 'word', niveau: 'mittel', bildungsgang: 'auto', lernfeld: '', umfang: '' }
    const cefr = feldSetzen('differenzierung', e, 'art', 'cefr')
    expect(cefr.stufen).toBe('A2,B1,B2')
    expect(feldOptionen(WERKZEUGE.find((w) => w.id === 'differenzierung')!.felder[1], cefr, null).map((o) => o.key)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
  })

  it('leert das Lernfeld beim Wechsel des Bildungsgangs', () => {
    const e = { ...EINST, lernfeld: '3' }
    expect(feldSetzen('arbeitsblatt', e, 'bildungsgang', 'x').lernfeld).toBe('')
  })

  it('übernimmt beim Werkzeugwechsel gemeinsame Felder und verwirft fremde', () => {
    const von = { ...EINST, format: 'seite', sozialform: 'gruppe', dauer: '90' }
    const nach = einstellungenFuerWerkzeug('arbeitsblatt', von)
    expect(nach).toMatchObject({ format: 'word', dauer: '90', anzahl: '12' })
    expect(nach.sozialform).toBeUndefined()
  })
})
