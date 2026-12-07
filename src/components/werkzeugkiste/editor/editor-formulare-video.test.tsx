import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { VideoFormular } from './editor-formulare-video'
import { FORMULARE } from './editor-formulare'
import type { Block } from '@/lib/werkzeugkiste-editor'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)
Element.prototype.hasPointerCapture = () => false
Element.prototype.scrollIntoView = () => {}

const letzter = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls.at(-1)!

const video = (fragen: Block[]): Block => ({ type: 'interactive_video', url: 'https://example.org/v', questions: fragen })

const auswahl: Block = {
  time: 80,
  type: 'multiple_choice',
  question: 'Was transportiert der Lkw?',
  answers: [
    { text: 'Paletten', correct: true },
    { text: 'Container', correct: false },
  ],
}

function waehleTyp(nr: number, name: string) {
  fireEvent.click(screen.getByRole('combobox', { name: `Aufgabentyp von Frage ${nr}` }))
  fireEvent.click(screen.getByRole('option', { name }))
}

describe('Video mit Fragen (PROJ-128)', () => {
  it('ist das Formular für interactive_video', () => {
    expect(FORMULARE.interactive_video).toBe(VideoFormular)
  })

  it('zeigt Zeitpunkt, Typ und das Formular des Typs', () => {
    render(<VideoFormular block={video([auswahl])} onChange={vi.fn()} />)
    expect(screen.getByLabelText('Zeitpunkt')).toHaveValue('1:20')
    expect(screen.getByRole('combobox', { name: 'Aufgabentyp von Frage 1' })).toHaveTextContent('Auswahlfrage, eine richtig')
    expect(screen.getByRole('radio', { name: 'Antwort 1 ist richtig' })).toBeChecked()
  })

  it('Lückentext und offene Frage zeigen ihr eigenes Formular', () => {
    render(
      <VideoFormular
        block={video([
          { time: 10, type: 'fill_blanks', text: 'Der *Spediteur* plant.' },
          { time: 20, type: 'freitext', question: 'Warum?', solution: 'Darum.' },
        ])}
        onChange={vi.fn()}
      />,
    )
    expect(screen.getByRole('combobox', { name: 'Aufgabentyp von Frage 1' })).toHaveTextContent('Lückentext')
    expect(screen.getByRole('combobox', { name: 'Aufgabentyp von Frage 2' })).toHaveTextContent('Offene Frage')
    expect(screen.getByDisplayValue('Darum.')).toBeInTheDocument()
  })

  it('mehrere richtig: Häkchen statt Radioknopf, der Schalter bleibt gesetzt', () => {
    const onChange = vi.fn()
    render(<VideoFormular block={video([{ ...auswahl, mehrfach: true }])} onChange={onChange} />)
    const zweite = screen.getByRole('checkbox', { name: 'Antwort 2 ist richtig' })
    fireEvent.click(zweite)
    const [neu] = letzter(onChange)
    const f = (neu.questions as Block[])[0]
    expect(f.mehrfach).toBe(true)
    expect((f.answers as Block[]).map((a) => a.correct)).toEqual([true, true])
    expect(f.time).toBe(80)
  })

  it('Typwechsel mit Verlust fragt vorher nach; Zeitpunkt und Text bleiben', () => {
    const onChange = vi.fn()
    render(<VideoFormular block={video([auswahl])} onChange={onChange} />)
    waehleTyp(1, 'Reihenfolge')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('2 Antworten')
    fireEvent.click(screen.getByRole('button', { name: 'Wechseln' }))
    const f = (letzter(onChange)[0].questions as Block[])[0]
    expect(f).toMatchObject({ time: 80, type: 'reihenfolge', description: 'Was transportiert der Lkw?' })
  })

  it('Abbrechen lässt die Frage unverändert', () => {
    const onChange = vi.fn()
    render(<VideoFormular block={video([auswahl])} onChange={onChange} />)
    waehleTyp(1, 'Rechenaufgabe')
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('eine richtig → mehrere richtig wechselt ohne Rückfrage', () => {
    const onChange = vi.fn()
    render(<VideoFormular block={video([auswahl])} onChange={onChange} />)
    waehleTyp(1, 'Auswahlfrage, mehrere richtig')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((letzter(onChange)[0].questions as Block[])[0].mehrfach).toBe(true)
  })

  it('unbekannte Fragen bleiben stehen und werden als solche gezeigt', () => {
    render(<VideoFormular block={video([{ time: 5, type: 'memory_game', cards: [] }])} onChange={vi.fn()} />)
    expect(screen.getByText(/die Seite überspringt sie/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Aufgabentyp von Frage 1' })).toHaveTextContent('Unbekannte Frage (memory_game)')
  })

  it('zeigt den Hinweis, wenn Zeitpunkte nicht aufsteigen', () => {
    render(<VideoFormular block={video([auswahl, { ...auswahl, time: 30 }])} onChange={vi.fn()} />)
    expect(screen.getByText('Frage 2 liegt vor Frage 1 im Video.')).toBeInTheDocument()
  })

  it('„Frage hinzufügen“ öffnet den Katalog statt sofort eine Frage anzulegen', () => {
    const onChange = vi.fn()
    render(<VideoFormular block={video([auswahl])} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /Frage hinzufügen/ }))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('Zeitpunkt wandert beim Verschieben und Löschen mit (BUG-1)', () => {
    const q = (time: number, question: string): Block => ({ ...auswahl, time, question })
    function Host() {
      const [b, setB] = useState<Block>(video([q(10, 'Erste'), q(70, 'Zweite')]))
      return <VideoFormular block={b} onChange={(n) => setB(n)} />
    }
    render(<Host />)
    const zeiten = () => screen.getAllByLabelText('Zeitpunkt').map((e) => (e as HTMLInputElement).value)
    fireEvent.click(screen.getByRole('button', { name: 'Frage 2 nach oben' }))
    expect(zeiten()).toEqual(['1:10', '0:10'])
    fireEvent.click(screen.getByRole('button', { name: 'Frage 1 entfernen' }))
    expect(zeiten()).toEqual(['0:10'])
  })

  it('Tippen im Zeitfeld bleibt stehen, auch wenn der Text noch keine gültige Zeit ist', () => {
    function Host() {
      const [b, setB] = useState<Block>(video([auswahl]))
      return <VideoFormular block={b} onChange={(n) => setB(n)} />
    }
    render(<Host />)
    const feld = screen.getByLabelText('Zeitpunkt')
    fireEvent.change(feld, { target: { value: '2:' } })
    expect(feld).toHaveValue('2:')
    fireEvent.change(feld, { target: { value: '2:05' } })
    expect(feld).toHaveValue('2:05')
  })

  it('unbekannte Frage: Typwechsel fragt vorher nach (BUG-2)', () => {
    const onChange = vi.fn()
    render(<VideoFormular block={video([{ time: 5, type: 'memory_game', description: 'Paare', cards: [{ front: 'A', back: 'B' }] }])} onChange={onChange} />)
    waehleTyp(1, 'Reihenfolge')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Inhalt der unbekannten Frage (memory_game)')
    fireEvent.click(screen.getByRole('button', { name: 'Wechseln' }))
    expect((letzter(onChange)[0].questions as Block[])[0]).toMatchObject({ time: 5, type: 'reihenfolge', description: 'Paare' })
  })
})
