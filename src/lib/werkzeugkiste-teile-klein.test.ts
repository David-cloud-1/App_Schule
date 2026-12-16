import { describe, expect, it } from 'vitest'
import { kleineTeileAnhaengen, TEIL_ZEICHEN_KLEIN } from '@/lib/werkzeugkiste-teile-klein'
import { legeTeileAn } from '@/lib/werkzeugkiste-teile-server'

const abschnitte = (nummern: number[], zeichen: number) => ({ auswahl: { seiten: '', abschnitte: nummern }, zeichen })

describe('kleineTeileAnhaengen (PROJ-69)', () => {
  it('hängt einen Teil aus reinen Überschriften an den nächsten Teil (Fall aus der Praxis)', () => {
    const teile = kleineTeileAnhaengen([abschnitte([1, 2], 105), abschnitte([3], 22_517), abschnitte([4], 15_404)])
    expect(teile).toEqual([abschnitte([1, 2, 3], 22_622), abschnitte([4], 15_404)])
  })

  it('hängt einen zu kleinen letzten Teil an den vorigen', () => {
    const teile = kleineTeileAnhaengen([abschnitte([1], 9000), abschnitte([2], 9000), abschnitte([3], 50)])
    expect(teile.map((t) => t.auswahl.abschnitte)).toEqual([[1], [2, 3]])
  })

  it('lässt ausreichend große Teile unverändert', () => {
    const teile = [abschnitte([1], TEIL_ZEICHEN_KLEIN), abschnitte([2], 9000)]
    expect(kleineTeileAnhaengen(teile)).toEqual(teile)
  })

  it('verbindet Seiten und behält den Vorspann', () => {
    const seiten = kleineTeileAnhaengen([
      { auswahl: { seiten: '1', abschnitte: [] }, zeichen: 80 },
      { auswahl: { seiten: '2-9', abschnitte: [] }, zeichen: 20_000 },
    ])
    expect(seiten).toEqual([{ auswahl: { seiten: '1,2-9', abschnitte: [] }, zeichen: 20_080 }])
    const vorspann = kleineTeileAnhaengen([
      { auswahl: { seiten: '', abschnitte: [], vorspann: true }, zeichen: 60 },
      abschnitte([1], 20_000),
    ])
    expect(vorspann[0].auswahl).toEqual({ seiten: '', abschnitte: [1], vorspann: true })
  })

  it('verbindet nie mit einem Ausschnitt eines zerlegten Abschnitts', () => {
    const ausschnitt = (von: number, bis: number) => ({
      auswahl: { seiten: '', abschnitte: [3], ausschnitt: { von, bis } },
      zeichen: bis - von,
    })
    // davor nichts Passendes: der kleine Teil bleibt (der Kern deckt diesen Fall selbst ab)
    const teile = [abschnitte([1, 2], 100), ausschnitt(0, 8000), ausschnitt(8000, 16_000)]
    expect(kleineTeileAnhaengen(teile)).toEqual(teile)
    // davor ein normaler Teil: der kleine Teil kommt dorthin
    const mitVorigem = kleineTeileAnhaengen([abschnitte([1], 5000), abschnitte([2], 100), ausschnitt(0, 8000)])
    expect(mitVorigem.map((t) => t.auswahl.abschnitte)).toEqual([[1, 2], [3]])
  })

  it('legeTeileAn nummeriert nach dem Anhängen lückenlos', () => {
    const r = legeTeileAn([abschnitte([1, 2], 105), abschnitte([3], 22_517), abschnitte([4], 15_404)], [], 22_000)
    expect(r.teile.map((t) => [t.nr, t.auswahl.abschnitte, t.zeichen])).toEqual([
      [1, [1, 2, 3], 22_622],
      [2, [4], 15_404],
    ])
  })
})
