import type { Checkliste } from '../liste'

const WH = 'wahlhelfer'

/**
 * PROJ-123, Paket 3: „Freier Tag für Wahlhelfer/innen“ – nach der Leitlinie
 * „Umsetzung freie Tage für WahlhelferInnen“ (4.2.1). Ohne Varianten.
 * Die Rechenregeln (Wahlmontag, Beispiele, Schulung) sind kein Schritt und
 * bleiben im Original; hier stehen nur Kurzhinweise.
 */
export const wahlhelferFreierTag: Checkliste = {
  id: 'wahlhelfer-freier-tag',
  titel: 'Freier Tag für Wahlhelferinnen und Wahlhelfer',
  beschreibung: 'Du warst Wahlhelferin oder Wahlhelfer: Was gibst du ab, und wie kommst du zu deinem Ausgleich?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: WH,
      leitlinie: 'Umsetzung freie Tage für WahlhelferInnen',
      pruefsumme: '14bd5333c805',
      stand: '2025-03-12',
    },
  ],
  hinweise: [
    {
      id: 'wahlsonntag',
      art: 'info',
      text: 'Für den Wahlsonntag (9 Stunden) kannst du einen Tag als Freizeitausgleich nehmen, soweit der Dienstbetrieb sichergestellt ist. Die übrigen Stunden werden als Mehrarbeit abgerechnet. Nimmst du die 50,00 Euro zusätzlich für den Wahleinsatz entgegen, ist der zusätzliche Ausgleich abgegolten.',
      anker: { quelle: WH, text: 'Lehrkräfte können einen Tag als Freizeitausgleich nehmen, soweit der Dienstbetrieb sichergestellt ist' },
    },
    {
      id: 'uebertrag',
      art: 'info',
      text: 'An der Schule dürfen höchstens 3 Wahltage ins nächste Schuljahr mitgenommen werden. Hast du am Ende des Schuljahres mehr als 3 Wahltage auf dem Konto, werden diese als Plusstunden direkt auf dem Arbeitszeitkonto gutgeschrieben (1 Wahltag entspricht 9 Unterrichtsstunden).',
      anker: { quelle: WH, text: 'max. 3 Wahltage immer ins nächste Schuljahr mitgenommen werden dürfen' },
    },
    {
      id: 'rest-im-original',
      art: 'info',
      text: 'Wie der Ausgleich für den Wahlmontag oder weitere Wahltage berechnet wird, wie die Schulung gutgeschrieben wird und was beim Wegfall von Stunden gilt, steht im Original.',
      anker: { quelle: WH, text: 'Schulung für den Wahleinsatz' },
    },
  ],
  schritte: [
    {
      id: 'nachweis-abgeben',
      text: 'Den Nachweis über die Wahlteilnahme im Sekretariat abgeben',
      frist: 'zeitnah nach der Tätigkeit',
      anker: { quelle: WH, text: 'Nachweise über die Wahlteilnahme müssen zeitnah nach der durchgeführten Tätigkeit im Sekretariat abgegeben werden' },
    },
    {
      id: 'antrag-stellen',
      text: 'Den Antrag über das Sekretariat bei der Schulleitung stellen',
      anker: { quelle: WH, text: 'Der Antrag erfolgt über das Sekretariat bei der Schulleitung' },
    },
  ],
}
