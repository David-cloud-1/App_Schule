import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * PROJ-147 (B98, B99, B101): Alte Wörter kommen auf der Schülerseite nicht
 * zurück. Geprüft werden die Quelltexte ohne Kommentare; Lehrkräfte-Bereich,
 * Werkzeugkiste, Schnittstellen und Tests sind ausgenommen.
 */
const ROOT = join(process.cwd(), 'src')
const SCAN = ['app', 'components', 'lib']
const SKIP = [
  /^app\/admin\//,
  /^app\/api\//,
  /^components\/admin\//,
  /^components\/werkzeugkiste\//,
  /^components\/ui\//,
  /\.test\.tsx?$/,
  // Lehrkräfte-Texte und KI-Aufträge (dort ist „Ausbilder“ Fachsprache)
  /^lib\/(graded-assessments|assessment-import)\.ts$/,
  /^lib\/werkzeugkiste\//,
  /^lib\/schuelerseite-texte\.test\.ts$/,
]

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

const sources = SCAN.flatMap((d) => files(join(ROOT, d)))
  .map((path) => ({ rel: relative(ROOT, path).replaceAll('\\', '/'), path }))
  .filter(({ rel }) => !SKIP.some((re) => re.test(rel)))
  .map(({ rel, path }) => ({ rel, text: stripComments(readFileSync(path, 'utf8')) }))

describe('Wörter auf der Schülerseite (PROJ-147)', () => {
  it.each([
    ['Ausbilder', /Ausbilder/],
    ['Opt-out', /Opt-?out/],
    ['-Tage-Streak', /-Tage-Streak/],
  ])('„%s“ kommt nicht vor', (_word, re) => {
    const hits = sources.filter(({ text }) => re.test(text)).map(({ rel }) => rel)
    expect(hits).toEqual([])
  })

  it('prüft wirklich Dateien der Schülerseite', () => {
    expect(sources.some(({ rel }) => rel === 'components/join-assessment-client.tsx')).toBe(true)
    expect(sources.some(({ rel }) => rel === 'app/page.tsx')).toBe(true)
  })
})
