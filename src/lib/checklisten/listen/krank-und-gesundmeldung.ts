import type { Checkliste } from '../liste'

const KG = 'krank'

/**
 * PROJ-123, Paket 1: „Krank- und Gesundmeldung“ – nach der Leitlinie
 * „Krank- und Gesundmeldung – Personal“ (4.2.1). Ohne Varianten.
 * Die Adresse ist das gemeinsame Postfach der Schule, keine Person (E9).
 * Schritt-Kennungen werden nie umbenannt (Haken verweisen darauf).
 */
export const krankUndGesundmeldung: Checkliste = {
  id: 'krank-und-gesundmeldung',
  titel: 'Krank- und Gesundmeldung',
  beschreibung: 'Bei Krankheit: Wohin meldest du dich, bis wann, und was musst du nachreichen?',
  fuerWen: ['Lehrkraft'],
  quellen: [
    {
      schluessel: KG,
      leitlinie: 'Krank- und Gesundmeldung – Personal',
      pruefsumme: '14ad489720c4',
      stand: '2025-04-30',
    },
  ],
  hinweise: [
    {
      id: 'weiterleitung',
      art: 'info',
      text: 'Deine Meldung wird ungefiltert an die Schulleitung und an das Stundenplanteam weitergeleitet.',
      anker: { quelle: KG, text: 'ungefiltert weitergeleitet' },
    },
  ],
  schritte: [
    {
      id: 'krankmeldung-schreiben',
      text: 'Dich krankmelden, ausschließlich schriftlich: an bs-spedition-touristik@muenchen.de',
      frist: 'Eingang bis 07:30 Uhr',
      anker: { quelle: KG, text: 'Eingang bis 07:30 Uhr' },
    },
    {
      id: 'unterrichtsinfos',
      text: 'Wenn möglich, Informationen für den zu vertretenden Unterricht mitschicken',
      zusatz: 'Zum Beispiel Arbeitsaufträge oder vorbereitete Exen und Schulaufgaben.',
      anker: { quelle: KG, text: 'wenn möglich, Informationen für den zu vertretenden Unterricht' },
    },
    {
      id: 'attest-schicken',
      text: 'Das Attest ans Sekretariat schicken',
      zusatz: 'Schickst du eine Kopie oder einen Scan, reichst du das Original bitte unaufgefordert nach. Nur nötig, wenn du ab Tag 4 krank bist, sonst hake den Schritt einfach ab.',
      frist: 'ab Tag 4',
      anker: { quelle: KG, text: 'ab Tag 4 Attest ans Sekretariat schicken' },
    },
    {
      id: 'gesundmeldung-schreiben',
      text: 'Dich gesundmelden, ausschließlich schriftlich: an bs-spedition-touristik@muenchen.de',
      zusatz: 'Deine Krankmeldung gilt, bis du dich schriftlich gesundgemeldet hast. So wird sie auch in paul@ eingepflegt.',
      frist: 'bis 07:30 Uhr',
      anker: { quelle: KG, text: 'Krankmeldung gilt bis zur schriftlichen Gesundmeldung' },
    },
  ],
}
