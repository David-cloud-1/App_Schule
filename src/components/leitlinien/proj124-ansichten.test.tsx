import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { NotfallAnsicht } from './notfall-ansicht'
import { WeitergabeHilfe } from './weitergabe-hilfe'
import { leitlinieDetail } from '@/lib/leitlinien/server'

// Radix-Auswahlfelder lassen sich in jsdom nicht öffnen; hier genügt ein einfaches Auswahlfeld mit denselben Einträgen
vi.mock('@/components/ui/select', () => ({
  Select: ({ value, onValueChange, children }: { value?: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="2. Was?" value={value ?? ''} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">Bitte wählen</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}))

const waehle = (name: string) => {
  const feld = screen.getByRole('combobox', { name: '2. Was?' })
  const option = Array.from(feld.querySelectorAll('option')).find((o) => o.textContent === name || (name.startsWith('/') && false))
  fireEvent.change(feld, { target: { value: option!.getAttribute('value') } })
}

describe('Notfall-Ansicht (PROJ-124)', () => {
  const d = leitlinieDetail('erste-hilfe-im-unterricht')!
  it('zeigt die drei Nummern als Telefonlinks mit verständlichem Namen und die Schritte als Liste', () => {
    render(<NotfallAnsicht inhalt={d.notfall!} stand={d.stand} geaendert={false} slug={d.slug} />)
    expect(screen.getByRole('link', { name: 'Notruf 112 anrufen' })).toHaveAttribute('href', 'tel:112')
    expect(screen.getByRole('link', { name: /Sekretariat anrufen/ })).toHaveAttribute('href', 'tel:089233 32601'.replace(' ', ''))
    expect(screen.getByRole('link', { name: /Technische Hausverwaltung anrufen/ })).toHaveAttribute('href', 'tel:015257946576')
    const listen = screen.getAllByRole('list')
    expect(listen[0].querySelectorAll('li')).toHaveLength(7)
    expect(screen.getByRole('link', { name: /Schwere chronische Erkrankung erfassen/ })).toHaveAttribute(
      'href',
      '/admin/leitlinien/erste-hilfe-im-unterricht/checkliste/chronische-erkrankung-melden',
    )
    // keine Haken, keine Eingaben
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
  it('weist bei geändertem Text auf das Original hin', () => {
    render(<NotfallAnsicht inhalt={d.notfall!} stand={d.stand} geaendert slug={d.slug} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Bitte im Original prüfen')
  })
})

describe('Entscheidungshilfe (PROJ-124)', () => {
  it('Fehltage an den Betrieb: Pflicht mit Fundstelle und Sprung zum Original', () => {
    const zumOriginal = vi.fn()
    render(<WeitergabeHilfe onZumOriginal={zumOriginal} />)
    waehle('Fehltage')
    expect(screen.getByText('Pflicht: baldmöglichst informieren')).toBeInTheDocument()
    expect(screen.getByText(/BSO § 25/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stelle im Originaltext zeigen' }))
    expect(zumOriginal).toHaveBeenCalledWith('Fehltage')
  })

  it('Noten: erst nach der Wahl des Wegs steht eine Antwort da', () => {
    render(<WeitergabeHilfe onZumOriginal={() => {}} />)
    waehle('Noten')
    expect(screen.getByText('Wähle noch, auf welchem Weg.')).toBeInTheDocument()
    expect(screen.queryByText(/Nur mit vorheriger schriftlicher Einwilligung/)).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: 'Telefonisch' }))
    expect(screen.getByText('Nur mit vorheriger schriftlicher Einwilligung')).toBeInTheDocument()
  })

  it('Erziehungsberechtigte: Noten sind nicht geregelt, nichts wird erfunden', () => {
    render(<WeitergabeHilfe onZumOriginal={() => {}} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Erziehungsberechtigte' }))
    waehle('Etwas anderes (z. B. Noten)')
    expect(screen.getByText(/In der Leitlinie nicht geregelt, bitte Schulleitung fragen/)).toBeInTheDocument()
  })

  it('Wechsel des Empfängers setzt die Auswahl zurück', () => {
    render(<WeitergabeHilfe onZumOriginal={() => {}} />)
    waehle('Fehltage')
    fireEvent.click(screen.getByRole('radio', { name: 'Jemand anderes' }))
    expect(screen.queryByText('Pflicht: baldmöglichst informieren')).toBeNull()
  })
})
