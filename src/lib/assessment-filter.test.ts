import { describe, it, expect } from 'vitest'
import {
  FILTER_ALL, FILTER_NONE, classFilterValue, classFromFilter, classOptions, creatorOptions, defaultFilters, departmentOptions,
  FILTER_UNRELEASED, assessmentFilterDefs, assessmentFiltersOf, filterAssessments, schoolYearChoices, schoolYearOptions, subjectOptions,
  type CategorizedAssessment,
} from './assessment-filter'
import { readFilters, writeFilters } from '@/lib/list-filters'

const defs = assessmentFilterDefs('2026/27', {
  schoolYears: ['2026/27', '2025/26'], classes: ['SP11a'], subjects: [{ id: 's1', name: 'KSK' }],
  hasUnassignedClass: true, hasUnassignedSubject: true,
  departments: [{ id: 'd1', name: 'Spedition' }, { id: 'd2', name: 'Tourismus' }],
})
const fromParams = (qs: string) => assessmentFiltersOf(readFilters(defs, new URLSearchParams(qs)), '')
const rewrite = (qs: string) => writeFilters(defs, readFilters(defs, new URLSearchParams(qs)), new URLSearchParams(qs)).toString()

const make = (over: Partial<CategorizedAssessment>): CategorizedAssessment => ({
  title: 'LN', accessCode: '86R3–ME', status: 'closed', schoolYear: '2026/27', className: null,
  subjectId: null, subjectName: null, createdAt: '2026-10-01T00:00:00Z', ...over,
})

const items = [
  make({ title: 'KSK Kalkulation', accessCode: 'AAAA–BB', className: 'SP11a', subjectId: 's1', subjectName: 'KSK', createdAt: '2026-10-05T00:00:00Z' }),
  make({ title: 'Luftfracht', accessCode: 'E4YU–QZ', className: 'SP11b', subjectId: 's2', subjectName: 'STG', status: 'open', createdAt: '2026-10-09T00:00:00Z' }),
  make({ title: 'Altes Heft', schoolYear: '2025/26', createdAt: '2026-05-01T00:00:00Z' }),
  make({ title: 'Ohne Ablage', createdAt: '2026-10-21T00:00:00Z' }),
]

describe('filterAssessments', () => {
  it('zeigt standardmäßig nur das aktuelle Schuljahr, neueste zuerst', () => {
    const res = filterAssessments(items, defaultFilters('2026/27'))
    expect(res.map((a) => a.title)).toEqual(['Ohne Ablage', 'Luftfracht', 'KSK Kalkulation'])
  })

  it('zeigt mit „Alle Schuljahre“ auch ältere Nachweise', () => {
    const res = filterAssessments(items, { ...defaultFilters('2026/27'), schoolYear: FILTER_ALL })
    expect(res).toHaveLength(4)
  })

  it('kombiniert Filter (UND)', () => {
    const f = { ...defaultFilters('2026/27'), className: classFilterValue('SP11b'), subjectId: 's2', status: 'open' }
    expect(filterAssessments(items, f).map((a) => a.title)).toEqual(['Luftfracht'])
    expect(filterAssessments(items, { ...f, status: 'closed' })).toEqual([])
  })

  it('findet „Ohne Zuordnung“ bei Klasse und Fach', () => {
    const f = { ...defaultFilters('2026/27'), className: FILTER_NONE }
    expect(filterAssessments(items, f).map((a) => a.title)).toEqual(['Ohne Ablage'])
    expect(filterAssessments(items, { ...defaultFilters('2026/27'), subjectId: FILTER_NONE }).map((a) => a.title)).toEqual(['Ohne Ablage'])
  })

  it('sucht in Titel und Code ohne Rücksicht auf Groß-/Kleinschreibung und Trennzeichen', () => {
    const f = defaultFilters('2026/27')
    expect(filterAssessments(items, { ...f, query: 'kalk' }).map((a) => a.title)).toEqual(['KSK Kalkulation'])
    expect(filterAssessments(items, { ...f, query: 'e4yu qz' }).map((a) => a.title)).toEqual(['Luftfracht'])
    expect(filterAssessments(items, { ...f, query: 'e4yu-qz' })).toHaveLength(1)
    expect(filterAssessments(items, { ...f, query: 'gibtsnicht' })).toEqual([])
  })
})

describe('PROJ-46: Zielbereich und Erstellt-von', () => {
  const dept = [
    make({ title: 'Sped-Nachweis', departmentId: 'd1', departmentName: 'Spedition', createdBy: 'u1', createdByName: 'Frau Muster' }),
    make({ title: 'Tour-Nachweis', departmentId: 'd2', departmentName: 'Tourismus', createdBy: 'u2', createdByName: 'Herr Beispiel', createdByFormer: true }),
    make({ title: 'Verwaist', departmentId: 'd1', departmentName: 'Spedition', createdBy: null }),
  ]

  it('filtert nach Zielbereich', () => {
    const f = { ...defaultFilters('2026/27'), schoolYear: FILTER_ALL, departmentId: 'd2' }
    expect(filterAssessments(dept, f).map((a) => a.title)).toEqual(['Tour-Nachweis'])
  })

  it('filtert nach Ersteller-ID und nach gelöschten Konten', () => {
    const fUser = { ...defaultFilters('2026/27'), schoolYear: FILTER_ALL, createdBy: 'u1' }
    expect(filterAssessments(dept, fUser).map((a) => a.title)).toEqual(['Sped-Nachweis'])
    const fDeleted = { ...defaultFilters('2026/27'), schoolYear: FILTER_ALL, createdBy: 'deleted' }
    expect(filterAssessments(dept, fDeleted).map((a) => a.title)).toEqual(['Verwaist'])
  })

  it('liest Zielbereich und „Nur meine“ aus der Adresszeile und schreibt sie unverändert zurück', () => {
    expect(fromParams('bereich=d2&meine=1')).toEqual({ ...defaultFilters('2026/27'), departmentId: 'd2', onlyMine: true })
    expect(rewrite('bereich=d2&meine=1')).toBe('meine=1&bereich=d2')
  })

  it('ignoriert den alten Ersteller-Filter aus gespeicherten Links (?erstellt=)', () => {
    const f = fromParams('erstellt=u1&bereich=d2')
    expect(f.createdBy).toBe(FILTER_ALL)
    expect(f.departmentId).toBe('d2')
  })

  it('„Nur meine“ zeigt nur Nachweise mit createdByMe', () => {
    const items = [make({ title: 'Meiner', createdByMe: true }), make({ title: 'Fremd', createdByMe: false })]
    const f = { ...defaultFilters('2026/27'), schoolYear: FILTER_ALL, onlyMine: true }
    expect(filterAssessments(items, f).map((a) => a.title)).toEqual(['Meiner'])
  })

  it('departmentOptions: eindeutig nach Name sortiert', () => {
    expect(departmentOptions(dept)).toEqual([{ id: 'd1', name: 'Spedition' }, { id: 'd2', name: 'Tourismus' }])
  })

  it('creatorOptions: ehemalige Lehrkraft markiert, gelöschtes Konto als Sammeleintrag am Ende', () => {
    expect(creatorOptions(dept)).toEqual([
      { id: 'u1', name: 'Frau Muster' },
      { id: 'u2', name: 'Herr Beispiel (ehemalige Lehrkraft)' },
      { id: 'deleted', name: 'Gelöschtes Konto' },
    ])
  })

  it('creatorOptions: leer, wenn das Feld gar nicht befüllt ist (keine Super-Admin-Sicht)', () => {
    expect(creatorOptions(items)).toEqual([])
  })
})

describe('Klassen namens „alle“ oder „none“ (BUG-3)', () => {
  const odd = [
    make({ title: 'Klasse alle', className: 'alle' }),
    make({ title: 'Klasse none', className: 'none' }),
    make({ title: 'Ohne Klasse', className: null }),
  ]

  it('filtert die echte Klasse „alle“ statt alle Klassen zu zeigen', () => {
    const f = { ...defaultFilters('2026/27'), className: classFilterValue('alle') }
    expect(filterAssessments(odd, f).map((a) => a.title)).toEqual(['Klasse alle'])
  })

  it('filtert die echte Klasse „none“ statt „Ohne Klasse“ zu zeigen', () => {
    const f = { ...defaultFilters('2026/27'), className: classFilterValue('none') }
    expect(filterAssessments(odd, f).map((a) => a.title)).toEqual(['Klasse none'])
    expect(filterAssessments(odd, { ...f, className: FILTER_NONE }).map((a) => a.title)).toEqual(['Ohne Klasse'])
  })

  it('liest ältere Links ohne Präfix weiter', () => {
    expect(classFromFilter('SP11a')).toBe('SP11a')
    expect(classFromFilter(classFilterValue('SP11a'))).toBe('SP11a')
  })
})

describe('URL-Parameter', () => {
  it('liest Abweichungen vom Standard und lässt fremde Angaben stehen', () => {
    const qs = 'createFromSet=x&status=open&sj=2025%2F26&klasse=k%3ASP11a'
    expect(fromParams(qs)).toEqual({ ...defaultFilters('2026/27'), schoolYear: '2025/26', className: classFilterValue('SP11a'), status: 'open' })
    expect(rewrite(qs)).toBe(qs)
  })

  it('versteht ältere Links mit der Klasse ohne Präfix', () => {
    expect(fromParams('klasse=SP11a').className).toBe(classFilterValue('SP11a'))
  })

  it('lässt Standardwerte aus der Adresse heraus', () => {
    expect(rewrite('sj=2026%2F27&status=alle')).toBe('')
  })

  it('ignoriert einen unbekannten Status', () => {
    expect(fromParams('status=quatsch').status).toBe(FILTER_ALL)
  })
})

describe('Optionen', () => {
  it('Schuljahre: vorkommende plus aktuelles, neueste zuerst, ohne Duplikate', () => {
    expect(schoolYearOptions(['2025/26', '2025/26'], '2026/27')).toEqual(['2026/27', '2025/26'])
  })

  it('Schuljahr-Auswahl enthält Vorjahr, aktuelles und nächstes plus ältere vorkommende', () => {
    expect(schoolYearChoices(['2023/24'], '2026/27')).toEqual(['2027/28', '2026/27', '2025/26', '2023/24'])
    expect(schoolYearChoices([], '2099/00')).toEqual(['2100/01', '2099/00', '2098/99'])
  })

  it('Klassen: nur vorkommende, natürlich sortiert; Fächer: eindeutig nach Name', () => {
    expect(classOptions([{ className: 'SP11b' }, { className: null }, { className: 'SP2a' }, { className: 'SP11b' }])).toEqual(['SP2a', 'SP11b'])
    expect(subjectOptions(items)).toEqual([{ id: 's1', name: 'KSK' }, { id: 's2', name: 'STG' }])
  })
})

describe('Filter „Nicht freigegeben“ (PROJ-86)', () => {
  const list = [
    make({ title: 'A', resultsReleasedAt: null }),
    make({ title: 'B', resultsReleasedAt: '2026-10-10T00:00:00Z', createdAt: '2026-10-02T00:00:00Z' }),
    make({ title: 'C', status: 'open', resultsReleasedAt: null, createdAt: '2026-10-03T00:00:00Z' }),
  ]
  it('zeigt nur geschlossene Nachweise ohne Freigabe', () => {
    const f = { ...defaultFilters('2026/27'), status: FILTER_UNRELEASED }
    expect(filterAssessments(list, f).map((a) => a.title)).toEqual(['A'])
  })
  it('liest den Wert aus der Adresszeile', () => {
    const f = fromParams('status=unreleased&sj=alle')
    expect(f.status).toBe(FILTER_UNRELEASED)
    expect(f.schoolYear).toBe(FILTER_ALL)
  })
})

describe('Abgelaufener Beitritt zählt als beendet (F2)', () => {
  const past = '2020-01-01T10:00:00Z'
  const future = '2999-01-01T10:00:00Z'
  const list = [
    make({ title: 'abgelaufen', status: 'open', closesAt: past, submittedCount: 1 }),
    make({ title: 'laeuft', status: 'open', closesAt: future, submittedCount: 1, createdAt: '2026-09-01T00:00:00Z' }),
    make({ title: 'leer', status: 'closed', submittedCount: 0, createdAt: '2026-08-01T00:00:00Z' }),
  ]
  const titles = (status: string) =>
    filterAssessments(list, { ...defaultFilters('2026/27'), status }).map((a) => a.title)

  it('„Nicht freigegeben“ findet den abgelaufenen Nachweis, nicht den ohne Abgaben', () => {
    expect(titles(FILTER_UNRELEASED)).toEqual(['abgelaufen'])
  })
  it('„Offen“ enthält nur den laufenden', () => {
    expect(titles('open')).toEqual(['laeuft'])
  })
  it('„Geschlossen“ enthält auch den abgelaufenen', () => {
    expect(titles('closed')).toEqual(['abgelaufen', 'leer'])
  })
})
