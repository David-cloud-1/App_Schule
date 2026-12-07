import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TYP_NAMEN, type Block } from '@/lib/werkzeugkiste-editor'
import { beispielBlock } from '@/lib/werkzeugkiste-katalog'
import {
  VIDEO_ARTEN,
  VIDEO_KATALOG,
  VIDEO_TYPEN,
  istMehrfach,
  istVideoBeispiel,
  leitText,
  neueVideoFrage,
  videoArt,
  videoHinweise,
  videoInSeite,
  wechsleVideoFrage,
} from '@/lib/werkzeugkiste-video-fragen'

const eigeneAuswahl: Block = {
  time: 80,
  type: 'multiple_choice',
  question: 'Was transportiert der Lkw?',
  answers: [
    { text: 'Paletten', correct: true },
    { text: 'Container', correct: false },
    { text: 'Schüttgut', correct: false },
  ],
}

describe('Typliste', () => {
  it('stimmt mit VIDEO_ERLAUBT im Kern überein (wenn der Kern-Ordner daneben liegt)', () => {
    const pfad = resolve(__dirname, '../../../Werkzeugkiste/seite.py')
    if (!existsSync(pfad)) return
    const quelle = readFileSync(pfad, 'utf8')
    const roh = /VIDEO_ERLAUBT = \(([\s\S]*?)\)/.exec(quelle)?.[1] ?? ''
    const kern = [...roh.matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).sort()
    expect(kern.length).toBe(8)
    expect([...VIDEO_TYPEN].sort()).toEqual(kern)
  })

  it('jede Art hat einen bekannten Typ, der Katalog zeigt alle außer single_choice', () => {
    for (const a of VIDEO_ARTEN) expect(TYP_NAMEN[a.typ]).toBeTruthy()
    expect(VIDEO_ARTEN).toHaveLength(8)
    expect(VIDEO_KATALOG).not.toContain('single_choice')
    expect(VIDEO_KATALOG).toHaveLength(7)
  })
})

describe('Art einer Frage', () => {
  it('ohne Typ und single_choice gelten als Auswahlfrage (Bestand)', () => {
    expect(videoArt({ question: 'x', answers: [] } as unknown as Block)).toBe('auswahl')
    expect(videoArt({ type: 'single_choice' } as Block)).toBe('auswahl')
  })

  it('mehrere richtig: ausdrücklich oder durch zwei Markierungen (wie der Kern)', () => {
    expect(videoArt({ type: 'multiple_choice', mehrfach: true, answers: [] } as Block)).toBe('auswahl_mehrere')
    const zwei = { ...eigeneAuswahl, answers: [{ text: 'a', correct: true }, { text: 'b', correct: true }] }
    expect(istMehrfach(zwei)).toBe(true)
    expect(videoArt(zwei)).toBe('auswahl_mehrere')
  })

  it('unbekannte Typen ergeben null', () => {
    expect(videoArt({ type: 'memory_game' } as Block)).toBeNull()
  })
})

describe('Neue Fragen', () => {
  it('starten mit Beispielinhalt und Zeitpunkt', () => {
    const f = neueVideoFrage('reihenfolge', 95)
    expect(f.time).toBe(95)
    expect(f.type).toBe('reihenfolge')
    expect(istVideoBeispiel(f)).toBe(true)
  })

  it('„mehrere richtig“ hat ein stimmiges Beispiel mit zwei richtigen Antworten', () => {
    const f = neueVideoFrage('auswahl_mehrere')
    expect(f.mehrfach).toBe(true)
    expect((f.answers as Block[]).filter((a) => a.correct).length).toBe(2)
  })

  it('die Startfrage eines neuen Video-Blocks gilt als Beispiel', () => {
    const start = (beispielBlock('interactive_video').questions as Block[])[0]
    expect(istVideoBeispiel(start)).toBe(true)
  })
})

describe('Typ wechseln', () => {
  it('behält Zeitpunkt und Fragetext beim Wechsel zwischen Familien und nennt, was verloren geht', () => {
    const { frage, verloren } = wechsleVideoFrage(eigeneAuswahl, 'reihenfolge')
    expect(frage.time).toBe(80)
    expect(frage.type).toBe('reihenfolge')
    expect(frage.description).toBe('Was transportiert der Lkw?')
    expect(verloren).toEqual(['3 Antworten'])
  })

  it('behält den Text auch als Rechenaufgabe und offene Frage', () => {
    expect(wechsleVideoFrage(eigeneAuswahl, 'calculation_exercise').frage.task).toBe('Was transportiert der Lkw?')
    const offen = wechsleVideoFrage(eigeneAuswahl, 'freitext').frage
    expect(offen.question).toBe('Was transportiert der Lkw?')
    expect(leitText(offen)).toBe('Was transportiert der Lkw?')
  })

  it('eine richtig → mehrere richtig verliert nichts', () => {
    const { frage, verloren } = wechsleVideoFrage(eigeneAuswahl, 'auswahl_mehrere')
    expect(verloren).toEqual([])
    expect(frage.mehrfach).toBe(true)
    expect(frage.answers).toEqual(eigeneAuswahl.answers)
  })

  it('mehrere richtig → eine richtig behält nur die erste Markierung und fragt nach', () => {
    const zwei = { ...eigeneAuswahl, mehrfach: true, answers: [{ text: 'a', correct: true }, { text: 'b', correct: true }] }
    const { frage, verloren } = wechsleVideoFrage(zwei, 'auswahl')
    expect(frage.mehrfach).toBeUndefined()
    expect((frage.answers as Block[]).map((a) => a.correct)).toEqual([true, false])
    expect(verloren).toHaveLength(1)
  })

  it('Auswahl → Richtig/Falsch nutzt PROJ-95 und behält den Zeitpunkt', () => {
    const { frage } = wechsleVideoFrage(eigeneAuswahl, 'true_false')
    expect(frage.type).toBe('true_false')
    expect(frage.time).toBe(80)
  })

  it('Beispielfragen wechseln ohne Rückfrage zum Beispiel des Ziels', () => {
    const { frage, verloren } = wechsleVideoFrage(neueVideoFrage('auswahl', 30), 'drag_drop')
    expect(verloren).toEqual([])
    expect(frage.time).toBe(30)
    expect(istVideoBeispiel(frage)).toBe(true)
  })

  it('gleiche Art ändert nichts', () => {
    expect(wechsleVideoFrage(eigeneAuswahl, 'auswahl').frage).toBe(eigeneAuswahl)
  })
})

describe('Hinweise und Bearbeiten in der Seite', () => {
  it('meldet Zeitpunkte, die nicht aufsteigen, und viele Fragen', () => {
    expect(videoHinweise([{ time: 60 }, { time: 30 }] as unknown as Block[])).toEqual(['Frage 2 liegt vor Frage 1 im Video.'])
    expect(videoHinweise([{ time: 10 }, { time: '' }, { time: 20 }] as unknown as Block[])).toEqual([])
    expect(videoHinweise(Array.from({ length: 11 }, (_, i) => ({ time: i })) as unknown as Block[])).toContain('Viele Fragen – das Video ggf. teilen.')
  })

  it('in der Seite nur, wenn alle Fragen Auswahlfragen mit einer richtigen Antwort sind', () => {
    expect(videoInSeite({ type: 'interactive_video', questions: [eigeneAuswahl] })).toBe(true)
    expect(videoInSeite({ type: 'interactive_video', questions: [eigeneAuswahl, neueVideoFrage('true_false')] })).toBe(false)
    expect(videoInSeite({ type: 'interactive_video', questions: [neueVideoFrage('auswahl_mehrere')] })).toBe(false)
  })
})
