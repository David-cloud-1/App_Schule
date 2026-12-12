import type { Checkliste } from '../liste'

const KT = 'klassentagebuch'

/**
 * PROJ-123, Paket 5: „Klassentagebuch abgeben“ – nach der Leitlinie „Abgabe
 * Klassentagebücher“ (4.2.1) mit dem Jahresabschluss in WebUntis. Ohne Varianten.
 *
 * Die 14 Punkte der grünen Mappe stehen in genau der Reihenfolge und mit den
 * Bezeichnungen des Originals (Schritt „Punkt n: …“). Die fünf Schritte in
 * WebUntis stehen davor (Gegenprüfung): Die Mappe braucht deren Ausdrucke in
 * den Punkten 1, 7, 11 und 13. Zuletzt die Abgabe.
 * Schritt-Kennungen werden nie umbenannt.
 */
const MAPPE: readonly { id: string; nr: number; text: string }[] = [
  { id: 'mappe-01-fehltage', nr: 1, text: 'Fehltage aus WebUntis' },
  { id: 'mappe-02-deckblatt-klassenordner', nr: 2, text: 'Deckblatt aus dem Klassenordner' },
  { id: 'mappe-03-feueralarm', nr: 3, text: 'Formular Feueralarm' },
  { id: 'mappe-04-klassensprecher', nr: 4, text: 'Formular Klassensprecher' },
  { id: 'mappe-05-checkliste', nr: 5, text: 'Checkliste' },
  { id: 'mappe-06-besonderheiten', nr: 6, text: 'Besonderheiten' },
  { id: 'mappe-07-klassenbucheintraege', nr: 7, text: 'Klassenbucheinträge aus WebUntis' },
  { id: 'mappe-08-schulaufgaben', nr: 8, text: 'Formular Schulaufgaben' },
  { id: 'mappe-09-schluesselliste', nr: 9, text: 'Schlüsselliste' },
  { id: 'mappe-10-tagebuchliste', nr: 10, text: 'Tagebuchliste' },
  { id: 'mappe-11-deckblatt-webuntis', nr: 11, text: 'Deckblatt WebUntis' },
  { id: 'mappe-12-unterrichtsinhalte-erste-woche', nr: 12, text: 'Unterrichtsinhalte erste Woche (ggf. per Hand ausgefüllt)' },
  { id: 'mappe-13-unterrichtsinhalte-webuntis', nr: 13, text: 'Unterrichtsinhalte WebUntis' },
  { id: 'mappe-14-uebrige-formulare', nr: 14, text: 'Übrige Formulare' },
]

export const klassentagebuchAbgeben: Checkliste = {
  id: 'klassentagebuch-abgeben',
  titel: 'Klassentagebuch abgeben',
  beschreibung: 'Am Ende des Schuljahres: In welcher Reihenfolge kommt alles in die grüne Mappe, und was druckst du aus WebUntis aus?',
  fuerWen: ['Klassenleitung'],
  quellen: [
    {
      schluessel: KT,
      leitlinie: 'Abgabe Klassentagebücher',
      pruefsumme: '3553e9655f57',
      stand: '2025-07-28',
    },
  ],
  hinweise: [
    {
      id: 'umsortieren',
      art: 'info',
      text: 'Am Ende des Schuljahres sortierst du das Klassentagebuch vom Klassenordner in die grüne Mappe um. Die Ausdrucke aus WebUntis heftest du dabei mit ein. Die Reihenfolge der 14 Punkte ist mit dem Sekretariat abgesprochen.',
      anker: { quelle: KT, text: 'sortieren die Klassenlehrkräfte die Klassentagebücher vom Klassenordner in die grüne Mappe um' },
    },
    {
      id: 'gesamtes-schuljahr',
      art: 'warnung',
      text: 'Achte bei allen Berichten in WebUntis darauf, dass das gesamte Schuljahr ausgewählt ist.',
      anker: { quelle: KT, text: 'dass das gesamte Schuljahr ausgewählt ist' },
    },
  ],
  schritte: [
    {
      id: 'klarsichtfolien-entfernen',
      text: 'Vor dem Umsortieren alle Klarsichtfolien entfernen',
      anker: { quelle: KT, text: 'Bitte vor dem Umsortieren alle Klarsichtfolien entfernen' },
    },
    // Jahresabschluss in WebUntis
    {
      id: 'webuntis-offene-stunden',
      text: 'In WebUntis die offenen Stunden prüfen: Klassenbuch → Offene Stunden Klasse',
      anker: { quelle: KT, text: 'Klassenbuch → Offene Stunden Klasse' },
    },
    {
      id: 'webuntis-abwesenheiten',
      text: 'Die Fehltage pro Klasse ausdrucken: Klassenbuch → Berichte → Abwesenheiten → Fehltage pro Klasse',
      zusatz: 'Nur zählende Abwesenheiten anklicken. Ganze Tage anklicken, wenn gewünscht. Am besten als PDF.',
      anker: { quelle: KT, text: 'Nur zählende Abwesenheiten anklicken' },
    },
    {
      id: 'webuntis-klassenbucheintraege',
      text: 'Die Klassenbucheinträge pro Klasse ausdrucken: Klassenbuch → Berichte → Klassenbucheinträge → Klassenbucheinträge pro Klasse',
      anker: { quelle: KT, text: 'Klassenbucheinträge pro Klasse' },
    },
    {
      id: 'webuntis-unterrichtsinhalte',
      text: 'Die Wochenübersicht Klasse ausdrucken: Klassenbuch → Berichte → Arbeitsbericht → Wochenübersicht Klasse',
      zusatz: 'Ohne Haken bei Abwesenheiten.',
      anker: { quelle: KT, text: 'Wochenübersicht Klasse (ohne Haken bei Abwesenheiten)' },
    },
    {
      id: 'webuntis-deckblatt',
      text: 'Das Klassenbuch-Deckblatt ausdrucken: Klassenbuch → Berichte → Klassenbuch → Klassenbuch Deckblatt',
      anker: { quelle: KT, text: 'Klassenbuch → Klassenbuch Deckblatt' },
    },
    // Grüne Mappe, Reihenfolge wie im Original
    ...MAPPE.map((p) => ({
      id: p.id,
      text: `Punkt ${p.nr}: ${p.text}`,
      ...(p.nr === 1 ? { zusatz: 'Lege die Blätter in genau dieser Reihenfolge in die grüne Mappe.' } : {}),
      anker: { quelle: KT, text: `${p.nr}. ${p.text}` },
    })),
    // Abgabe
    {
      id: 'tagebuch-abgeben',
      text: 'Das Klassentagebuch abgeben',
      zusatz: 'Die Fehlzeitenliste gehört zum Klassentagebuch und muss auch den letzten Schultag umfassen.',
      frist: 'frühestens am letzten Schultag der Klasse',
      anker: { quelle: KT, text: 'kann das Tagebuch frühestens am jeweils letzten Schultag der Klasse abgegeben werden' },
    },
  ],
}
