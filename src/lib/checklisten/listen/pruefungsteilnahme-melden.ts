import type { Checkliste } from '../liste'

const PW = 'pruefungen'

/**
 * PROJ-123, Paket 3: „Teilnahme am Prüfungswesen melden“ – nach der Leitlinie
 * „Verfahren externe Prüfungen – Prüfungsausschüsse“ (4.2.1, Stand 2021).
 * Ohne Varianten. Das Beispiel mit Namen im Original steht nicht in der Liste.
 * Die Frist übernimmt den Wortlaut „max. 2 Wochen im Vorfeld“ (offene Frage:
 * gemeint ist wohl „spätestens zwei Wochen vorher“).
 */
export const pruefungsteilnahmeMelden: Checkliste = {
  id: 'pruefungsteilnahme-melden',
  titel: 'Teilnahme am Prüfungswesen melden',
  beschreibung: 'Du nimmst an externen Prüfungen teil: Was sprichst du ab, und was gibst du der Schulleitung?',
  fuerWen: ['Fachbetreuung', 'Lehrkraft'],
  quellen: [
    {
      schluessel: PW,
      leitlinie: 'Verfahren externe Prüfungen – Prüfungsausschüsse',
      pruefsumme: '7506708faa00',
      stand: '2021-12-08',
    },
  ],
  hinweise: [
    {
      id: 'hoechstzahl',
      art: 'info',
      text: 'Je nach Zahl der Prüflinge und der Ausschüsse pro Tag nehmen höchstens 1–2 Lehrkräfte am Prüfungswesen teil, an der mündlichen Prüfung höchstens 1 Lehrkraft pro Ausschuss und Tag. Lehrkräfte, die keinen Unterricht haben, können jederzeit teilnehmen.',
      anker: { quelle: PW, text: 'nehmen max. 1-2 Lehrkräfte am Prüfungswesen teil' },
    },
    {
      id: 'keine-minusstunden',
      art: 'info',
      text: 'Stunden, die wegen Prüfungssituationen ausfallen, werden nicht als Minusstunden abgerechnet.',
      anker: { quelle: PW, text: 'werden nicht als Minusstunden abgerechnet' },
    },
    {
      id: 'schulleitung-entscheidet',
      art: 'info',
      text: 'Die Schulleitung entscheidet über die Prüfungsteilnahme der Lehrkraft.',
      anker: { quelle: PW, text: 'Die Schulleitung entscheidet über die Prüfungsteilnahme' },
    },
  ],
  schritte: [
    {
      id: 'vertretungen-absprechen',
      text: 'Die Vertretungen vorher mit den Kolleginnen und Kollegen absprechen',
      anker: { quelle: PW, text: 'Vertretungen vorher mit den Kollegen*innen absprechen' },
    },
    {
      id: 'vertretungsplanung-mitteilen',
      text: 'Den Vertretungsplanerinnen und Vertretungsplanern die Vertretungen mitteilen',
      anker: { quelle: PW, text: 'den Vertretungsplaner*innen mitteilen' },
    },
    {
      id: 'mehrere-lehrkraefte-absprechen',
      text: 'Wenn mehrere Lehrkräfte teilnehmen sollen: die Teilnahme mit der Schulleitung absprechen',
      zusatz: 'Trifft das nicht zu, hake den Schritt einfach ab.',
      anker: { quelle: PW, text: 'individuelle Teilnahme mehrerer Lehrkräfte mit der Schulleitung absprechen' },
    },
    {
      id: 'liste-abgeben',
      text: 'Die Liste der teilnehmenden Lehrkräfte (Fachbereich) bei der Schulleitung abgeben: mit Wann, Wohin, Wer und Ausfall',
      frist: 'frühzeitig (max. 2 Wochen im Vorfeld)',
      anker: { quelle: PW, text: 'Die Listen über die Teilnahme sind frühzeitig einzureichen' },
    },
  ],
}
