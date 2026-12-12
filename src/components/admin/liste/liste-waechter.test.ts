import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MAX_COLUMNS } from './admin-list'

/**
 * PROJ-139, Wächter (docs/DESIGN.md, „Listen“ und „Filter“): Tabellen gibt es nur
 * über `AdminList` (das baut die Karten gleich mit), höchstens 5 Inhaltsspalten,
 * und keine Seite baut eine eigene Filterleiste aus Suche und Auswahl nach.
 */
const ORDNER = ['src/app/admin', 'src/components/admin', 'src/components/werkzeugkiste', 'src/components/checklisten', 'src/components/schulrecht']

function quellDateien(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir)).flatMap((name) => {
    const pfad = `${dir}/${name}`
    if (statSync(join(process.cwd(), pfad)).isDirectory()) return quellDateien(pfad)
    return /\.tsx$/.test(pfad) && !/\.test\.tsx$/.test(pfad) ? [pfad] : []
  })
}
const lies = (datei: string) => readFileSync(join(process.cwd(), datei), 'utf8')

const TABELLEN_AUSNAHMEN: Record<string, string> = {
  'src/components/admin/liste/admin-list.tsx': 'der Baustein selbst',
  'src/components/admin/bulk-account-import.tsx': 'CSV-Vorschau mit stehender Namensspalte',
  'src/components/admin/assessment-print.tsx': 'Druckansicht',
  'src/components/werkzeugkiste/editor/raster-feld.tsx': 'Eingabe-Raster im Baukasten, keine Liste',
  'src/components/checklisten/original-ansicht.tsx': 'Tabelle im Text einer Leitlinie (PROJ-124), keine Datenliste',
}

const FILTER_AUSNAHMEN: Record<string, string> = {
  'src/components/admin/liste/admin-filter-bar.tsx': 'der Baustein selbst',
  'src/app/admin/exam-sets/exam-sets-client.tsx': 'Auswahlliste im Dialog',
  'src/components/admin/question-picker.tsx': 'Auswahlliste im Assistenten',
  'src/components/admin/absence/absence-calendar.tsx': 'Abwesenheiten sind zurückgestellt',
  'src/components/admin/assessment-wizard/question-search-sheet.tsx': 'Auswahlliste im Assistenten',
  'src/components/werkzeugkiste/editor/katalog-dialog.tsx': 'Auswahlfenster im Baukasten',
  'src/components/werkzeugkiste/teilen-dialog.tsx': 'Dialog: Lehrkräfte suchen, daneben Einstellungen zum Teilen',
}

const hatTabelle = (quelle: string) => /<(?:Table|table)(?=[\s>])/.test(quelle)

/** Suchfeld und Auswahl in derselben Datei */
function hatEigeneFilterleiste(quelle: string): boolean {
  const sucht = /type="search"/.test(quelle) || (/<Search\s/.test(quelle) && /<Input\b/.test(quelle)) || /<Input\b[^]{0,400}?(?:placeholder|aria-label)="[^"]*[Ss]uchen/.test(quelle)
  return sucht && /<(?:Select|AdminSegmented|ToggleGroup|Switch)(?=[\s>])|aria-pressed=/.test(quelle)
}

/** Mehr Spalten beschrieben, als die Listen der Datei zusammen haben dürfen */
function zuVieleSpalten(quelle: string): boolean {
  const listen = quelle.match(/<AdminList(?=[\s>])/g)?.length ?? 0
  const spalten = quelle.match(/\brole: '(?:title|status|detail)'/g)?.length ?? 0
  return spalten > listen * MAX_COLUMNS
}

describe('Wächter: ein Listen- und ein Filter-Muster (PROJ-139)', () => {
  const dateien = ORDNER.flatMap(quellDateien)

  it('kennt Tabellen nur über AdminList', () => {
    expect(dateien.length).toBeGreaterThan(120)
    expect(dateien.filter((d) => hatTabelle(lies(d)) && !(d in TABELLEN_AUSNAHMEN))).toEqual([])
  })

  it('findet keine Liste mit mehr als 5 Inhaltsspalten', () => {
    const mitListe = dateien.filter((d) => /<AdminList(?=[\s>])/.test(lies(d)))
    expect(mitListe.length).toBeGreaterThanOrEqual(12)
    expect(dateien.filter((d) => d !== 'src/components/admin/liste/admin-list.tsx' && zuVieleSpalten(lies(d)))).toEqual([])
  })

  it('findet keine nachgebaute Filterleiste', () => {
    expect(dateien.filter((d) => hatEigeneFilterleiste(lies(d)) && !(d in FILTER_AUSNAHMEN))).toEqual([])
  })

  it('schreibt den Suchtext nirgends in die Adresse einer Seite', () => {
    const verstoss = (q: string) => /(?:navigate|setParams?)\(\s*\{?\s*(?:'q'|q:)/.test(q)
    expect(verstoss("navigate({ q: value }, 'replace')")).toBe(true)
    expect(verstoss("setParams({ q: trimmed || null })")).toBe(true)
    expect(dateien.filter((d) => verstoss(lies(d)))).toEqual([])
  })

  it('erkennt Verstöße', () => {
    expect(hatTabelle('<Table>')).toBe(true)
    expect(hatTabelle('<TableHead>')).toBe(false)
    expect(hatEigeneFilterleiste('<Input type="search" /> <Select value={x}>')).toBe(true)
    expect(hatEigeneFilterleiste('<Input placeholder="Titel suchen" /> <button aria-pressed={x}>')).toBe(true)
    expect(hatEigeneFilterleiste('<AdminFilterBar search={{}} /> <Select value={x}>')).toBe(false)
    expect(zuVieleSpalten(`<AdminList ${"role: 'detail' ".repeat(MAX_COLUMNS + 1)}`)).toBe(true)
    expect(zuVieleSpalten(`<AdminList ${"role: 'detail' ".repeat(MAX_COLUMNS)}`)).toBe(false)
  })

  it('hat keine veralteten Ausnahmen', () => {
    for (const d of Object.keys(TABELLEN_AUSNAHMEN)) expect(hatTabelle(lies(d)), d).toBe(true)
    for (const d of Object.keys(FILTER_AUSNAHMEN)) expect(hatEigeneFilterleiste(lies(d)), d).toBe(true)
  })
})
