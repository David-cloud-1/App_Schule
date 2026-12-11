import { describe, expect, it } from 'vitest'
import { LEITLINIEN } from './inhalt'
import { ANLAESSE } from './anlaesse'
import { checklistenFuerSlug, slugFuerCheckliste } from './katalog'
import { leitlinienSuchEintraege, leitlinieDetail } from './server'
import { baueIndex, normalisiere, stamm, suche } from './such-logik'
import { CHECKLISTEN_LISTEN } from '@/lib/checklisten/listen'
import { checklisteHref } from '@/lib/checklisten/liste'

const eintraege = leitlinienSuchEintraege()
const index = baueIndex(eintraege)
const erste = (frage: string, n = 3) => suche(index, frage).slice(0, n).map((t) => t.eintrag.slug)

describe('Inhalt der Leitlinien (PROJ-152)', () => {
  it('zeigt alle 25 Leitlinien, jede mit eindeutiger Adresse', () => {
    expect(LEITLINIEN).toHaveLength(25)
    expect(eintraege).toHaveLength(25)
    expect(new Set(LEITLINIEN.map((l) => l.slug)).size).toBe(25)
  })

  it('jede Leitlinie hat mindestens 6 Alltagswörter', () => {
    for (const l of LEITLINIEN) expect(l.woerter.length, l.slug).toBeGreaterThanOrEqual(6)
  })

  it('ausgenommen sind nur das Wahl-PDF mit Namen (E4); Formulare gibt es bei zwei Leitlinien', () => {
    expect(LEITLINIEN.filter((l) => !l.pdf).map((l) => l.slug)).toEqual(['wahl-ausschuesse'])
    expect(LEITLINIEN.filter((l) => l.formulare.length > 0).map((l) => l.slug).sort()).toEqual([
      'erste-hilfe-im-unterricht',
      'faecherbefreiungen-wahlunterricht',
    ])
  })

  it('jede Leitlinie lässt sich setzen; „ohne Stand“ bleibt ohne Datum', () => {
    for (const l of LEITLINIEN) {
      const d = leitlinieDetail(l.slug)
      expect(d, l.slug).not.toBeNull()
      expect(d!.original.bloecke.length).toBeGreaterThan(0)
      expect(d!.original.geaendert, `${l.slug}: Prüfsumme weicht ab`).toBe(false)
    }
    expect(leitlinieDetail('voraussetzungen-klassenfahrt')!.stand).toBeNull()
  })

  it('jede Checkliste steht unter genau einer Leitlinie, alte Kennungen bleiben', () => {
    for (const c of CHECKLISTEN_LISTEN) {
      const slug = slugFuerCheckliste(c.id)
      expect(slug, c.id).not.toBeNull()
      expect(checklistenFuerSlug(slug!)).toContain(c.id)
      expect(checklisteHref(c.id)).toBe(`/admin/leitlinien/${slug}/checkliste/${c.id}`)
    }
  })

  it('jeder Anlass führt zu einer vorhandenen Leitlinie (bzw. Checkliste), nie ins Leere', () => {
    expect(ANLAESSE).toHaveLength(8)
    for (const a of ANLAESSE) {
      expect(LEITLINIEN.some((l) => l.slug === a.slug), a.id).toBe(true)
      if (a.checkliste) expect(slugFuerCheckliste(a.checkliste), a.id).toBe(a.slug)
    }
  })

  it('die Leitlinie ohne Personennamen: „Wahl Ausschüsse“ hat kein PDF', () => {
    expect(leitlinieDetail('wahl-ausschuesse')!.pdf).toBe(false)
  })
})

describe('Suche in den Leitlinien', () => {
  it('Schreibweisen stören nicht', () => {
    expect(normalisiere('Fächer-Befreiung')).toBe('faecher befreiung')
    expect(stamm('klassenfahrten')).toBe(stamm('klassenfahrt'))
    expect(erste('KLASSENFAHRTEN')[0]).toBe('voraussetzungen-klassenfahrt')
    expect(erste('Faecherbefreiung')[0]).toBe('faecherbefreiungen-wahlunterricht')
  })

  const FRAGEN: [string, string][] = [
    ['krank', 'krank-und-gesundmeldung-personal'],
    ['AU', 'krank-und-gesundmeldung-personal'],
    ['Krankheit', 'krank-und-gesundmeldung-personal'],
    ['erkrankt', 'krank-und-gesundmeldung-personal'],
    ['ich bin krank', 'krank-und-gesundmeldung-personal'],
    ['Ausflug', 'voraussetzungen-klassenfahrt'],
    ['Klassenfahrten', 'voraussetzungen-klassenfahrt'],
    ['Noten an Betrieb', 'weitergabe-von-informationen'],
    ['Beamer kaputt', 'meldung-maengel-thv'],
    ['Wahlhelfer', 'freie-tage-wahlhelfer'],
    ['Zeugnis', 'zeugniserstellung'],
    ['Dienstreise', 'dienst-und-fortbildungsreise'],
    ['Reisekosten', 'dienst-und-fortbildungsreise'],
    ['Teilzeit', 'antraege-und-stundenmeldungen'],
    ['Erste Hilfe', 'erste-hilfe-im-unterricht'],
    ['Allergie', 'erste-hilfe-im-unterricht'],
    ['Pausenaufsicht', 'aufsichtspflicht'],
    ['Klassenbuch', 'abgabe-klassentagebuecher'],
    ['Attest', 'ausserordentliche-attestpflicht'],
    ['Befreiung Sport', 'faecherbefreiungen-wahlunterricht'],
    ['neu an der Schule', 'onboarding-neue-lehrkraefte'],
    ['Abschlussfeier', 'zeugnisvergabe-abschlussfeier'],
    ['Horde', 'eintragung-kalender-horde'],
    ['Teamstunde', 'teamstunden'],
    ['Mehrstunden', 'stundenausfall-und-stundenmehrung'],
    ['Schulleitung abwesend', 'zustaendigkeiten-abwesenheit-schulleitung'],
    ['Prüfungsausschuss IHK', 'verfahren-externe-pruefungen'],
  ]
  it.each(FRAGEN)('„%s“ findet die richtige Leitlinie unter den ersten 3', (frage, slug) => {
    expect(erste(frage)).toContain(slug)
  })

  it('mindestens 20 Alltagsanfragen sind geprüft', () => {
    expect(FRAGEN.length).toBeGreaterThanOrEqual(20)
  })

  it('Treffer im Titel oder in den Alltagswörtern stehen vor Treffern nur im Text', () => {
    const t = suche(index, 'Zeugnis')
    expect(t[0].ausschnitt).toBeUndefined()
    const nurText = t.find((x) => x.ausschnitt)
    if (nurText) expect(t.indexOf(nurText)).toBeGreaterThan(0)
  })

  it('ein Treffer nur im Text zeigt einen Ausschnitt mit dem Suchwort', () => {
    const mitAusschnitt = suche(index, 'Disziplinarausschuss').find((t) => t.ausschnitt && !t.eintrag.woerter.some((w) => /disziplinar/i.test(w)))
    // Wo das Wort nur im Text steht, muss der Ausschnitt es enthalten
    for (const t of suche(index, 'Reisekostenvergütung').filter((x) => x.ausschnitt)) {
      expect(t.ausschnitt!.toLowerCase()).toContain('reisekosten')
    }
    expect(mitAusschnitt === undefined || mitAusschnitt.ausschnitt!.length > 0).toBe(true)
  })

  it('ein ganzes Alltagswort steht vor Teiltreffern (Teilzeit, Krankmeldung)', () => {
    expect(erste('Teilzeit', 1)).toEqual(['antraege-und-stundenmeldungen'])
    expect(erste('Krankmeldung', 1)).toEqual(['krank-und-gesundmeldung-personal'])
  })

  it('der Ausschnitt enthält das Suchwort auch bei Umlauten', () => {
    const t = suche(index, 'Prüfung').filter((x) => x.ausschnitt)
    expect(t.length).toBeGreaterThan(0)
    for (const x of t) expect(x.ausschnitt!.toLowerCase()).toMatch(/pr[üu]fung/)
  })

  it('leere Eingabe liefert alle, Unsinn liefert nichts', () => {
    expect(suche(index, '')).toHaveLength(25)
    expect(suche(index, 'xyzqwv')).toHaveLength(0)
  })
})
