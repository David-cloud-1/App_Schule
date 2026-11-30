import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * PROJ-135, Wächter: Grün steht nie für „aktiv“ oder „gewählt“ (docs/DESIGN.md,
 * „Farbe = Bedeutung“). Neue Auswahl-Stellen benutzen `auswahl-optik.ts`.
 */

/** `AUSWAHL_WURZEL` erlaubt die Gegenprobe gegen einen älteren Stand */
const WURZEL = process.env.AUSWAHL_WURZEL ?? process.cwd()

const ORDNER = [
  'src/app/admin',
  'src/components/admin',
  'src/components/werkzeugkiste',
  'src/components/checklisten',
  'src/components/schulrecht',
]

function quellDateien(dir: string): string[] {
  return readdirSync(join(WURZEL, dir)).flatMap((name) => {
    const pfad = `${dir}/${name}`
    if (statSync(join(WURZEL, pfad)).isDirectory()) return quellDateien(pfad)
    return /\.tsx?$/.test(pfad) && !/\.test\.tsx?$/.test(pfad) ? [pfad] : []
  })
}

/** Checkbox-Häkchen und Schalter „an“ bleiben grün (E2). Gilt nur für `data-[state=checked|indeterminate]`. */
const HAEKCHEN_ODER_SCHALTER: Record<string, string> = {
  'src/app/admin/exam-sets/exam-sets-client.tsx': 'Checkbox',
  'src/app/admin/users/page.tsx': 'Schalter „Alle Bereiche“',
  'src/components/admin/question-picker.tsx': 'Checkbox',
  'src/components/admin/user-bulk-bar.tsx': 'Checkbox',
  'src/components/werkzeugkiste/schritt-einstellungen.tsx': 'Checkbox',
}

/** Begründete Ausnahmen: genau diese Stelle, nicht die ganze Datei */
const AUSNAHMEN: Record<string, { stelle: string; grund: string }> = {
  'src/components/werkzeugkiste/editor/katalog-skizzen.tsx': {
    stelle: "an ? 'fill-ws-green stroke-ws-green'",
    grund: 'Skizze eines Aufgabentyps: zeigt die richtige Lösung, keine Auswahl der Lehrkraft',
  },
}

/** Grün an einer Zustands-Variante, z. B. `data-[state=on]:bg-ws-green/15` */
const ZUSTANDS_VARIANTE =
  /(?<![\w-])(?:(?:group-|peer-)?(?:data|aria)-(?:\[[^\]\s]*\]|selected|pressed|current|checked)(?:\/\w+)?:)(?:[\w-]+(?:\[[^\]\s]*\])?:)*[\w-]*ws-green[\w/-]*/g

/** Namen, an denen man eine Bedingung für „aktiv, gewählt, hervorgehoben“ erkennt */
const ZUSTAND =
  'aktiv|active|selected|gewaehlt|chosen|current|aktuell|pinned|today|highlighted|zieht|drueber|isOver|inMehr|wahl|ansicht|werkzeug|breite|\\ban\\b|s === step'

/** `<Zustand> && '…ws-green…'` oder `<Zustand> ? '…ws-green…'`, auch über Zeilen */
const BEDINGUNG = new RegExp(
  `(?:${ZUSTAND})[\\w.!]*(?:\\([^()\\n]*\\))?(?:\\)|\\s*[!=]==?\\s*[\\w.'-]+)*\\s*(?:&&|\\?(?![.?]))\\s*(['"\`])((?:(?!\\1)[^\\n])*ws-green(?:(?!\\1)[^\\n])*)\\1`,
  'gi',
)

/** Der Fokus-Ring bleibt grün */
const ohneFokus = (klassen: string) =>
  klassen
    .split(/\s+/)
    .filter((k) => !/(^|:)focus(-visible|-within)?:/.test(k))
    .join(' ')

function verstoesse(datei: string, quelle: string): string[] {
  const treffer: string[] = []
  for (const [variante] of ohneFokus(quelle).matchAll(ZUSTANDS_VARIANTE)) {
    if (datei in HAEKCHEN_ODER_SCHALTER && /^data-\[state=(checked|indeterminate)\]:/.test(variante)) continue
    treffer.push(`${datei}: ${variante}`)
  }
  for (const m of quelle.matchAll(BEDINGUNG)) {
    if (AUSNAHMEN[datei]?.stelle === m[0]) continue
    if (ohneFokus(m[2]).includes('ws-green')) treffer.push(`${datei}: ${m[0].replace(/\s+/g, ' ')}`)
  }
  return treffer
}

describe('Wächter: kein Grün für „aktiv“ oder „gewählt“ (PROJ-135)', () => {
  const dateien = ORDNER.flatMap(quellDateien)

  it('findet in keinem Baustein des Lehrkräfte-Bereichs Grün an einem Zustand', () => {
    expect(dateien.length).toBeGreaterThan(150)
    const alle = dateien.flatMap((d) => verstoesse(relative('.', d), readFileSync(join(WURZEL, d), 'utf8')))
    expect(alle).toEqual([])
  })

  it('findet keine gefüllten blauen Knöpfe (zweite „Hauptaktion“)', () => {
    const blau = dateien.flatMap((d) =>
      [...readFileSync(join(WURZEL, d), 'utf8').matchAll(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g)]
        .map((m) => m[0])
        .filter((k) => /bg-ws-blue-hover/.test(k) || (/(?<![\w:-])bg-ws-blue(?![\w/-])/.test(k) && /text-ws-on-accent/.test(k)))
        .map((k) => `${d}: ${k}`),
    )
    expect(blau).toEqual([])
  })

  it.each([
    `'data-[active=true]:bg-ws-green/15'`,
    `'data-[state=on]:text-ws-green'`,
    `'data-[state=active]:border-ws-green'`,
    `'aria-selected:bg-ws-green'`,
    `active && 'border-ws-green bg-ws-green/15'`,
    `wahl === s.id ? 'border-ws-green' : 'border-ws-line'`,
    `isCurrent\n  ? 'text-ws-green'\n  : ''`,
    `istGewaehlt({ art: 'x' }) && 'border-ws-green'`,
    `day === today ? 'text-ws-green' : 'text-ws-muted'`,
  ])('erkennt %s', (code) => {
    expect(verstoesse('x.tsx', code)).not.toEqual([])
  })

  it.each([
    `'focus-visible:ring-ws-green data-[state=on]:bg-ws-raised'`,
    `o.isCorrect ? 'text-ws-green' : 'text-ws-muted'`,
    `done && 'border-ws-green/30 bg-ws-green/15 text-ws-green'`,
    `aktiv ? 'focus-visible:ring-ws-green border-ws-muted' : ''`,
    `set.is_active ? 'text-ws-orange' : 'text-ws-green'`,
  ])('lässt %s durch', (code) => {
    expect(verstoesse('x.tsx', code)).toEqual([])
  })

  it('hat keine veralteten Ausnahmen', () => {
    for (const [datei, { stelle }] of Object.entries(AUSNAHMEN)) {
      expect(readFileSync(join(WURZEL, datei), 'utf8')).toContain(stelle)
    }
    for (const datei of Object.keys(HAEKCHEN_ODER_SCHALTER)) {
      expect(readFileSync(join(WURZEL, datei), 'utf8')).toMatch(/data-\[state=checked\]:[\w-]*ws-green/)
    }
  })
})
