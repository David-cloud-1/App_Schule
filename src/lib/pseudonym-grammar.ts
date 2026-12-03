import { z } from 'zod'

/**
 * Fantasienamen grammatisch richtig (PROJ-147, B100).
 *
 * Die Namen erzeugt allein die Datenbankfunktion generate_unique_pseudonym().
 * Hier stehen nur die gemeinsamen Regeln für Schnittstellen und Tests:
 * Geschlecht je Nomen und die Endung des Adjektivs.
 */
export type NounGender = 'm' | 'f' | 'n'

/** departments.pseudonym_noun_genders: Wort → Geschlecht */
export const PseudonymNounGendersSchema = z
  .record(z.string().min(1).max(30), z.enum(['m', 'f', 'n']))
  .refine((v) => Object.keys(v).length <= 300, { message: 'Höchstens 300 Nomen' })

/**
 * Beugt ein Adjektiv aus der gespeicherten männlichen Form („Gewandter“):
 * weiblich „Gewandte“, sächlich „Gewandtes“. Spiegel von pseudonym_adjective().
 */
export function inflectAdjective(masculine: string, gender: NounGender): string {
  if (!masculine.endsWith('er')) throw new Error(`Adjektiv ohne „-er“: ${masculine}`)
  const stem = masculine.slice(0, -2)
  if (gender === 'f') return `${stem}e`
  if (gender === 'n') return `${stem}es`
  return masculine
}
