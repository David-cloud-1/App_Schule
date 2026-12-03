import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { inflectAdjective, PseudonymNounGendersSchema } from './pseudonym-grammar'

const root = process.cwd()
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const GENDERS = JSON.parse(read('supabase/data/pseudonym-genders.json')) as Record<string, string>
const MIGRATION = read('supabase/migrations/20261205_proj147_pseudonym_grammatik.sql')

/** Wörter aus dem ersten `ARRAY[...]` nach einer Marke */
function arrayAfter(sql: string, marker: string): string[] {
  const from = sql.indexOf(marker)
  if (from < 0) throw new Error(`Marke fehlt: ${marker}`)
  const start = sql.indexOf('ARRAY[', from) + 'ARRAY['.length
  return [...sql.slice(start, sql.indexOf(']', start)).matchAll(/'([^']+)'/g)].map((m) => m[1])
}

const SPED = arrayAfter(read('supabase/migrations/20260929_proj22_departments.sql'), "'angehende Speditionskaufleute'")
const TOUR = arrayAfter(read('supabase/migrations/20261002_proj25_tourismus_pseudonyme.sql'), 'SET pseudonym_nouns')
const ADJECTIVES = arrayAfter(MIGRATION, 'adjectives TEXT[] :=')
const FALLBACK = arrayAfter(MIGRATION, 'fallback_nouns TEXT[] :=')

describe('Fantasienamen grammatisch richtig (PROJ-147, B100)', () => {
  it('beugt das Adjektiv nach Geschlecht', () => {
    expect(`${inflectAdjective('Gewandter', 'f')} Lieferung`).toBe('Gewandte Lieferung')
    expect(`${inflectAdjective('Beharrlicher', 'n')} Hubgerüst`).toBe('Beharrliches Hubgerüst')
    expect(`${inflectAdjective('Schneller', 'm')} Planer`).toBe('Schneller Planer')
    expect(inflectAdjective('Edler', 'n')).toBe('Edles')
    expect(inflectAdjective('Tapferer', 'f')).toBe('Tapfere')
  })

  it('alle Adjektive enden auf „-er“ (sonst stimmt die Endung nicht)', () => {
    expect(ADJECTIVES).toHaveLength(80)
    expect(ADJECTIVES.filter((a) => !a.endsWith('er'))).toEqual([])
  })

  it('jedes Nomen der Bereiche hat ein Geschlecht – außer „Lastminute“ (wird nicht vergeben)', () => {
    expect(SPED).toHaveLength(200)
    expect(TOUR).toHaveLength(130)
    expect([...SPED, ...TOUR].filter((w) => !GENDERS[w])).toEqual(['Lastminute'])
  })

  it('Rückfall-Liste ist gefüllt und nur männlich', () => {
    expect(FALLBACK.length).toBeGreaterThan(10)
    expect(FALLBACK.filter((w) => GENDERS[w] !== 'm')).toEqual([])
  })

  it('die Migration trägt genau die Geschlechter aus der Quelle ein', () => {
    for (const code of ['SPED', 'TOUR']) {
      const line = MIGRATION.split('\n').find((l) => l.includes(`WHERE code = '${code}'`))!
      const map = JSON.parse(line.slice(line.indexOf("'") + 1, line.lastIndexOf("'::jsonb")).replaceAll("''", "'"))
      const list = code === 'SPED' ? SPED : TOUR
      expect(Object.keys(map).sort()).toEqual(list.filter((w) => GENDERS[w]).sort())
      for (const [w, g] of Object.entries(map)) expect(g).toBe(GENDERS[w])
    }
  })

  it('Schnittstelle nimmt nur m, f, n an', () => {
    expect(PseudonymNounGendersSchema.safeParse({ Lieferung: 'f' }).success).toBe(true)
    expect(PseudonymNounGendersSchema.safeParse({ Lieferung: 'x' }).success).toBe(false)
  })
})
