import type { Checkliste } from '../liste'

const BP = 'praktikum'

/**
 * PROJ-123, Paket 3: „Betriebspraktikum für Lehrkräfte“ – nach der Leitlinie
 * „Betriebspraktikum für Lehrkräfte“ (4.2.1). Ohne Varianten. Die Liste führt
 * die Schritte der Lehrkraft; was das Sekretariat tut, steht als Hinweis.
 */
export const betriebspraktikumLehrkraefte: Checkliste = {
  id: 'betriebspraktikum-lehrkraefte',
  titel: 'Betriebspraktikum für Lehrkräfte',
  beschreibung: 'Du willst ein Betriebspraktikum machen: Wie bekommst du einen Platz, und was gibst du danach ab?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: BP,
      leitlinie: 'Betriebspraktikum für Lehrkräfte',
      pruefsumme: '43ec5e780c86',
      stand: '2025-04-08',
    },
  ],
  hinweise: [
    {
      id: 'kein-antrag',
      art: 'info',
      text: 'Vor dem Praktikum musst du keinen schriftlichen Antrag stellen.',
      anker: { quelle: BP, text: 'Es muss vor dem Praktikum kein schriftlicher Antrag gestellt werden' },
    },
    {
      id: 'sechs-plaetze',
      art: 'info',
      text: 'Das RBS stellt der Schule sechs Praktikumsplätze zur Verfügung.',
      anker: { quelle: BP, text: 'Es stehen vom RBS sechs Praktikumsplätze für die Schule zur Verfügung' },
    },
    {
      id: 'entlastung',
      art: 'info',
      text: 'Machst du das Praktikum ausschließlich in deiner unterrichtsfreien Zeit, bekommst du eine zeitliche Entlastung bei der Unterrichtsverpflichtung von einer Jahreswochenstunde.',
      anker: { quelle: BP, text: 'ausschließlich in der unterrichtsfreien Zeit der Lehrkraft abgeleistet' },
    },
  ],
  schritte: [
    {
      id: 'auf-abfrage-melden',
      text: 'Dich auf die Abfrage des Sekretariats melden',
      zusatz: 'Die ersten Meldungen bekommen die Zusagen.',
      anker: { quelle: BP, text: 'Das Sekretariat fragt per Mail ab, wer ein Praktikum ableisten will' },
    },
    {
      id: 'warteliste',
      text: 'Falls du keine Zusage bekommst: Du kannst dich auf die Warteliste setzen lassen',
      zusatz: 'Stellt das RBS weitere Plätze zur Verfügung, kann von der Warteliste aufgefüllt werden. Hast du eine Zusage, hake den Schritt einfach ab.',
      anker: { quelle: BP, text: 'sich auf eine Warteliste setzen zu lassen' },
    },
    {
      id: 'praktikum-machen',
      text: 'Das Praktikum machen: mindestens acht volle Arbeitstage, möglichst zusammenhängend',
      anker: { quelle: BP, text: 'mindestens acht volle Arbeitstage, die möglichst zusammenhängend abzuleisten sind' },
    },
    {
      id: 'bestaetigung-abgeben',
      text: 'Die Bestätigung des Betriebs im Sekretariat abgeben',
      zusatz: 'Einen schriftlichen Antrag vorher brauchst du nicht; die Bestätigung reicht.',
      frist: 'zeitnah nach dem Praktikum',
      anker: { quelle: BP, text: 'die Abgabe der Bestätigung durch den Betrieb im Anschluss an das Praktikum' },
    },
  ],
}
