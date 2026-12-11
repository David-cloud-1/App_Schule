import type { Checkliste } from '../liste'

const AV = 'vertretung'

/**
 * PROJ-123, Paket 1: „Vertretung abgeben“ (außerordentlich) – nach der
 * Leitlinie „außerordenliche Vertretungen Unterricht“ (4.2.1). Ohne Varianten.
 * Wohin das fertige Formular geht, sagt die Leitlinie nicht (offene Frage).
 */
export const vertretungAbgeben: Checkliste = {
  id: 'vertretung-abgeben',
  titel: 'Vertretung abgeben',
  beschreibung: 'Du willst einzelne Stunden an eine andere Lehrkraft abgeben: Was ist zu tun?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: AV,
      leitlinie: 'außerordenliche Vertretungen Unterricht',
      pruefsumme: '0952cf2f650e',
      stand: '2025-03-31',
    },
  ],
  hinweise: [
    {
      id: 'ueblicher-weg',
      art: 'info',
      text: 'Dieses Formular gilt für einzelne Stunden, die du über die üblichen Vertretungen (Krankheit, Fortbildung, Klassenfahrt) hinaus abgeben willst. Alle Abwesenheiten beantragst und dokumentierst du auf den bekannten Wegen.',
      anker: { quelle: AV, text: 'Alle Abwesenheiten einer Lehrkraft sind auf den bekannten Wegen zu beantragen und zu dokumentieren' },
    },
    {
      id: 'mehrarbeit',
      art: 'warnung',
      text: 'Die Stunden werden bei der vertretenden Person als Mehrarbeit abgerechnet. Du musst sie im Schuljahr wieder einbringen.',
      anker: { quelle: AV, text: 'Diese Stunden werden über die Mehrarbeit' },
    },
  ],
  schritte: [
    {
      id: 'absprache-schulleitung',
      text: 'Die Abgabe der Stunde mit der Schulleitung absprechen',
      anker: { quelle: AV, text: 'in Absprache mit der Schulleitung' },
    },
    {
      id: 'formular-ausfuellen',
      text: 'Das Formular der Leitlinie ausfüllen: Datum, Stunde, Klasse, vertretende Lehrkraft und Begründung',
      zusatz: 'Die Leitlinie sagt: Beantragen kannst du die Abgabe über dieses Formular.',
      anker: { quelle: AV, text: 'Ich möchte folgenden Vertretung beantragen' },
    },
    {
      id: 'formular-unterschreiben',
      text: 'Das Formular als Lehrkraft unterschreiben',
      anker: { quelle: AV, text: 'Unterschrift Lehrkraft' },
    },
    {
      id: 'genehmigung-abwarten',
      text: 'Die Genehmigung der Schulleitung abwarten',
      zusatz: 'Die Schulleitung unterschreibt auf dem Formular.',
      anker: { quelle: AV, text: 'Von der Schulleitung genehmigt' },
    },
    {
      id: 'stunden-einbringen',
      text: 'Die abgegebenen Stunden im Schuljahr in dem Fach bzw. der Klasse wieder einbringen',
      anker: { quelle: AV, text: 'während des Schuljahres in dem Fach/der Klasse wieder eingebracht werden' },
    },
  ],
}
