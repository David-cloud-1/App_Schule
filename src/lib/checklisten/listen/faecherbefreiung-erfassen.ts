import type { Checkliste } from '../liste'

const FB = 'faecherbefreiung'

const BEFREIUNG = ['deutsch', 'religion-ethik', 'sport', 'zugverbindung'] as const

/**
 * PROJ-123, Paket 2: „Fächerbefreiung und Wahlunterricht erfassen“ – nach der
 * Leitlinie „Fächerbefreiungen – Wahlunterricht“ (1.3.1).
 *
 * Frist (E6): Die Leitlinie nennt „spätestens bis zum 15. Oktober“. Das
 * Formular zur Leitlinie (PDF „Antrag auf Befreiung …“, private/leitlinien/
 * faecherbefreiungen-wahlunterricht--formular-0.pdf, Seite 1: „Anträge zur
 * Befreiung bitte bis zum 10. Oktober einreichen“) nennt den 10. Oktober. Das
 * Formular ist keine eigene Quelle in `leitlinien.json`, deshalb steht der
 * 10. Oktober als Hinweis ohne Anker.
 *
 * Die Leitlinie nennt für die Abgabe eine Person; in der Liste steht die
 * Funktion (stellvertretende Schulleitung, laut Spec PROJ-123).
 * Schritt-Kennungen und Varianten werden nie umbenannt.
 */
export const faecherbefreiungErfassen: Checkliste = {
  id: 'faecherbefreiung-erfassen',
  titel: 'Fächerbefreiung und Wahlunterricht erfassen',
  beschreibung: 'Befreiung oder Wahlunterricht: Was prüfst du, bis wann gibst du ab und wo trägst du es ein?',
  fuerWen: ['Klassenleitung'],
  quellen: [
    {
      schluessel: FB,
      leitlinie: 'Fächerbefreiungen – Wahlunterricht',
      pruefsumme: '652f0d87af82',
      stand: '2024-09-09',
    },
  ],
  variantenFrage: 'Worum geht es?',
  varianten: [
    { id: 'deutsch', label: 'Befreiung in Deutsch' },
    { id: 'religion-ethik', label: 'Befreiung in Religion oder Ethik' },
    { id: 'sport', label: 'Befreiung in Sport' },
    { id: 'zugverbindung', label: 'Befreiung wegen ungünstiger Zugverbindung' },
    { id: 'wahlunterricht', label: 'Teilnahme am Wahlunterricht' },
  ],
  hinweise: [
    {
      id: 'frist-unterschiedlich',
      art: 'warnung',
      text: 'In den Unterlagen steht Unterschiedliches: Die Leitlinie nennt den 15. Oktober, das Formular zur Befreiung den 10. Oktober. Halte am besten den früheren Termin ein, den 10. Oktober.',
      varianten: BEFREIUNG,
    },
    {
      id: 'erste-woche',
      art: 'info',
      text: 'In der ersten Woche gilt Anwesenheitspflicht in allen Fächern.',
      varianten: BEFREIUNG,
      anker: { quelle: FB, text: 'In der ersten Woche Anwesenheitspflicht in allen Fächern' },
    },
    {
      id: 'schulische-veranstaltungen',
      art: 'info',
      text: 'Bei schulischen Veranstaltungen in dieser Zeit gilt für die Schülerinnen und Schüler Anwesenheitspflicht.',
      varianten: BEFREIUNG,
      anker: { quelle: FB, text: 'Anwesenheitspflicht der SuS bei schulischen Veranstaltungen in dieser Zeit' },
    },
  ],
  schritte: [
    // Voraussetzungen
    {
      id: 'voraussetzung-pruefen',
      text: 'Prüfen, ob eine der Voraussetzungen erfüllt ist',
      zusatz: 'Allgemeine oder fachgebundene Hochschulreife · Fachhochschulreife · abgeschlossene Berufsausbildung und mittlerer Schulabschluss · 21 Jahre zu Beginn des Schuljahres und mittlerer Schulabschluss · Umschüler/in und mittlerer Schulabschluss.',
      varianten: ['deutsch', 'religion-ethik', 'sport'],
      anker: { quelle: FB, text: 'Erfüllung einer der Voraussetzungen' },
    },
    {
      id: 'deutsch-antrag',
      text: 'Den handschriftlichen Antrag der oder des Auszubildenden entgegennehmen',
      zusatz: 'Eine Befreiung in Deutsch gibt es nur bei ausreichendem Sprachniveau. Der handschriftliche Antrag ist der Nachweis.',
      varianten: ['deutsch'],
      anker: { quelle: FB, text: 'Nachweis durch handschriftlichen Antrag der Auszubildenden bei der Klassenleitung' },
    },
    {
      id: 'deutsch-begruendung',
      text: 'Prüfen, ob der Antrag die Befreiung auf ½ bis 1 DIN-A4-Seite inhaltlich begründet',
      varianten: ['deutsch'],
      anker: { quelle: FB, text: 'Inhaltliche Begründung der Befreiung über ½ - 1 DIN A4 Seite' },
    },
    {
      id: 'kein-plusunterricht',
      text: 'Prüfen, dass die Klasse keinen Plusunterricht hat',
      zusatz: 'Für Klassen mit Plusunterricht gibt es keine Befreiung in Ethik oder Religion.',
      varianten: ['religion-ethik'],
      anker: { quelle: FB, text: 'Keine Befreiungen in Ethik/Religion für Klassen mit Plusunterricht' },
    },
    {
      id: 'sport-attest',
      text: 'Prüfen, ob ein Attest für das komplette Schuljahr vorliegt',
      zusatz: 'Eine Befreiung in Sport gibt es nur mit diesem Attest.',
      varianten: ['sport'],
      anker: { quelle: FB, text: 'Befreiungen in Sport nur bei Attest für das komplette Schuljahr' },
    },
    {
      id: 'zug-zeitersparnis',
      text: 'Prüfen, ob die Befreiung mindestens 60 Minuten Zeit spart',
      varianten: ['zugverbindung'],
      anker: { quelle: FB, text: 'Zeitersparnis, durch eine Befreiung: mindestens 60 Minuten' },
    },
    {
      id: 'zug-nachweise',
      text: 'Die Verbindungsnachweise (www.bahn.de) vorlegen lassen',
      varianten: ['zugverbindung'],
      anker: { quelle: FB, text: 'Vorlage der Verbindungsnachweise' },
    },
    // Wahlunterricht
    {
      id: 'wahlunterricht-meldung',
      text: 'Die Meldung der Teilnehmenden von der Lehrkraft des Wahlunterrichts entgegennehmen',
      zusatz: 'Die Lehrkraft, die den Wahlunterricht gibt, meldet die Teilnehmenden an dich.',
      varianten: ['wahlunterricht'],
      anker: { quelle: FB, text: 'Die Lehrkraft, die den Wahlunterricht gibt, meldet die Teilnehmenden an die Klassenlehrkraft' },
    },
    // Abgabe und Eintragen
    {
      id: 'antraege-abgeben',
      text: 'Die Anträge der Klasse gesammelt bei der stellvertretenden Schulleitung abgeben',
      frist: 'bis zum 10. Oktober (Formular) bzw. spätestens bis zum 15. Oktober (Leitlinie)',
      varianten: BEFREIUNG,
      anker: { quelle: FB, text: 'Abgabe der Anträge durch die Klassenleitung gesammelt' },
    },
    {
      id: 'notenblatt-befreiung',
      text: 'Die Befreiung im Notenblatt eintragen',
      varianten: BEFREIUNG,
      anker: { quelle: FB, text: 'Eintragung der Befreiungen und Wahlunterrichte im Notenblatt durch die Klassenleitung' },
    },
    {
      id: 'notenblatt-wahlunterricht',
      text: 'Den Wahlunterricht im Notenblatt eintragen',
      varianten: ['wahlunterricht'],
      anker: { quelle: FB, text: 'Eintragung der Befreiungen und Wahlunterrichte im Notenblatt durch die Klassenleitung' },
    },
    {
      id: 'webuntis-austragen',
      text: 'Die Schülerin oder den Schüler in WebUntis austragen: Unterricht → Klasse → Schüler-Gruppen-Zuordnung',
      varianten: ['deutsch', 'religion-ethik', 'sport'],
      anker: { quelle: FB, text: 'Unterricht → Klasse → Schüler-Gruppen-Zuordnung' },
    },
    {
      id: 'webuntis-zug',
      text: 'Die Befreiung in WebUntis eintragen: Klassenbuch → Befreiungen → Neu',
      zusatz: 'Zeitraum (Datum und Wochentag) und Uhrzeit angeben.',
      varianten: ['zugverbindung'],
      anker: { quelle: FB, text: 'Klassenbuch → Befreiungen → Neu' },
    },
  ],
}
