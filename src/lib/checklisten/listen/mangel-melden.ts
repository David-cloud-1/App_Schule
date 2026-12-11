import type { Checkliste } from '../liste'

const MT = 'thv'

/**
 * PROJ-123, Paket 1: „Mangel an die Hausverwaltung melden“ – nach der
 * Leitlinie „Meldung Mängel THV“ (4.2.1). Ohne Varianten. Der Kontakt steht
 * nur im Original (PDF), nicht in der App.
 */
export const mangelMelden: Checkliste = {
  id: 'mangel-melden',
  titel: 'Mangel an die Hausverwaltung melden',
  beschreibung: 'Etwas ist verschmutzt oder kaputt: Was schickst du der Technischen Hausverwaltung?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: MT,
      leitlinie: 'Meldung Mängel THV',
      pruefsumme: 'ba71b8ad84a4',
      stand: '2025-09-22',
    },
  ],
  hinweise: [
    {
      id: 'welche-maengel',
      art: 'info',
      text: 'Direkt melden kannst du Reinigungsmängel im Schulgebäude (Verschmutzung von Toiletten, Waschbecken, Tafeln und Mobiliar), Störungen der elektrischen Anlagen (Steckdosen, Lampen) und defekte Bauelemente (Fenster, Türen, Mobiliar, Jalousien, Vorhänge, Mülleimer).',
      anker: { quelle: MT, text: 'Folgende Mängel können direkt an die Technische Hausverwaltung gemeldet werden' },
    },
    {
      id: 'abend-beleger',
      art: 'info',
      text: 'Die Technische Hausverwaltung leitet die Meldung auch an die Abend- und Fremdbeleger weiter, damit die Verursacher darauf hingewiesen werden.',
      anker: { quelle: MT, text: 'Abend- und Fremdbeleger' },
    },
  ],
  schritte: [
    {
      id: 'foto-machen',
      text: 'Ein Foto vom Mangel machen',
      anker: { quelle: MT, text: 'Foto machen' },
    },
    {
      id: 'mail-schicken',
      text: 'Eine Mail an die Technische Hausverwaltung schicken: mit Raum, dem Datum, an dem der Mangel entstanden ist, und dem Foto',
      zusatz: 'Den Kontakt der zuständigen Person findest du im Original (PDF).',
      anker: { quelle: MT, text: 'Mail an unsere Technische Hausverwaltung (THV) mit' },
    },
  ],
}
