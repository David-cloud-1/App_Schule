import { describe, expect, it } from 'vitest'
import BEISPIELE from './werkzeugkiste-katalog-beispiele.json'
import BEISPIELE_DU from './werkzeugkiste-katalog-beispiele-du.json'
import { istBeispiel } from './werkzeugkiste-katalog'
import type { Block } from './werkzeugkiste-editor'

/** Vorlagen landen im Material für Schüler – dort wird gesiezt. */
const DU = /(?<![\p{L}])(du|dich|dir|dein(e|er|em|en|es)?|euch|euer|eure[rmns]?)(?![\p{L}])/iu

describe('Anrede in den Baukasten-Vorlagen', () => {
  it.each(Object.entries(BEISPIELE))('%s duzt nicht', (_typ, block) => {
    expect(JSON.stringify(block)).not.toMatch(DU)
  })

  it.each(Object.entries(BEISPIELE_DU))('%s: die frühere Du-Fassung gilt weiter als nicht ersetzt', (_typ, block) => {
    expect(istBeispiel(block as unknown as Block)).toBe(true)
  })

  it('erkennt auch die neue Fassung als Beispiel', () => {
    expect(istBeispiel(BEISPIELE.fill_blanks as unknown as Block)).toBe(true)
  })
})
