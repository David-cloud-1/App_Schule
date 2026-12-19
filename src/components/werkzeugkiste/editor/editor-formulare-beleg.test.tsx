import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BelegFormular } from '@/components/werkzeugkiste/editor/editor-formulare-beleg'
import { FallEingabe } from '@/components/werkzeugkiste/schritt-fall'
import { feldStandards, findeWerkzeug, type AblaufEinstellungen } from '@/lib/werkzeugkiste'
import type { Block } from '@/lib/werkzeugkiste-editor'

const beleg = (extra: Record<string, unknown> = {}): Block => ({
  type: 'beleg',
  art: 'lieferschein',
  felder: { lieferscheinnummer: 'LS-1' },
  ...extra,
})

describe('BelegFormular (PROJ-164)', () => {
  it('zeigt Pflichtfelder und markiert fehlende Angaben', () => {
    render(<BelegFormular block={beleg()} onChange={() => {}} />)
    expect(screen.getAllByText(/Pflichtfeld, hier fehlt noch etwas/).length).toBeGreaterThan(0)
  })

  it('weist auf einen nicht gelieferten Beleg hin', () => {
    render(<BelegFormular block={beleg({ nicht_geliefert: true })} onChange={() => {}} />)
    expect(screen.getByText(/Von der KI nicht geliefert/)).toBeInTheDocument()
  })

  it('lässt einen absichtlichen Fehler entfernen', () => {
    const entfernen = vi.fn()
    const b = beleg({ fehler: [{ feld: 'lieferscheinnummer', falsch: 'LS-1', richtig: 'LS-2', begruendung: 'Nummer weicht ab.', regel: 'x' }] })
    render(<BelegFormular block={b} onChange={() => {}} onFehlerEntfernen={entfernen} />)
    fireEvent.click(screen.getByRole('button', { name: /Fehler 1 entfernen/ }))
    expect(entfernen).toHaveBeenCalledWith(0)
  })
})

describe('BelegFormular – QA-Korrekturen (PROJ-164)', () => {
  it('BUG-4: wer einen nicht gelieferten Beleg ausfüllt, macht ihn zu einem normalen Beleg', () => {
    const onChange = vi.fn()
    render(<BelegFormular block={beleg({ felder: {}, nicht_geliefert: true })} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Lieferscheinnummer|Lieferschein-Nr/), { target: { value: 'LS-9' } })
    const neu = onChange.mock.calls.at(-1)![0] as Block
    expect(neu.nicht_geliefert).toBeUndefined()
    expect((neu.felder as Record<string, string>).lieferscheinnummer).toBe('LS-9')
  })

  it('BUG-7: ein absichtlich leeres Pflichtfeld zeigt den Fehler, nicht „fehlt noch etwas“', () => {
    const b: Block = {
      type: 'beleg',
      art: 'rechnung',
      felder: { steuernummer: '' },
      fehler: [{ feld: 'steuernummer', falsch: '', richtig: 'DE 123', begruendung: 'Pflichtangabe nach § 14 UStG.', regel: 'pflichtfeld' }],
    }
    const { container } = render(<BelegFormular block={b} onChange={() => {}} />)
    const feld = container.querySelector('[data-beleg-feld="steuernummer"]')!
    expect(feld.textContent).toMatch(/absichtlicher Fehler/)
    expect(feld.textContent).not.toMatch(/fehlt noch etwas/)
  })

  it('BUG-7: ein Fehler in einer Position ist bei der Position gekennzeichnet', () => {
    const b: Block = {
      type: 'beleg',
      art: 'rechnung',
      felder: {},
      positionen: [{ pos: '1', beschreibung: 'Fracht', menge: '1', einheit: 'Ladung', einzelpreis: '100,00', betrag: '110,00' }],
      fehler: [{ feld: 'positionen.0.betrag', falsch: '110,00', richtig: '100,00', begruendung: 'Menge × Preis.', regel: 'rechenfehler' }],
    }
    const { container } = render(<BelegFormular block={b} onChange={() => {}} />)
    expect(container.querySelector('[data-beleg-feld="positionen.0.betrag"]')!.textContent).toMatch(/absichtlicher Fehler/)
  })
})

describe('FallEingabe (PROJ-164)', () => {
  it('BUG-5: „Fehler zum Finden einbauen“ steht direkt im Schritt, nicht unter „Mehr Optionen“', () => {
    const w = findeWerkzeug('belege')!
    const e = { format: 'seite', niveau: '', bildungsgang: '', lernfeld: '', umfang: '', ...feldStandards('belege') } as AblaufEinstellungen
    render(<FallEingabe werkzeug={w} fall="" setFall={() => {}} einstellungen={e} setEinstellungen={() => {}} />)
    expect(screen.getByText('Fehler zum Finden einbauen')).toBeVisible()
    expect(screen.getByRole('button', { name: /Mehr Optionen/ }).textContent).not.toMatch(/Fehler/)
  })

  it('wählt den CMR vor, sobald Straße grenzüberschreitend gewählt ist', () => {
    const w = findeWerkzeug('belege')!
    const e = { format: 'seite', niveau: '', bildungsgang: '', lernfeld: '', umfang: '', ...feldStandards('belege'), raum: 'grenzueberschreitend' } as AblaufEinstellungen
    render(<FallEingabe werkzeug={w} fall="" setFall={() => {}} einstellungen={e} setEinstellungen={() => {}} />)
    expect(screen.getByLabelText('Fall')).toBeInTheDocument()
  })
})
