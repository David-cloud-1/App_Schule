import type { Checkliste } from '../liste'

const KF = 'klassenfahrt'

const KLASSENFAHRT = ['klassenfahrt'] as const

/**
 * PROJ-123, Paket 4: „Klassenfahrt, Erasmus-Fahrt oder Auslandspraktikum
 * planen“ – nach der Leitlinie „Voraussetzungen Klassenfahrt, Erasmus,
 * Auslandspraktika“ (2.1, ohne Stand-Angabe).
 *
 * Gewichtung wie im Original: Zeiträume bei Klassen- und Erasmus-Fahrten
 * „sollen“ → Hinweis (info); bei Auslandspraktika „dürfen nicht“ → Warnung;
 * Mindestteilnahme „müssen … kann nicht stattfinden“ → Warnung.
 * Genehmigung durch die Schulleitung nennt die Leitlinie nur für
 * Klassenfahrten. Den Dienstreiseantrag nennt sie nicht; „weiter“ führt
 * trotzdem dorthin – Entscheidung der Spec (PROJ-123, Verknüpfungen). Die
 * Reisekosten stehen als Hinweis, die erstattungsfähigen Kosten nur in
 * „Reisekosten abrechnen“.
 * Schritt-Kennungen und Varianten werden nie umbenannt.
 */
export const klassenfahrtPlanen: Checkliste = {
  id: 'klassenfahrt-planen',
  titel: 'Klassenfahrt, Erasmus-Fahrt oder Auslandspraktikum planen',
  beschreibung: 'Vor der Fahrt: Wann darf sie stattfinden, und welche Listen brauchst du?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: KF,
      leitlinie: 'Voraussetzungen Klassenfahrt, Erasmus, Auslandspraktika',
      pruefsumme: '41a68d77bdf3',
      stand: null,
      ueberschriften: [
        'Zielsetzung',
        'Hinweise zur Organisation und Abrechnung von Klassenfahrten',
        'Erstattungsfähige Kosten',
        '1. Planung, Abstimmung und Teilnehmerlisten',
        '2. Klassenfahrten und Studienfahrten',
        'Zeitraum',
        'Mindestteilnahme',
        'Stundenabrechnung',
        '3. Erasmus-Fahrten',
        '4. Auslandspraktika (Standorte Barcelona, Bordeaux, Klaipėda)',
        'Blockplanung',
        'Individuelle Regelung',
      ],
    },
  ],
  variantenFrage: 'Was planst du?',
  varianten: [
    { id: 'klassenfahrt', label: 'Klassenfahrt oder Studienfahrt' },
    { id: 'erasmus', label: 'Erasmus-Fahrt' },
    { id: 'auslandspraktikum', label: 'Auslandspraktikum' },
  ],
  hinweise: [
    // Zeitraum
    {
      id: 'zeitraum-klassenfahrt',
      art: 'info',
      text: 'Klassen- und Studienfahrten sollen grundsätzlich nicht zwischen den Osterferien und Ende Juni stattfinden. In allen anderen Monaten des Schuljahres sind sie möglich.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Klassen- und Studienfahrten sollen grundsätzlich nicht im Zeitraum zwischen den Osterferien und Ende Juni stattfinden' },
    },
    {
      id: 'mindestteilnahme',
      art: 'warnung',
      text: 'Mindestens 80 % der Schülerinnen und Schüler einer Klasse müssen an der Klassenfahrt teilnehmen. Wird diese Quote nicht erreicht, kann die Fahrt nicht stattfinden.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Mindestens 80% der Schülerinnen und Schüler einer Klasse müssen an den Klassenfahrten teilnehmen' },
    },
    {
      id: 'zeitraum-erasmus',
      art: 'info',
      text: 'Erasmus-Fahrten sollen bevorzugt vor den Osterferien oder nach den Pfingstferien stattfinden.',
      varianten: ['erasmus'],
      anker: { quelle: KF, text: 'Erasmus-Fahrten sollen bevorzugt vor den Osterferien oder nach den Pfingstferien stattfinden' },
    },
    {
      id: 'erasmus-hoechstens-eine',
      art: 'warnung',
      text: 'Im Zeitraum zwischen den Osterferien und den Pfingstferien ist maximal eine Erasmus-Fahrt pro Schuljahr zulässig. Die Erasmus-Fahrten können sich jährlich abwechseln. Alle weiteren Erasmus-Fahrten sind außerhalb dieses Zeitraums durchzuführen.',
      varianten: ['erasmus'],
      anker: { quelle: KF, text: 'Im Zeitraum zwischen den Osterferien und den Pfingstferien ist maximal eine Erasmus-Fahrt pro Schuljahr zulässig' },
    },
    {
      id: 'zeitraum-praktikum',
      art: 'warnung',
      text: 'Auslandspraktika dürfen nicht zwischen den Osterferien und den Pfingstferien stattfinden.',
      varianten: ['auslandspraktikum'],
      anker: { quelle: KF, text: 'Auslandspraktika dürfen nicht im Zeitraum zwischen den Osterferien und den Pfingstferien stattfinden' },
    },
    {
      id: 'blockplanung',
      art: 'info',
      text: 'Die Praktika sind nach Möglichkeit so zu organisieren, dass jede betroffene Klasse durch die Abwesenheit ihrer Schülerinnen und Schüler nur innerhalb eines Unterrichtsblocks betroffen ist.',
      varianten: ['auslandspraktikum'],
      anker: { quelle: KF, text: 'Die Praktika sind nach Möglichkeit so zu organisieren' },
    },
    {
      id: 'ein-unterrichtsblock',
      art: 'warnung',
      text: 'Ein Praktikum darf sich für eine Schülerin oder einen Schüler nicht über mehrere Unterrichtsblöcke erstrecken.',
      varianten: ['auslandspraktikum'],
      anker: { quelle: KF, text: 'Ein Praktikum darf sich für eine Schülerin oder einen Schüler nicht über mehrere Unterrichtsblöcke erstrecken' },
    },
    {
      id: 'individuelle-regelung',
      art: 'info',
      text: 'Findet ein Praktikum außerhalb der regulären Unterrichts- oder Blockzeiten statt und dauert es höchstens fünf Unterrichtstage, können nach individueller Absprache einzelne Unterrichtstage entfallen. Dabei müssen die schulischen Anforderungen und die Leistungsbewertung gewährleistet bleiben. Den versäumten Stoff holen die Schülerinnen und Schüler selbstständig nach.',
      varianten: ['auslandspraktikum'],
      anker: { quelle: KF, text: 'können nach individueller Absprache einzelne Unterrichtstage entfallen' },
    },
    // Abrechnung
    {
      id: 'stundenabrechnung',
      art: 'info',
      text: 'Die Stunden einer Klassen- oder Studienfahrt werden im Rahmen der Mehrarbeit abgerechnet, in allen Monaten nach denselben Regeln.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Die stundenmäßige Abrechnung von Klassen- und Studienfahrten im Rahmen der Mehrarbeit' },
    },
    {
      id: 'belege',
      art: 'info',
      text: 'Für eine Erstattung müssen grundsätzlich die Originalbelege vorgelegt werden. Private Ausgaben der Lehrkraft werden nicht erstattet.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Für eine Erstattung müssen grundsätzlich die Originalbelege vorgelegt werden' },
    },
    {
      id: 'reisekosten',
      art: 'info',
      text: 'Nach der Fahrt stellst du den Antrag auf Erstattung der Reisekosten innerhalb von sechs Monaten über das Sekretariat. Dafür gibt es die Checkliste „Reisekosten abrechnen“.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'innerhalb von sechs Monaten nach der Reise über das Sekretariat gestellt werden' },
    },
  ],
  schritte: [
    {
      id: 'fruehzeitig-planen',
      text: 'Frühzeitig planen und den Termin mit den anderen Fahrten und Praktika abstimmen',
      anker: { quelle: KF, text: 'Alle Fahrten und Praktika sind frühzeitig zu planen und zeitlich aufeinander abzustimmen' },
    },
    {
      id: 'programm-bezug',
      text: 'Prüfen, ob der Bezug des Programms zur Klassenfahrt erkennbar ist',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Der Bezug des Programms zur Klassenfahrt muss erkennbar sein' },
    },
    {
      id: 'genehmigung-schulleitung',
      text: 'Die Klassenfahrt von der Schulleitung genehmigen lassen',
      zusatz: 'Die Genehmigung erfolgt grundsätzlich durch die Schulleitung.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Die Genehmigung der Klassenfahrt erfolgt grundsätzlich durch die Schulleitung' },
    },
    {
      id: 'teilnehmerliste-schulleitung',
      text: 'Der Schulleitung die vollständige Teilnehmerliste vorlegen',
      zusatz: 'Mit den Namen und Klassen der teilnehmenden Schülerinnen und Schüler.',
      frist: 'rechtzeitig vor der Durchführung',
      anker: { quelle: KF, text: 'Der Schulleitung sind rechtzeitig vor der Durchführung vollständige Teilnehmerlisten' },
    },
    {
      id: 'teilnehmerliste-sekretariat',
      text: 'Die Teilnehmerliste im Sekretariat hinterlegen',
      zusatz: 'Mit den Namen aller teilnehmenden Schülerinnen und Schüler und ihrer Klassenbezeichnung.',
      varianten: ['erasmus', 'auslandspraktikum'],
      anker: { quelle: KF, text: 'Teilnehmerlisten sind für alle mehrtägigen Klassen- und Studienfahrten, Erasmus-Fahrten sowie für sämtliche Auslandspraktika im Sekretariat zu hinterlegen' },
    },
    {
      id: 'teilnehmerliste-sekretariat-mehrtaegig',
      text: 'Bei einer mehrtägigen Fahrt die Teilnehmerliste im Sekretariat hinterlegen',
      zusatz: 'Mit den Namen aller teilnehmenden Schülerinnen und Schüler und ihrer Klassenbezeichnung.',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'Teilnehmerlisten sind für alle mehrtägigen Klassen- und Studienfahrten' },
    },
    {
      id: 'nichtteilnehmende-liste',
      text: 'Die Schülerinnen und Schüler, die nicht mitfahren, in einer gesonderten Liste aufführen',
      varianten: KLASSENFAHRT,
      anker: { quelle: KF, text: 'sind ebenfalls in einer gesonderten Liste aufzuführen' },
    },
    {
      id: 'aenderungen-melden',
      text: 'Änderungen an der Teilnehmerliste der Schulleitung zeitnah schriftlich mitteilen und im Ordner hinterlegen',
      zusatz: 'Nur, wenn sich etwas ändert.',
      anker: { quelle: KF, text: 'Änderungen der Teilnehmerlisten sind der Schulleitung zeitnah schriftlich mitzuteilen' },
    },
  ],
  weiter: { id: 'dienstreise-beantragen', label: 'Dienstreise beantragen' },
}
