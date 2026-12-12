import type { Checkliste } from '../liste'

const TZ = 'teilzeit'

/**
 * PROJ-123, Paket 3: „Teilzeitantrag stellen“ – nach der Leitlinie „Lehrkräfte –
 * Anträge und Stundenmeldungen“ (4.1.3), Fassung Januar 2026 (E2: die Fassung
 * von 2025 ist überholt und kommt nicht vor). Ohne Varianten.
 * Der Link zum Antrag steht nur im Original, nicht in der Liste.
 */
export const teilzeitantragStellen: Checkliste = {
  id: 'teilzeitantrag-stellen',
  titel: 'Teilzeitantrag stellen',
  beschreibung: 'Der Antrag läuft digital: Wo füllst du ihn aus, und wie schickst du ihn ab?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: TZ,
      leitlinie: 'Lehrkräfte - Anträge und Stundenmeldungen',
      pruefsumme: 'e7003e1ef9a0',
      stand: '2026-01-26',
    },
  ],
  hinweise: [
    {
      id: 'digitaler-antrag',
      art: 'info',
      text: 'Das Sekretariat schickt den Teilzeitantrag digital an alle Lehrkräfte. Du bearbeitest und schickst ihn über das Verwaltungssystem ab.',
      anker: { quelle: TZ, text: 'Teilzeitanträge werden an alle Lehrkräfte über das Sekretariat digital versendet' },
    },
    {
      id: 'keine-unterschrift',
      art: 'info',
      text: 'Eine Unterschrift ist nicht erforderlich. Die Absendung vom Verwaltungsrechner per E-Mail gilt als deine Unterschrift.',
      anker: { quelle: TZ, text: 'Eine Unterschrift ist nicht erforderlich' },
    },
    {
      id: 'weg-des-antrags',
      art: 'info',
      text: 'Die Schulleitung kontrolliert, ob der Antrag korrekt ausgefüllt ist, und genehmigt ihn, indem sie ihn an die Geschäftsleitung weiterleitet. Dort wird er weiterbearbeitet.',
      anker: { quelle: TZ, text: 'Die Schulleitung kontrolliert, ob der Antrag korrekt ausgefüllt ist' },
    },
    {
      id: 'anpassung-oktober',
      art: 'info',
      text: 'Dieses Verfahren ist eine Vorgabe des Referates. Nach dem 20. Oktober wird der Antrag im Rahmen der Stundenmeldung auf Grundlage der Statistik noch einmal angepasst.',
      anker: { quelle: TZ, text: 'Nach dem 20. Oktober wird der Antrag' },
    },
    {
      id: 'freie-unterrichtstage',
      art: 'info',
      text: 'Wie viele Unterrichtstage zu deinen bezahlten Stunden gehören, steht im Original unter „Freie Unterrichtstage“ (siehe auch Leitlinie 5.1.2 Einsatzplanung der Lehrkräfte). Einen Anspruch auf einen bestimmten freien Tag hast du nicht; Wünsche kannst du auf dem Wunschzettel für den Stundenplan nach den Osterferien äußern.',
      anker: { quelle: TZ, text: 'Der Wunsch nach bestimmten unterrichtsfreien Tagen kann auf dem Wunschzettel' },
    },
  ],
  schritte: [
    {
      id: 'am-verwaltungsrechner-anmelden',
      text: 'Dich am Verwaltungsrechner im Sekretariat anmelden und deinen E-Mail-Account aufrufen',
      zusatz: 'Dafür steht der mittlere Verwaltungsrechner im Sekretariat zur Verfügung.',
      anker: { quelle: TZ, text: 'Melden Sie sich direkt am Verwaltungsrechner an' },
    },
    {
      id: 'link-oeffnen',
      text: 'Den Link zum Teilzeitantrag über den Verwaltungsrechner öffnen',
      zusatz: 'Den Link findest du im Original.',
      anker: { quelle: TZ, text: 'Öffnen Sie den nachstehenden Link über den Verwaltungsrechner' },
    },
    {
      id: 'antrag-ausfuellen',
      text: 'Den Teilzeitantrag ausfüllen',
      zusatz: 'Das Sekretariatsteam unterstützt dich dabei. Offene Fragen kannst du direkt mit der Schulleitung besprechen.',
      anker: { quelle: TZ, text: 'Das Sekretariatsteam unterstützt Sie gerne beim Ausfüllen des Antrags' },
    },
    {
      id: 'antrag-senden',
      text: 'Den Antrag per E-Mail an die Schulleitung senden',
      zusatz: 'Sende ihn, wenn alle Angaben korrekt sind und die Schulleitung den Antrag genehmigt hat. So steht es in der Leitlinie.',
      anker: { quelle: TZ, text: 'senden Sie ihn bitte per E-Mail an die Schulleitung' },
    },
  ],
}
