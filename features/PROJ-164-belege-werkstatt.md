# PROJ-164: Belege-Werkstatt – Lernsituation mit echt aussehenden Belegen (Spedition)

## Status: Planned
**Created:** 2026-12-18
**Last Updated:** 2026-12-18

## Dependencies
- Requires: PROJ-51 (Werkzeugkiste – Rahmen) – Werkzeug-Kachel, Ablauf, Speichern als Material
- Requires: PROJ-52 (Meine Materialien) – Ergebnis landet als Material
- Requires: PROJ-67 / PROJ-150 (Für Azubis (Link)) – Teilen ohne Konto
- Requires: PROJ-89 (Baukasten-Editor) – Weiterbearbeiten im Baukasten
- Requires: PROJ-136 / PROJ-151 (Lösungen ansehen, Lösungen per Link) – Lösungen getrennt von der Azubi-Ansicht
- Verwandt: PROJ-54 (Werkzeug „Lernsituation“) – bleibt unverändert, Eingabe dort ist ein Skript
- Verwandt: PROJ-38 / PROJ-87 (kopierter Auftrag für die KI, Schritt für Schritt) – derselbe kostenlose Weg
- Folgt später: Belege-Werkstatt Tourismus (Buchungsbestätigung, Reiseanmeldung, Sicherungsschein …) – eigene Spec, noch ohne ID

## Hintergrund
Der Unterricht an der Berufsschule ist lernfeldorientiert: Azubis sollen an einem realistischen Fall arbeiten, so wie im Betrieb. Am meisten Zeit kostet die Lehrkraft dabei, **echt aussehende Belege** zu basteln: Speditionsauftrag, CMR-Frachtbrief, Rechnung. Allgemeine KI-Werkzeuge liefern dafür nur Fließtext. Die Belege-Werkstatt macht aus einem **kurzen Fall** in wenigen Minuten eine fertige Lernsituation mit Formularen, Aufträgen und Lösungen.

## Entscheidungen (mit dem Nutzer am 2026-12-18 festgelegt)
- **Eigenes Werkzeug** „Belege-Werkstatt“ in der Werkzeugkiste (Gruppe „Unterricht & Prüfung“). Das Werkzeug „Lernsituation“ bleibt, wie es ist.
- **Feste Vorlagen:** Die App bringt fertig gestaltete Formulare mit. Die KI liefert nur die **Inhalte** der Felder, nie das Aussehen.
- **Spedition zuerst.** Tourismus wird eine eigene Spec mit eigenen Vorlagen.
- **Die Lehrkraft hakt an,** welche Belege entstehen. Passende Belege sind zum Fall vorgewählt.
- **KI-Antwort wird geprüft:** Fehlende oder unstimmige Felder werden markiert und lassen sich direkt im Formular nachbessern.
- **Fehler zum Finden:** einschaltbar, 1–5 Fehler (Standard 3).
- **Erster Schritt umfasst:** Drucken/PDF, Fehler zum Finden, Für Azubis (Link) und In den Baukasten.
- **Kostenlos:** nur über den kopierten Auftrag für die KI, keine bezahlte KI (PROJ-64 pausiert).

## Belege im ersten Schritt (Spedition)
| Beleg | Wann vorgewählt |
|---|---|
| Speditionsauftrag (Kunde → Spedition) | immer |
| CMR-Frachtbrief (Felder wie im Original, 1–24) | Straße, grenzüberschreitend |
| Lieferschein | immer |
| Packliste | bei mehreren Packstücken |
| Rechnung der Spedition | immer |
| E-Mail des Kunden (Anfrage oder Reklamation) | immer |

## User Stories
- Als **Lehrkraft** möchte ich einen Fall in ein, zwei Sätzen beschreiben, damit ich nicht jeden Beleg selbst ausfüllen muss.
- Als **Lehrkraft** möchte ich wählen, welche Belege entstehen, damit die Lernsituation zu meinem Lernfeld passt.
- Als **Lehrkraft** möchte ich auf Wunsch Fehler in die Belege einbauen lassen, damit die Azubis prüfen üben (z. B. falsches Gewicht im CMR).
- Als **Lehrkraft** möchte ich Arbeitsaufträge und einen Erwartungshorizont mit Lösungen dazu bekommen, damit ich die Stunde sofort halten kann.
- Als **Lehrkraft** möchte ich alles drucken, als Link an die Azubis geben oder im Baukasten weiterbauen.
- Als **Lehrkraft** möchte ich unstimmige Angaben der KI sehen und direkt verbessern, damit keine falschen Belege in den Unterricht gelangen.
- Als **Azubi** möchte ich die Belege am Handy oder Laptop gut lesen und vergrößern können, damit ich die Aufträge bearbeiten kann.

## Acceptance Criteria

### Einstieg
- [ ] In der Werkzeugkiste gibt es die Kachel **„Belege-Werkstatt“** (Gruppe „Unterricht & Prüfung“) mit einem Satz Beschreibung.
- [ ] Das Werkzeug ist für alle Lehrkräfte sichtbar, unabhängig vom Bereich. Es ist im ersten Schritt fachlich auf Spedition ausgelegt, was in der Beschreibung steht.

### Schritt 1 – Fall beschreiben
- [ ] Pflichtfeld **„Fall“** (mindestens 20, höchstens 1.000 Zeichen), Beispiel als Platzhalter: „Komplettladung Kühlware von Nürnberg nach Mailand, 18 Paletten, Zahlung per Nachnahme“.
- [ ] Auswahl **Verkehrsträger** (Straße, Schiene, Luft, See, Binnenschiff) und **national / grenzüberschreitend**. Bis 4 Werte als `AdminSegmented`, sonst Dropdown.
- [ ] Optional: **Stufe** (10, 11, 12), **Lernfeld** (Freitext) und **Dauer** der Lernsituation (45 / 90 / 135 Minuten).
- [ ] Häkchen-Liste der **Belege** (Tabelle oben). Vorgewählt nach den Regeln der Tabelle, jede Vorwahl lässt sich ändern. Mindestens ein Beleg muss gewählt sein.
- [ ] Schalter **„Fehler zum Finden einbauen“**, dazu eine Zahl 1–5 (Standard 3), nur sichtbar, wenn der Schalter an ist.

### Schritt 2 – Auftrag für die KI
- [ ] Die App erzeugt einen **Auftrag für die KI** zum Kopieren (Knopf „Auftrag kopieren“, danach wird „Weiter“ die grüne Aktion, wie bei den anderen Werkzeugen).
- [ ] Der Auftrag verlangt **ausgedachte** Firmen, Personen, Adressen und Kennzeichen. Echte Unternehmen werden nicht verwendet.
- [ ] Der Auftrag verlangt, dass alle Belege **zueinander passen** (gleiche Sendung, gleiche Gewichte, Packstücke, Daten, Beträge).
- [ ] Die Lehrkraft fügt die **Antwort der KI** in ein Feld ein und klickt „Weiter“.

### Schritt 3 – Prüfen und nachbessern
- [ ] Die App prüft die Antwort und zeigt eine **Vorschau aller Belege** in den festen Vorlagen.
- [ ] **Fehlende Pflichtfelder** (z. B. Empfänger im CMR) sind im Formular orange markiert, mit Text, was fehlt.
- [ ] **Unstimmigkeiten zwischen Belegen** werden gemeldet, mindestens: Bruttogewicht, Anzahl Packstücke, Absender/Empfänger, Datum, Rechnungssumme = Summe der Positionen + Umsatzsteuer.
- [ ] Jedes Feld lässt sich **direkt in der Vorschau** ändern. Danach wird erneut geprüft.
- [ ] Ist die Antwort gar nicht lesbar (falsches Format, leer), steht ein verständlicher Satz da und der Hinweis, die KI erneut zu fragen. Nichts geht verloren, was schon eingegeben wurde.
- [ ] Die **eingebauten Fehler** werden in dieser Prüfung nicht als Unstimmigkeit gemeldet, aber für die Lehrkraft in der Vorschau sichtbar gekennzeichnet („Absichtlicher Fehler 2 von 3“).

### Fehler zum Finden
- [ ] Ist der Schalter an, enthalten die Belege genau so viele Fehler wie eingestellt.
- [ ] Jeder Fehler ist **eindeutig** (genau ein Feld, ein klar richtiger Wert) und fachlich prüfbar (z. B. Gewicht weicht zwischen Lieferschein und CMR ab, falscher Incoterm, Rechenfehler in der Rechnung, fehlende Unterschrift/Feld).
- [ ] Die Lösung listet jeden Fehler mit **Beleg, Feld, falschem und richtigem Wert** und einem Satz Begründung.
- [ ] Die Lehrkraft kann einen einzelnen Fehler entfernen. Die Zahl passt sich an.

### Ergebnis: Lernsituation
- [ ] Das Ergebnis besteht aus: **Einstieg** (Situationsbeschreibung aus Sicht des Ausbildungsbetriebs), **Belegen**, **Arbeitsaufträgen** (3–8, passend zur Dauer) und **Erwartungshorizont/Lösungen** (je Auftrag, plus Fehlerliste).
- [ ] Die Sprache an die Azubis ist die **Sie-Form** (wie alles Schülermaterial der Werkzeugkiste).
- [ ] Das Ergebnis wird als **Material in „Meine Materialien“** gespeichert, mit Herkunft „Belege-Werkstatt“.

### Drucken / PDF
- [ ] „Drucken“ erzeugt druckfertige Seiten: jeder Beleg auf einer eigenen Seite, in A4, schwarz auf weiß, ohne Navigation.
- [ ] Es gibt getrennt **„Für Azubis drucken“** (ohne Lösungen, ohne Fehler-Kennzeichnung) und **„Lösungen drucken“**.

### Für Azubis (Link)
- [ ] Das Material lässt sich wie andere Materialien über **„Für Azubis (Link)“** teilen.
- [ ] Die Azubi-Ansicht zeigt Einstieg, Aufträge und Belege. Belege lassen sich **antippen und vergrößern** und sind am Handy lesbar (waagerecht scrollen im Beleg erlaubt, Seite nie).
- [ ] Lösungen und die Kennzeichnung der Fehler sind in der Azubi-Ansicht **nie** sichtbar, auch nicht im Quelltext der Seite.
- [ ] **Lösungen (Link)** funktionieren wie bei anderen Interaktiven Seiten (PROJ-151).

### In den Baukasten
- [ ] Über „Bearbeiten“ öffnet sich das Material im **Baukasten**. Einstieg und Aufträge sind normale Lehrtext-/Aufgaben-Blöcke.
- [ ] Jeder Beleg ist ein **eigener Block „Beleg“**, den man in der Seite verschieben, duplizieren und löschen kann. Die Felder eines Belegs lassen sich bearbeiten, das Aussehen der Vorlage nicht.

### Hilfe & Wörter
- [ ] Hilfetext für die neue Seite in `hilfe-texte.ts` (Wozu? · So geht’s · Begriffe). Knopfnamen wörtlich wie in der Oberfläche.
- [ ] Neue Begriffe („Beleg“, „Belege-Werkstatt“) folgen der Wörterliste. „Auftrag für die KI“ / „Antwort der KI“ wie überall.

## Edge Cases
- **Fall passt nicht zu den Belegen** (z. B. Luftfracht, aber CMR angehakt): Hinweis „CMR gilt für den Straßengüterverkehr“, die Lehrkraft darf trotzdem weitermachen.
- **KI erfindet echte Firmennamen** (z. B. eine bekannte Spedition): Die App kann das nicht sicher erkennen. Der Auftrag verlangt ausgedachte Namen, die Vorschau zeigt den Hinweis „Bitte prüfen Sie, dass keine echten Firmen oder Personen vorkommen“.
- **KI liefert weniger Belege als angehakt:** Die fehlenden Belege erscheinen als leere Vorlage mit Markierung „von der KI nicht geliefert“. Die Lehrkraft kann sie ausfüllen oder abwählen.
- **KI liefert mehr oder falsche Fehler** als bestellt: Die App zählt die gekennzeichneten Fehler und meldet die Abweichung. Die Lehrkraft entfernt oder ergänzt Fehler.
- **Sehr lange Feldinhalte** (z. B. Warenbeschreibung): Das Feld kürzt sichtbar nicht stillschweigend. Passt der Text nicht in die Vorlage, wird das Feld markiert („zu lang für den Beleg“).
- **Beträge und Zahlen** in deutscher Schreibweise (1.234,56 €). Werte in falschem Format werden umgerechnet, wo eindeutig, sonst markiert.
- **Lehrkraft verlässt die Seite in Schritt 3 mit ungespeicherten Änderungen:** Rückfrage über `useLeaveGuard`.
- **Material wird aus dem Regal kopiert** (PROJ-53): Belege und Fehlerliste kommen vollständig mit.
- **Druck am Handy:** Druck ist immer die A4-Fassung, auch wenn die Ansicht am Handy anders aussieht.

## Technical Requirements
- Keine bezahlte KI; kein neuer Anbieter.
- Belege sind in der Azubi-Ansicht und im Druck gleich (gleiche Vorlage, gleiche Werte).
- Lösungen und Fehler-Kennzeichnung nie in Daten, die an Azubis ausgeliefert werden.
- Vorlagen im hellen „Papier“-Look (`bg-white text-black`), wie es DESIGN.md für Papier-Ansichten erlaubt.
- Bedienung im Lehrkräfte-Bereich nach DESIGN.md (eine grüne Aktion, 44 px, Tokens).

## Abgrenzung (nicht Teil dieses Features)
- Tourismus-Belege (eigene Spec).
- Weitere Belege wie Zollanmeldung, Konnossement (B/L), Luftfrachtbrief (AWB), Lagerschein. Kommen später als Erweiterung, die Vorlagen-Liste ist dafür offen.
- Automatisches Korrigieren von Azubi-Antworten.
- Eigene Vorlagen der Lehrkraft gestalten.

## Offene Punkte für /architecture
- Wo die Belege gezeichnet werden (Werkzeugkiste-Kern in Python oder App) und wie ein Beleg-Block im Baukasten aussieht.
- Ob die Fehler von der KI oder von der App eingebaut werden. Fachlich wichtig ist nur: eindeutig und die Lösung stimmt (siehe AC).
- Fachliche Prüfung der Vorlagen (CMR-Felder, Rechnungsangaben) mit Opus vor dem Bau.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
