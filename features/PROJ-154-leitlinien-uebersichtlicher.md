# PROJ-154: Leitlinien übersichtlicher – flachere Übersicht, Reihenfolgen als Liste, ruhigerer Seitenkopf

## Status: Deployed
**Created:** 2026-12-12
**Last Updated:** 2026-12-12

## Kontext
Nachbesserung zu PROJ-152 nach Sicht auf die laufende Seite (drei Screenshots, 2026-12-12). Die Seite war richtig, aber „zum Stöbern“ gebaut: Kacheln füllten den ersten Bildschirm, die Liste begann erst weit unten, „mit Checkliste“ stand in fast jeder Zeile, und eine Reihenfolge („1. Fehltage … 8. Formular …“) sah aus wie acht Kapitel.

## Entscheidungen
- **E1 – Keine Kurzfassung, kein „Auf einen Blick“.** Bleibt bei E2 aus PROJ-152 (Nutzer, 2026-12-11). Deshalb entfallen die erwogenen Kurzbeschreibungen unter dem Titel.
- **E2 – Nutzer (2026-12-12): „alles gleich umsetzen“.** Umgesetzt ist alles, was E1 nicht widerspricht.

## Umgesetzt
### Übersicht
- „Ich möchte …“: flache Kacheln (eine Zeile, Pfeil), 4 Spalten am Laptop, 1 am Handy.
- „Angeheftet“ und „Zuletzt geöffnet“: kleine Chips statt Kachelreihen (Dokumente sehen nicht mehr aus wie Aufgaben).
- Spalte „Checkliste“ entfällt; stattdessen Symbol hinter dem Titel (für Screenreader „mit Checkliste“).
- Ohne Suche: Liste nach **Gebiet gruppiert** (Abschnitt je Gebiet mit Anzahl), ohne Gebiet-Spalte. Bei Suche: eine Trefferliste nach Rangfolge, mit Gebiet.
- Konstanten `LEITLINIEN_HINWEIS`/`KEINE_TREFFER` in `leitlinien-hinweis.ts` (Übersicht exportiert sie weiter).

### Seite einer Leitlinie
- Reihenfolgen „1. … 2. …“ (ab 4 Punkten, auch mit längeren Namen) werden auch bei Leitlinien ohne Art als **nummerierte Liste** gesetzt (`nummerierte()` in `veredeln.ts`, `server.ts`). Kein Wort geht verloren.
- Seitenkopf: Checkliste (grün), Original als PDF, Formulare; **Anheften und Drucken im ⋯-Menü** (`AdminRowActions`).
- Die Kopfzeile in Großbuchstaben, die nur den Titel wiederholt, entfällt.
- Der blaue Kasten „Verbindlich ist das PDF …“ ist ein kleiner Hinweis unter dem Seitenkopf (`mitHinweis={false}` an `OriginalAnsichtView`); auf der Checklisten-Seite bleibt der Kasten.
- Ab Laptop-Breite (xl) rechts **„Auf dieser Seite“** (Gliederung aus den Überschriften des Textes, ab 3 Überschriften). Kein neuer Text.

## Nicht umgesetzt (bewusst)
- Kurzbeschreibung je Leitlinie und „Auf einen Blick“ (E1).
- „Eintragung Kalender“ und „… Anleitung – Horde“ zu einem Eintrag zusammenlegen: PROJ-152 E3 verlangt alle 25 Einträge, Adressen werden nie umbenannt.
- „siehe Seite 2“ als Link ins PDF: Das PDF wird als Download ausgeliefert, eine Seitensprung-Adresse bräuchte eine Anzeige im Browser (eigene Entscheidung).
- „Verwandte Leitlinien“: bräuchte neue Zuordnungen.

## Offen
- Prüfung im Browser (Laptop, Handy) nach dem Livegang; Deploy am 2026-12-12 ohne Browser-Prüfung.
