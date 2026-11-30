import { describe, expect, it } from 'vitest'
import { clearedValue, countChanged, filterMarks, initialValues, readFilters, splitFilters, writeFilters, type ListFilterDef } from './list-filters'

const status: ListFilterDef = {
  key: 'status', param: 'status', label: 'Status', neutral: 'alle',
  options: [{ value: 'alle', label: 'Alle' }, { value: 'offen', label: 'Offen' }],
  parse: (v) => (v === 'offen' ? v : null),
}
const jahr: ListFilterDef = {
  key: 'jahr', param: 'sj', label: 'Schuljahr', neutral: 'alle', initial: '26',
  options: [{ value: 'alle', label: 'Alle Jahre' }, { value: '26', label: '26' }],
  mark: (v) => (v === 'alle' ? 'Alle Jahre' : `Jahr ${v}`),
}
const fach: ListFilterDef = { key: 'fach', param: 'fach', label: 'Fach', neutral: 'alle', options: [{ value: 'alle', label: 'Alle' }, { value: 'b', label: 'BGP' }] }
const defs = [status, jahr, fach]
const p = (qs: string) => new URLSearchParams(qs)

describe('Filter-Muster', () => {
  it('liest die Adresse; fehlende und nie gültige Werte fallen auf die Vorgabe', () => {
    expect(readFilters(defs, p(''))).toEqual({ status: 'alle', jahr: '26', fach: 'alle' })
    expect(readFilters(defs, p('status=quatsch&sj=25&fach=b'))).toEqual({ status: 'alle', jahr: '25', fach: 'b' })
  })

  it('schreibt nur Abweichungen und lässt fremde Angaben stehen', () => {
    expect(writeFilters(defs, { status: 'offen', jahr: '26', fach: 'alle' }, p('reiter=x&fach=alt')).toString()).toBe('reiter=x&status=offen')
    expect(writeFilters(defs, { status: 'alle', jahr: 'alle', fach: 'alle' }, p('')).toString()).toBe('sj=alle')
  })

  it('zählt die Vorgabe nicht, „Alle Schuljahre“ schon', () => {
    expect(countChanged([jahr, fach], initialValues(defs))).toBe(0)
    expect(countChanged([jahr, fach], { jahr: 'alle', fach: 'b' })).toBe(2)
  })

  it('zeigt die Vorgabe als Marke, neutrale Filter nicht', () => {
    expect(filterMarks(defs, initialValues(defs))).toEqual([{ key: 'jahr', text: 'Jahr 26' }])
    expect(filterMarks(defs, { status: 'offen', jahr: 'alle', fach: 'weg' }).map((m) => m.text)).toEqual([
      'Status: Offen', 'Alle Jahre', 'Fach: nicht mehr vorhanden',
    ])
  })

  it('× hebt auf; bei „Alle Schuljahre“ kommt die Vorgabe zurück', () => {
    expect(clearedValue(jahr, '26')).toBe('alle')
    expect(clearedValue(jahr, 'alle')).toBe('26')
    expect(clearedValue(status, 'offen')).toBe('alle')
  })

  it('Laptop: zwei Filter stehen offen, ab drei nur der Hauptfilter. Handy: immer nur er', () => {
    const open = (d: ListFilterDef[], narrow: boolean) => splitFilters(d, narrow).open.map((x) => x.key)
    expect(open([status, fach], false)).toEqual(['status', 'fach'])
    expect(open(defs, false)).toEqual(['status'])
    expect(open([status, fach], true)).toEqual(['status'])
  })
})
