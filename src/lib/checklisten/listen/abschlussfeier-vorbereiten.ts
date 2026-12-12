import type { Checkliste } from '../liste'

const AF = 'abschlussfeier'
const ZE = 'zeugnisse'

/**
 * PROJ-123, Paket 5: „Abschlussfeier vorbereiten“ – nach der Leitlinie
 * „Zeugnisvergabe – Abschlussfeier“ (4.2.1). Ohne Varianten.
 * Der Ablaufplan der Feier ist im Original eine Tabelle mit Namen; er ist
 * kein Haken und steht nur als Hinweis (ohne Namen).
 * „(ohne Sport)“ beim Schnitt steht in „Zeugniserstellung“ (zweite Quelle,
 * Hinweis `urkunde-ohne-sport`). Schritt-Kennungen werden nie umbenannt.
 */
export const abschlussfeierVorbereiten: Checkliste = {
  id: 'abschlussfeier-vorbereiten',
  titel: 'Abschlussfeier vorbereiten',
  beschreibung: 'Zwei Wochen und eine Woche vor der Feier: Was meldest du dem Sekretariat, und was gibst du ab?',
  fuerWen: ['Klassenleitung'],
  bemerkung: 'Zusammengestellt aus „Zeugnisvergabe – Abschlussfeier“ und „Zeugniserstellung“.',
  quellen: [
    {
      schluessel: AF,
      leitlinie: 'Zeugnisvergabe – Abschlussfeier',
      pruefsumme: '5d66511aa8d3',
      stand: '2026-06-15',
    },
    {
      schluessel: ZE,
      leitlinie: 'Zeugniserstellung',
      pruefsumme: '349a42d3a90f',
      stand: '2026-07-06',
    },
  ],
  hinweise: [
    {
      id: 'urkunde-ohne-sport',
      art: 'info',
      text: 'Für die Urkunde zählt der Notendurchschnitt im Abschlusszeugnis ohne Sport.',
      anker: { quelle: ZE, text: 'Notendurchschnitt im Abschlusszeugnis von min. 1,5 (ohne Sport)' },
    },
    {
      id: 'ablaufplan',
      art: 'info',
      text: 'Den Ablauf der Feier findest du im Original unter „Ablauf Abschlussfeier“. Laut Ablaufplan verteilen die Klassenlehrkräfte die Zeugnisse in der Mensa, und beim Aufräumen unterstützen die Lehrkräfte.',
      anker: { quelle: AF, text: 'Ablauf Abschlussfeier' },
    },
  ],
  schritte: [
    // Zwei Wochen vorher
    {
      id: 'urkunden-melden',
      text: 'Namen und Notendurchschnitt der Schülerinnen und Schüler mit Urkunde per Mail an das Sekretariat schicken',
      zusatz: 'Gemeint sind die Schülerinnen und Schüler mit einem Schnitt von 1,5 und besser (ohne Sport).',
      frist: 'zwei Wochen vor der Abschlussfeier',
      anker: { quelle: AF, text: 'Klassenleitungen schicken die Namen und den Notendurchschnitt' },
    },
    {
      id: 'lieder-erfragen',
      text: 'Bei diesen Schülerinnen und Schülern das gewünschte Lied erfragen',
      zusatz: 'Es wird gespielt, wenn sie ihr Zeugnis auf der Bühne abholen.',
      frist: 'zwei Wochen vor der Abschlussfeier',
      anker: { quelle: AF, text: 'Klassenleitungen erfragen bei diesen Schüler*innen das gewünschte Lied' },
    },
    // Eine Woche vorher
    {
      id: 'lieder-melden',
      text: 'Die Liedwünsche per Mail an das Sekretariat schicken',
      frist: 'eine Woche vor der Abschlussfeier',
      anker: { quelle: AF, text: 'Klassenleitungen schicken die Liederwünsche per Mail an das Sekretariat' },
    },
    {
      id: 'zeugnisse-abgeben',
      text: 'Die Zeugnisse im Sekretariat abgeben',
      zusatz: 'Sie müssen noch gesiegelt und unterschrieben werden.',
      frist: 'eine Woche vor der Abschlussfeier',
      anker: { quelle: AF, text: 'Klassenleitungen geben die Zeugnisse im Sekretariat ab' },
    },
  ],
}
