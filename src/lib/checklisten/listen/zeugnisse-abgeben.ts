import type { Checkliste } from '../liste'

const ZE = 'zeugnisse'
const AF = 'abschlussfeier'

/**
 * PROJ-123, Paket 5: „Zeugnisse abgeben“ – nach der Leitlinie
 * „Zeugniserstellung“ (4.2.4), dazu ein Hinweis aus „Zeugnisvergabe –
 * Abschlussfeier“, auf die das Original selbst verweist.
 *
 * Varianten: Nur Jahreszeugnis und Abschlusszeugnis ändern Schritte und
 * Hinweise. Reiseverkehr/Spedition unterscheidet das Original nur bei den
 * Bemerkungsnummern (Regelwerk, kein Haken); das Entlassungszeugnis nur bei
 * den Voraussetzungen (Regelwerk). Beides steht als Hinweis „steht im Original“.
 *
 * Abgabe (Gegenprüfung): Jahreszeugnisse spätestens drei Tage vor der Ausgabe
 * bei der im Original genannten Person; Abschlusszeugnisse eine Woche vor der
 * Abschlussfeier im Sekretariat (Leitlinie „Zeugnisvergabe – Abschlussfeier“).
 *
 * Die Leitlinie nennt für die Abgabe eine Person; die Liste nennt keine
 * (offene Frage: welche Funktion?). Schritt-Kennungen und Varianten werden nie
 * umbenannt.
 */
export const zeugnisseAbgeben: Checkliste = {
  id: 'zeugnisse-abgeben',
  titel: 'Zeugnisse abgeben',
  beschreibung: 'Zum Schuljahresende: Welche Unterlagen gibst du mit den Zeugnissen ab, und bis wann?',
  fuerWen: ['Klassenleitung'],
  quellen: [
    {
      schluessel: ZE,
      leitlinie: 'Zeugniserstellung',
      pruefsumme: '349a42d3a90f',
      stand: '2026-07-06',
    },
    {
      schluessel: AF,
      leitlinie: 'Zeugnisvergabe – Abschlussfeier',
      pruefsumme: '5d66511aa8d3',
      stand: '2026-06-15',
    },
  ],
  variantenFrage: 'Welche Zeugnisse gibst du ab?',
  varianten: [
    { id: 'jahreszeugnis', label: 'Jahreszeugnisse' },
    { id: 'abschlusszeugnis', label: 'Abschlusszeugnisse' },
  ],
  hinweise: [
    {
      id: 'zeugnisdatum-jahr',
      art: 'info',
      text: 'Das Zeugnisdatum ist immer der letzte Schultag der Klasse.',
      varianten: ['jahreszeugnis'],
      anker: { quelle: ZE, text: 'ist immer der letzte Schultag der Klasse' },
    },
    {
      id: 'zeugnisdatum-abschluss',
      art: 'info',
      text: 'Bei Abschlusszeugnissen ist das Zeugnisdatum der Tag der Abschlussfeier.',
      varianten: ['abschlusszeugnis'],
      anker: { quelle: ZE, text: 'bei Abschlusszeugnissen ist es der Tag der Abschlussfeier' },
    },
    {
      id: 'faecher-ohne-note',
      art: 'info',
      text: 'Wie du Fächer ohne Note einträgst (Befreiung, hohe Fehlzeiten, kein Leistungsnachweis, Unterrichtsausfall), steht im Original unter „Fächer ohne Note“.',
      anker: { quelle: ZE, text: 'Fächer ohne Note' },
    },
    {
      id: 'bemerkungen-nummern',
      art: 'info',
      text: 'Wer am Plusunterricht teilnimmt, bekommt beim Fach Religion oder Ethik keinen Eintrag. In Spedition haben Abiturienten grundsätzlich kein Religion, Ethik und Deutsch; diese Fächer erscheinen nicht im Zeugnis, du gibst dort nichts ein. Die Nummern der Bemerkungen (Plusunterricht, Klassensprecher) stehen im Original unter „Bemerkungen“.',
      anker: { quelle: ZE, text: 'Schüler/innen die am Plusunterricht teilnehmen' },
    },
    {
      id: 'unentschuldigt',
      art: 'warnung',
      text: 'Bei unentschuldigtem Fehlen darf in den Bemerkungen kein tadelloses Verhalten stehen.',
      varianten: ['jahreszeugnis'],
      anker: { quelle: ZE, text: 'Bei unentschuldigtem Fehlen darf kein tadelloses Verhalten in den Bemerkungen stehen' },
    },
    {
      id: 'abschluss-bemerkungen',
      art: 'warnung',
      text: 'Mögliche Bemerkungen sind: Klassensprecher, Plusunterricht, Urkunde, Mittlerer Bildungsabschluss, Mittelschulabschluss. Nicht erlaubt sind Bemerkungen über Verhalten, Mitarbeit oder Fehltage.',
      varianten: ['abschlusszeugnis'],
      anker: { quelle: ZE, text: 'Nicht erlaubt sind Bemerkungen über Verhalten/Mitarbeit oder Fehltage' },
    },
    {
      id: 'note-uebernahme',
      art: 'info',
      text: 'Übernimmst du eine Note aus einer anderen Stufe (z. B. Reiseverkehr: BGP-Note aus Stufe 10), wählst du das in der Spalte „Zusatz“ aus.',
      varianten: ['abschlusszeugnis'],
      anker: { quelle: ZE, text: 'Bei Übernahme der Note aus einer anderen Jahrgangsstufe' },
    },
    {
      id: 'abschluss-regeln',
      art: 'info',
      text: 'Die Voraussetzungen für Entlassungszeugnis, Mittleren Bildungsabschluss, Hauptschulabschluss (auf Antrag) und Urkunde und was du dafür eingibst, stehen im Original unter „Abschlusszeugnisse“.',
      varianten: ['abschlusszeugnis'],
      anker: { quelle: ZE, text: 'Entlassungszeugnis Voraussetzung' },
    },
    {
      id: 'abschlussfeier',
      art: 'info',
      text: 'Was du vor der Abschlussfeier noch meldest, steht in „Abschlussfeier vorbereiten“.',
      varianten: ['abschlusszeugnis'],
      anker: { quelle: ZE, text: 'Für die Zeugnisverleihung bei der Abschlussfeier bitte zusätzlich' },
    },
  ],
  schritte: [
    // Nur Jahreszeugnisse
    {
      id: 'bemerkungen-mitarbeit-verhalten',
      text: 'Bemerkungen über Mitarbeit und Verhalten eintragen',
      varianten: ['jahreszeugnis'],
      anker: { quelle: ZE, text: 'Bemerkungen zusätzlich über Mitarbeit und Verhalten' },
    },
    {
      id: 'fehlzeiten-ermitteln',
      text: 'Die Fehlzeiten ermitteln',
      zusatz:
        'Fehltage addieren. Sonstige Fehlzeiten (früher gehen, später kommen) in Stunden und Minuten addieren und die Minuten durch 45 teilen. Mehr als 4,0 Unterrichtsstunden zählen als ganzer Fehltag.',
      varianten: ['jahreszeugnis'],
      anker: { quelle: ZE, text: 'Fehltage addieren' },
    },
    // Alle Zeugnisse
    {
      id: 'zeugnisse-unterschrieben',
      text: 'Die unterschriebenen Zeugnisse bereitlegen',
      anker: { quelle: ZE, text: 'unterschriebene Zeugnisse' },
    },
    {
      id: 'notenblaetter',
      text: 'Die Notenblätter mit Fehlzeiten, Bemerkungen und Unterschrift bereitlegen',
      anker: { quelle: ZE, text: 'Notenblätter (mit Fehlzeiten, Bemerkungen und Unterschrift)' },
    },
    {
      id: 'kontrollblatt',
      text: 'Das Blatt „Kontrolle der Zeugnisse“ bereitlegen',
      anker: { quelle: ZE, text: 'Blatt „Kontrolle der Zeugnisse“' },
    },
    {
      id: 'zeugnisse-abgeben',
      text: 'Die Zeugnisse mit diesen Unterlagen abgeben',
      zusatz: 'Bei wem, steht im Original unter „1. Zeugnisabgabe“.',
      frist: 'spätestens drei Tage vor der Ausgabe an die Schülerinnen und Schüler',
      varianten: ['jahreszeugnis'],
      anker: { quelle: ZE, text: 'Termin spätestens drei Tage vor Ausgabe an die Schüler/innen' },
    },
    {
      id: 'zeugnisse-abgeben-sekretariat',
      text: 'Die Zeugnisse mit diesen Unterlagen im Sekretariat abgeben',
      zusatz: 'Sie werden dort noch gesiegelt und unterschrieben.',
      frist: 'eine Woche vor der Abschlussfeier',
      varianten: ['abschlusszeugnis'],
      anker: { quelle: AF, text: 'Klassenleitungen geben die Zeugnisse im Sekretariat ab' },
    },
    {
      id: 'kopie-schuelerbogen',
      text: 'Eine gesiegelte Kopie des Zeugnisses im Schülerbogen ablegen',
      anker: { quelle: ZE, text: 'Gesiegelte Zeugniskopie im Schülerbogen ablegen' },
    },
  ],
  weiter: { id: 'abschlussfeier-vorbereiten', label: 'Abschlussfeier vorbereiten' },
  bemerkung: 'Zusammengestellt aus „Zeugniserstellung“ und „Zeugnisvergabe – Abschlussfeier“.',
}
