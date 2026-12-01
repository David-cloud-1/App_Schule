# PROJ-141: Schnellsuche findet auch Inhalte (Phase 6, Teil 3b)

## Status: Planned
**Created:** 2026-12-01
**Last Updated:** 2026-12-01

## Worum es geht
Phase 6 aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md), Teil 3 von 6, zweite Hälfte. Die Schnellsuche (⌘K / Strg+K) findet heute nur Seiten und Aktionen. „Frachtbrief“ oder der Name eines Materials führen zu „Nichts gefunden“, „krank“ zeigt die Werkzeugkiste zuerst.

Künftig findet sie auch Inhalte, mit genau den Rechten, die die Person auf den Seiten selbst hat.

**Befund:** B7.

## Entscheidungen (Nutzer, 2026-12-01)
- **E1 – Umfang:** Fragen, Fächer, Themen · Leistungsnachweise und Übungsprüfungen · eigene Materialien und Regal · Lehrerzimmer, Checklisten, Schulrecht.
- **E2 – Nutzer:** Ja, für Lehrkräfte mit Zugriff, nach denselben Regeln wie in der Nutzerliste.
- **E3 – Bereich:** gesucht wird im gewählten Bereich. Gibt es dort nichts, aber in einem anderen, steht ein Hinweis („3 Treffer in Tourismus anzeigen“). Bereichsfreies wird immer durchsucht.

## Annahmen (bei der Freigabe bestätigen)
- **A1:** Nutzer-Treffer stehen immer zuletzt, erst ab 3 Zeichen und zeigen nur den Namen. Die E-Mail erscheint nur, wenn kein Name hinterlegt ist. So landen am Beamer möglichst wenige Daten auf dem Bild.
- **A2:** Materialien und Beiträge werden nach Titel gesucht, Materialien auch nach dem Namen des Skripts; nicht im Volltext.
- **A3:** Abwesenheiten werden nicht durchsucht (Gesundheitsdaten). „krank“ führt zur Seite Abwesenheiten.

## Dependencies
- PROJ-45 (Schnellsuche), PROJ-130 (Bereichs-Umschalter, Wörterliste), PROJ-131 (Lerninhalte), PROJ-139 (Suchtext nie in der Adresse): live
- PROJ-127 (Rechte an der Nutzerliste), PROJ-53 (Regal), PROJ-63 (Lehrerzimmer), PROJ-88 (Schulrecht), PROJ-122 (Checklisten)
- Unabhängig von PROJ-140

## User Stories
- Als **Lehrkraft** will ich „Frachtbrief“ tippen und die passenden Fragen sehen, ohne zu wissen, in welchem Fach sie liegen.
- Als **Lehrkraft** will ich einen Nachweis über Titel, Klasse oder Code in Sekunden öffnen.
- Als **Lehrkraft** will ich mein Material vom letzten Monat über den Titel finden.
- Als **Lehrkraft** will ich mit Alltagswörtern („krank“, „Noten“) auf die richtige Seite kommen.
- Als **Lehrkraft** will ich den Namen eines Azubis eintippen und zu seinem Konto kommen, um das Passwort neu zu vergeben.
- Als **Azubi** will ich sicher sein, dass mein Name nur denen angezeigt wird, die ihn ohnehin sehen dürfen.

## Acceptance Criteria

### A. Was gefunden wird
| Gruppe | Gesucht in | Öffnet |
|---|---|---|
| Seiten, Aktionen | wie heute | wie heute |
| Fächer und Themen | Name, Kürzel | Lerninhalte an dieser Stelle |
| Fragen | Fragetext, Antworten | Lerninhalte mit der Frage, aufgeklappt und im Bild |
| Leistungsnachweise | Titel, Klasse, Code | Detailseite |
| Übungsprüfungen | Name | Übungsprüfungen an dieser Stelle |
| Materialien | Titel, Skript (nur eigene) | das Material |
| Regal | Titel, Notiz | Regal an dieser Stelle |
| Lehrerzimmer | Titel | Beitrag |
| Checklisten | Titel | Checkliste |
| Schulrecht | Paragraph, Überschrift | Schulrecht an dieser Stelle |
| Nutzer | Name, E-Mail | Nutzerliste bzw. Nutzer-Detailseite, je nach Recht |

- [ ] Jede Gruppe aus der Tabelle liefert Treffer und das genannte Ziel.
- [ ] „Im Papierkorb“, gelöscht und gesperrte Beiträge (Lehrerzimmer) erscheinen nie. Ausgeblendete Fragen erscheinen mit dem Wort „ausgeblendet“.
- [ ] Passt kein Schulrecht-Titel, gibt es bei mehreren Wörtern die Zeile „Im Schulrecht nach „…“ suchen“, die die eigene Suche mit dem Text öffnet.
- [ ] „krank“ zeigt Abwesenheiten zuerst. Weitere Alltagswörter (u. a. Noten, Klassenarbeit, Kahoot, Passwort, Vertretung, Dienstreise, Gesetz) sind hinterlegt und per Test abgesichert.

### B. Verhalten
- [ ] Ab 2 Zeichen werden Inhalte gesucht (Nutzer ab 3). Seiten und Aktionen erscheinen sofort.
- [ ] Ohne Eingabe sieht die Suche aus wie heute. Der Platzhalter heißt „Seite, Frage, Nachweis, Material …“.
- [ ] Reihenfolge: Seiten und Aktionen mit passendem Namen, dann Inhalte, Nutzer zuletzt. Innerhalb einer Gruppe zuerst Treffer am Anfang des Titels, dann im Text.
- [ ] Höchstens 4 Treffer je Gruppe. Gibt es mehr, steht „Alle n anzeigen“; es öffnet die Seite mit diesem Suchtext, ohne ihn in die Adresse zu schreiben.
- [ ] Jeder Treffer zeigt Titel, den gefundenen Text hervorgehoben und eine ruhige Zeile mit Herkunft (z. B. „LOP › Luftfracht“, „SP10C · Entwurf“). Höchstens zwei Zeilen.
- [ ] Groß/Klein egal, `%` und `_` gelten wörtlich, Umlaute auch als ae/oe/ue/ss. Mehrere Wörter müssen alle vorkommen.
- [ ] Beim Nachladen springt die Auswahl nicht weg und die Liste flackert nicht. Eine spät ankommende alte Antwort überschreibt nie die neue.
- [ ] Solange gesucht wird, steht „Sucht …“; „Nichts gefunden“ erst, wenn alle Gruppen geantwortet haben.
- [ ] Leer: „Nichts gefunden für „…““ mit dem Vorschlag, ein anderes Wort zu nehmen.
- [ ] Pfeiltasten, Enter, Esc wie heute; ⌘/Strg+Enter öffnet in neuem Tab. Treffer und Anzahl werden Screenreadern angesagt.
- [ ] Am Handy füllt die Suche den Bildschirm über der Tastatur; Treffer sind 44 px hoch.
- [ ] Offene ungespeicherte Änderungen fragen vor dem Verlassen nach, wie heute.

### C. Bereich
- [ ] Gilt E3. „Alle Bereiche“ sucht überall und zeigt den Bereich in der ruhigen Zeile.
- [ ] Nennt der Hinweis einen anderen Bereich, zeigt ein Klick dessen Treffer in der Suche. Ein geöffneter Treffer wechselt den Umschalter und sagt es in einem Toast.
- [ ] Wer keinen Umschalter hat, bekommt keinen Hinweis auf andere Bereiche.
- [ ] Nutzer werden nach denselben Bereichs-Regeln gefiltert wie in der Nutzerliste.

### D. Rechte und Datenschutz
- [ ] Die Suche zeigt nie mehr, als die Person auf der jeweiligen Seite sieht. Der Server prüft das, nicht nur die Anzeige. Tests je Gruppe: fremder Nachweis, fremdes Material, nicht freigegebenes Regal-Material, fremde „nur für Nachweise“-Fragen, Nutzer außerhalb des eigenen Zugriffs.
- [ ] Nutzer-Treffer nur für Personen, die die Nutzerliste öffnen dürfen. Azubis erreichen die Schnittstelle nie.
- [ ] Der Suchtext steht weder in Adresse noch in Protokollen und wird nicht gespeichert (auch keine Verlaufsliste).
- [ ] Zu viele Anfragen hintereinander werden gebremst, mit verständlichem Hinweis.
- [ ] Ein Nachweis-Treffer zeigt keine Noten oder Namen von Azubis.

### E. Absicherung
- [ ] Fällt eine Gruppe aus, erscheinen die anderen; am Ende steht „Nicht alles konnte durchsucht werden“.
- [ ] Ziel: erste Inhalts-Treffer unter 1 Sekunde nach dem Tippen (bei der heutigen Datenmenge).
- [ ] Im Plan ist B7 abgehakt.

## Edge Cases
- **Sehr viele Treffer** („der“): je Gruppe 4, mit Gesamtzahl; die Suche bleibt schnell.
- **Nur Leerzeichen oder ein Sonderzeichen:** keine Inhaltssuche, keine Fehlermeldung.
- **Sehr langer Text eingefügt:** auf 100 Zeichen begrenzt, ohne Fehler.
- **Code mit Bindestrich oder klein geschrieben:** Der Nachweis wird trotzdem gefunden.
- **Treffer inzwischen gelöscht:** verständlicher Hinweis statt leerer Seite.
- **Frage in mehreren Themen:** nur ein Treffer, Ziel ist das erste Thema.
- **Frage ohne Thema:** Ziel ist das Fach.
- **Material gleich im Regal und unter „Meine“:** ein Treffer unter „Meine Materialien“, nicht doppelt.
- **Nutzer ohne Namen:** A1; weder Name noch E-Mail vorhanden: kein Treffer.
- **Bereich während der Suche in anderem Tab gewechselt:** gilt der Bereich beim Absenden.
- **Offline:** Seiten und Aktionen funktionieren weiter, für Inhalte steht „Gerade keine Verbindung“.
- **Sitzung abgelaufen:** Hinweis „Bitte neu anmelden“, kein leeres Ergebnis.
- **Schnell geschlossen:** laufende Anfragen werden verworfen.
- **Rolle ändert sich:** neue Rechte gelten spätestens bei der nächsten Suche.

## Technical Requirements
- Rein lesend, keine bezahlte KI, kein neuer Dienst, kein Vektor-Aufruf.
- Die neue Schnittstelle steht in den Freigabelisten für Lehrkräfte (Proxy) und nicht für Azubis.
- WCAG AA, nur `ws-*`-Farben, Hell und Dunkel, Wörterliste (PROJ-130).

## Nicht in diesem Feature
- Volltext in Materialien und Beiträgen, Suche in Abwesenheiten, Nutzer anlegen/ändern aus der Suche
- Suchverlauf, Vorschläge, Suche auf der Schülerseite
- Suche in den Hilfetexten (PROJ-140)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
