# PROJ-164: Belege-Werkstatt – Lernsituation mit echt aussehenden Belegen (Spedition)

## Status: Deployed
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
- **KI erfindet echte Firmennamen** (z. B. eine bekannte Spedition): Die App kann das nicht sicher erkennen. Der Auftrag verlangt ausgedachte Namen, die Vorschau zeigt den Hinweis „Bitte prüf, dass keine echten Firmen oder Personen vorkommen.“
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

### Das Bild im Großen
Die Belege-Werkstatt ist **ein weiteres Werkzeug** im vorhandenen Ablauf der Werkzeugkiste. Fast alles gibt es schon: Ablauf mit Auftrag für die KI, Speichern als Material, Baukasten, Für Azubis (Link), Lösungsblatt und Lösungen (Link). Neu sind nur drei Dinge:
1. **Ein neuer Block „Beleg“** mit festen Vorlagen. Er wird im Python-Kern (seite.py) gezeichnet, an genau einer Stelle. Dadurch sehen Azubi-Seite, Druck, Baukasten-Vorschau und Lösungsblatt immer gleich aus.
2. **Eine neue Eingabe „Fall“** statt Skript-Upload. Das funktioniert wie die Video-Eingabe bei „Video-Fragen“.
3. **Belege-Regeln:** prüfen, ob alles zusammenpasst, und Fehler einbauen.

```
Werkzeugkiste
+-- Kachel „Belege-Werkstatt“ (Gruppe Unterricht & Prüfung)
+-- Ablauf (vorhandene Ablauf-Seite)
|   +-- Schritt „Fall beschreiben“ (NEU, ersetzt Skript hochladen)
|   |   +-- Fall (Textfeld) · Verkehrsträger · national/grenzüberschreitend
|   |   +-- Belege zum Anhaken (vorgewählt nach Regeln, Hinweis bei Unpassendem)
|   |   +-- Fehler zum Finden: Schalter + Zahl 1–5
|   |   +-- Mehr Optionen: Stufe, Lernfeld, Dauer
|   +-- Schritt „Auftrag für die KI“ (vorhanden)
|   +-- Schritt „Antwort der KI“ (vorhanden) → Belege-Regeln laufen
+-- Baukasten (vorhanden) = Schritt „Prüfen und nachbessern“
    +-- Block „Beleg“ (NEU): Formular in der Seite, Felder in der Schublade bearbeitbar
    +-- Liste „Zu prüfen“ (vorhanden, PROJ-156): fehlende Felder, Widersprüche,
    |   „Keine echten Firmen?“-Hinweis
    +-- Kennzeichnung „Absichtlicher Fehler 2 von 3“ (nur im Modus Bearbeiten)
```

### Abweichung von der Spec (bewusst)
**Schritt 3 „Prüfen und nachbessern“ ist der Baukasten** und keine eigene neue Seite. Nach dem Einfügen der Antwort entsteht das Material sofort und öffnet sich im Baukasten. Die Befunde erscheinen dort in der vorhandenen Liste „Zu prüfen“. Ein Klick springt zum Feld. Das spart eine ganze Seite, und Lehrkräfte bearbeiten wie gewohnt. Ändert sich ein Feld, wird neu geprüft. Alle Akzeptanzkriterien aus Schritt 3 gelten unverändert, sie werden nur im Baukasten erfüllt.

### Datenmodell (in Worten)
- **Ablauf:** Der Fall, der Verkehrsträger, die gewählten Belege und die Fehlerzahl stehen in den Einstellungen des Ablaufs. Dort ist Platz für beliebige Einstellungen. **Keine Datenbank-Änderung nötig.**
- **Material:** Es ist eine normale Interaktive Seite, also das Baukasten-Format mit Kapiteln und Blöcken:
  - Kapitel „Ausgangssituation“ mit Lehrtext
  - Kapitel „Belege“ mit einem Block „Beleg“ je Beleg
  - Kapitel „Arbeitsaufträge“ mit Freitext-Aufgaben
- **Ein Block „Beleg“ enthält:** die Art (Speditionsauftrag, CMR, Lieferschein, Packliste, Rechnung, E-Mail), die Feldwerte der Vorlage (bei Rechnung und Packliste mit Positionen) und eine Liste der eingebauten Fehler. Jeder Fehler hält Feld, falschen Wert, richtigen Wert und eine Begründung fest.
- **Fehler entfernen** setzt den richtigen Wert zurück. Weil er gespeichert ist, ist das ohne KI möglich.

### Lösungen bleiben bei der Lehrkraft
- Der Kern schreibt beim Bauen der Azubi-Seite **nur die falschen Werte** in die Belege. Fehlerliste und Kennzeichnung kommen nie in die Seite, auch nicht in versteckte Daten.
- **Arbeitsaufträge** sind Freitext-Aufgaben mit einem neuen Schalter **„Musterlösung nur für Lehrkräfte“**. Ist er an, steht die Musterlösung nicht in der Seite, also gibt es auch keinen Aufdeck-Knopf. Sie erscheint nur im Lösungsblatt und in Lösungen (Link). Die Belege-Werkstatt setzt den Schalter immer. Derselbe Schalter ist ein erster Baustein für PROJ-138.
- Erwartungshorizont und Fehlerliste stehen im **Lösungsblatt** (PROJ-136). Es bekommt dafür einen Abschnitt „Fehler in den Belegen“.

### Technische Entscheidungen (mit Begründung)
| Entscheidung | Warum |
|---|---|
| **Belege werden im Kern gezeichnet** (eigene Vorlagen-Datei neben seite.py) | Seite, Druck, Vorschau und Lösungsblatt kommen schon heute aus dem Kern. So gibt es eine Vorlage statt vier. Der Druck nutzt die vorhandenen Druckregeln: A4, jeder Beleg auf eigener Seite, schwarz auf weiß. |
| **Die KI liefert eine fehlerfreie Fassung, Fehler baut die App ein** | Eine KI baut Fehler unzuverlässig ein (zu viele, zu wenige, mehrdeutig) und beschreibt sie in der Lösung manchmal falsch. Baut die App sie nach festen Regeln ein, ist jeder Fehler eindeutig und die Lösung stimmt immer. Die Zahl stimmt ebenfalls genau, und ein Fehler lässt sich entfernen. Die Fehler-Regeln sind fachlich: Gewicht im CMR weicht vom Lieferschein ab, Packstückzahl, Rechenfehler in der Rechnung, Incoterm passt nicht zum Fall, Datum vor dem Auftragsdatum, Pflichtfeld fehlt. Die App wählt passend zu den angehakten Belegen und verteilt die Fehler auf verschiedene Belege. |
| **Belege-Regeln als reine Regeln an einer Stelle in der App**, mit Tests | Prüfung („passt alles zusammen?“) und Fehler-Einbau brauchen dieselben Feldnamen. Bei Tabelle und Diagramm hat sich das bewährt: Die Regeln stehen in der App, die Grenzen sind im Kern gespiegelt. |
| **Auftrag für die KI im Kern**, wie bei den anderen Werkzeugen | Ein Ort für alle Aufträge. Die Prüfung „Auftrag zeichengleich“ bleibt möglich. Der Auftrag beschreibt die Felder jeder gewählten Vorlage und verlangt ausgedachte Namen sowie Werte, die zueinander passen. |
| **Neue Eingabeart „Fall“** neben Skript und Video | Der Ablauf kann schon heute unterschiedliche Eingaben. Ein dritter Fall ist wenig Aufwand und braucht keinen Skript-Upload und keine Text-Extraktion. |
| **Zahlen in deutscher Schreibweise**, Umrechnen nur, wenn es eindeutig ist | Steht so in der Spec. Unklare Werte werden zum Befund statt still umgerechnet. |
| **Vorlagen vor dem Bau fachlich prüfen (Opus)** | CMR (Felder 1–24 nach Musterformular), Pflichtangaben einer Rechnung nach § 14 UStG, übliche Felder eines Speditionsauftrags (ADSp). Fehler in einer festen Vorlage stecken in jeder Lernsituation. |

### Was angefasst wird
- **Kern:** Vorlagen und Zeichnen des Blocks „Beleg“ mit Druck, der Schalter „Musterlösung nur für Lehrkräfte“ beim Freitext, der Lösungsblatt-Abschnitt „Fehler in den Belegen“ und der Auftrag für die KI. Dazu Kern-Tests nach dem Muster von kern_tabelle_test.
- **App:**
  - Werkzeug-Eintrag mit Einstellungen
  - Schritt „Fall beschreiben“ in der Ablauf-Seite
  - Belege-Regeln (Vorwahl, Prüfung, Fehler einbauen und entfernen)
  - Formular des Beleg-Blocks in der Baukasten-Schublade
  - Befunde in „Zu prüfen“
  - Hilfetext und Wörter
- **Nicht angefasst:** Datenbank, Regal, Teilen, Azubi-Link und Lösungen (Link). Das funktioniert alles schon für jedes Material.

### Bau-Reihenfolge (drei Pakete, je einzeln testbar)
1. **Vorlagen und Block im Kern:** zuerst fachliche Prüfung der Vorlagen, dann Zeichnen und Druck. Zur Kontrolle gibt es eine statische Vorschau-Datei mit allen sechs Belegen in docs/vorschau.
2. **Werkzeug in der App:** Fall-Eingabe, Auftrag für die KI, Import, Belege-Regeln und Fehler-Einbau, Lösungsblatt-Abschnitt.
3. **Baukasten:** Beleg-Formular in der Schublade, Befunde in „Zu prüfen“, Kennzeichnung der Fehler, Schalter beim Freitext.

### Abhängigkeiten (Pakete)
Keine neuen Pakete, weder in der App noch im Kern.

### Risiken
- **Kern-Deploy:** Der Kern-Zweig `vercel-kern` hat ungesicherte fremde Änderungen (siehe Notiz „Kern-Deploy aus Kopie“). Er wird wie gewohnt aus einer Kopie deployt.
- **KI-Antwort im falschen Format:** Dafür gibt es die vorhandene Fehlerbehandlung beim Einfügen. Fehlende Belege werden als leere Vorlage mit Befund angelegt (Edge Case der Spec).
- **Belege am Handy:** Ein CMR ist breit. In der Azubi-Ansicht scrollt der Beleg in sich, und ein Tippen vergrößert ihn. Die Seite scrollt nie seitlich.

## Umsetzung Backend (2026-12-18)

### Kern (`~/Schule/Werkzeugkiste`, Zweig `vercel-kern`, noch nicht deployt)
- **Vorlagen:** `belege_vorlagen.json` ist die eine Quelle für alle sechs Belege (Speditionsauftrag mit ADSp-2017-Fußzeile, CMR Felder 1–24, Lieferschein, Packliste mit Summen, Rechnung mit allen Pflichtangaben nach § 14 UStG, E-Mail). Je Feld: Name, Pflicht, Breite im 12er-Raster, Höchstlänge, Art (Zahl, Betrag, Datum, Unterschrift). Die App hat eine Kopie (`src/lib/werkzeugkiste-belege-vorlagen.json`); ein Test vergleicht beide.
- **Block `beleg`** (`belege.py`): zeichnet den Beleg als Papier mit „Vergrößern“ (Vollbild, Esc), scrollt am Handy in sich, im Druck je Belegkapitel eine neue Seite. Nur in der Baukasten-Vorschau: „Absichtlicher Fehler n von m“, „fehlt“, „zu lang für den Beleg“. Die Azubi-Seite enthält weder Fehlerliste noch Kennzeichnung (Test).
- **Freitext „Musterlösung nur für Lehrkräfte“** (`nur_lehrkraft`): kein Aufdecken-Knopf, keine Lösungsbox in der Azubi-Seite; Musterlösung nur in der Vorschau und im Lösungsblatt.
- **Lösungsblatt:** neuer Abschnitt „Fehler in den Belegen“ (Nr., Beleg, Feld, steht im Beleg, richtig, Begründung).
- **Werkzeug `belege`:** `POST /api/einlesen-fall` (Fall 20–1.000 Zeichen als Einlesung), eigener Auftrag für die KI (ausgedachte Firmen, `.example`-Adressen, Belege passen zueinander, keine Fehler, deutsche Zahlen, Umsatzsteuer national 19 % bzw. grenzüberschreitend § 4 Nr. 3 UStG, Sie-Form, Zahl der Aufträge nach Dauer), `POST /api/belege-umwandeln` macht aus der Antwort eine Seite (Ausgangssituation, Belege in gewählter Reihenfolge, Arbeitsaufträge als Freitext nur für Lehrkräfte). Nicht gelieferte Belege werden leer angelegt, Fehler der KI verworfen, nicht bestellte Belege weggelassen.
- Prüfstelle, Abwechslungsprüfung und Vorschau-Liste kennen `beleg` als reinen Lese-Block. Ein Vorschau-Prüfwert (`kern_vorschau_marken_test`) wurde mit Begründung neu gesetzt.

### App
- **`src/lib/werkzeugkiste-belege.ts`:** Vorlagen, Zahlen und Daten lesen/schreiben (deutsch), Fall prüfen, Vorwahl der Belege und Hinweise (CMR nur Straße), **Belege prüfen** (Pflichtfelder, zu lang, Gewicht/Packstücke/Absender/Empfänger/PLZ über alle Belege, Datumsfolge, Packlisten-Summen, Rechnung: Positionen, Netto, Satz, Umsatzsteuer, Brutto, Steuerhinweis bei 0 %, Fehlerzahl soll/ist, Hinweis auf echte Firmen), **Fehler zum Finden einbauen** (feste Regeln: Gewicht, Packstücke, Rechenfehler, Umsatzsteuer, Datum, fehlendes Pflichtfeld, Postleitzahl; wiederholbar über die Ablauf-ID, verschiedene Belege bevorzugt), Fehler entfernen, Arbeitsauftrag „Fehler finden“ mit Musterlösung pflegen.
- **`src/lib/werkzeugkiste-belege-server.ts`:** Umwandeln im Kern → Fehler einbauen → zurück in YAML.
- **Werkzeug „Belege-Werkstatt“** in `werkzeugkiste.ts` (Gruppe Unterricht, Eingabe „Fall“, Format Seite, Felder Verkehrsträger, national/grenzüberschreitend, Belege, Fehler an/aus, Fehlerzahl 1–5, Stufe, Lernfeld, Dauer). **`aktiv: false`**, bis das Frontend steht.
- **Routen:** `POST /ablaeufe` nimmt `{ werkzeug: 'belege', fall, einstellungen }` an (Schritt 2, Kennzahlen mit `fall`); `POST /ablaeufe/:id/pruefen` wandelt um, baut Fehler ein und hängt die Belege-Befunde vor die Befunde des Kerns; Baukasten-Vorschau und „Änderungen übernehmen“ zeigen die Belege-Befunde in „Zu prüfen“. Kein Wechsel zu anderen Werkzeugen, keine Kopie, kein „Anderes Werkzeug“ (eigener Fall nötig). Baukasten für `belege` freigegeben.
- **Tests:** `werkzeugkiste-belege.test.ts` (36), `api/admin/werkzeugkiste/belege.test.ts` (13: Anlegen, 400/401, Aufräumen, Prüfen mit/ohne Fehler, unlesbare Antwort, Sperren), Kern `kern_belege_test.py` (20) und alle übrigen Kern-Tests grün.

### Abweichungen
- **Incoterm-Fehler weggelassen:** Ein falscher Incoterm ist nicht eindeutig „falsch“ (mehrere Klauseln können passen); die übrigen Regeln reichen für 1–5 Fehler.
- **Lernfeld als Freitext `lernfeld_text`:** Das vorhandene Feld `lernfeld` ist an die Lernfeld-Liste des Kerns gebunden und zu kurz.
- **Umwandeln im Kern, Fehler und Prüfung in der App:** Der Kern liest YAML ohnehin; Fehler-Einbau und Belege-Regeln brauchen dagegen die Oberfläche (Entfernen, Befunde) und liegen deshalb in TypeScript.
- **Katalog im Baukasten noch ohne `beleg`:** Katalog-Eintrag, Typname, Formular und Skizze kommen mit Paket 3; bis dahin nimmt der Katalog-Abgleichstest `beleg` ausdrücklich aus.

### Offen für /frontend
Fall-Schritt (Eingabe, Vorwahl, Hinweise), Einstellungen, Beleg-Formular in der Schublade, Katalog-Eintrag + Skizze, Fehler entfernen, Schalter „Musterlösung nur für Lehrkräfte“ beim Freitext, Hilfetext, dann `aktiv: true`. Kern-Deploy aus Kopie vor dem Livegang.

## Umsetzung Frontend (2026-12-19)

- **Schritt „Fall beschreiben“** (`schritt-fall.tsx`, `ablauf-neu.tsx`): Fall (20–1.000 Zeichen, Zähler, Hinweis erst nach Verlassen des Felds), Verkehrsträger, Transport, Belege zum Anhaken, Fehler-Schalter mit Zahl 1–5, „Mehr Optionen“ (Stufe, Lernfeld, Dauer). Die Belege sind nach Fall, Verkehrsträger und Transport vorgewählt, bis die Lehrkraft selbst anhakt. Unpassendes (CMR bei Luft) zeigt einen Hinweis, Weitermachen bleibt möglich. Der Ablauf entsteht mit `legeFallAblaufAn` und öffnet Schritt 2 (Einstellungen, dort weiter änderbar).
- **Schritt 1 eines angelegten Ablaufs** zeigt den gespeicherten Fall mit „Anderer Fall“ (`FallErgebnis`).
- **Beleg-Formular** in der Baukasten-Schublade (`editor-formulare-beleg.tsx`): Felder der Vorlage, Pflichtfeld- und „zu lang“-Hinweise, Positionen als Liste, Liste der absichtlichen Fehler mit „Entfernen“ (über `fehlerEntfernen`, Auftrag und Lösung ziehen mit). Typname „Beleg“ ergänzt.
- **Freitext:** Schalter „Musterlösung nur für Lehrkräfte“ im Formular.
- **Hilfetext** „Belege für eine Lernsituation erstellen“ unter Werkzeugkiste: Werkzeuge. **Werkzeug `belege` ist `aktiv: true`.**
- **Tests:** `editor-formulare-beleg.test.tsx` (4); Werkzeug- und Katalogtests angepasst (12 aktive Werkzeuge, `beleg` ist kein Katalog-Eintrag).

### Abweichungen
- **Kein Katalog-Eintrag und keine Skizze für `beleg`:** Belege entstehen nur aus der Werkstatt (Verschieben, Duplizieren, Löschen gehen wie bei jedem Block). Der Katalog-Abgleichstest nimmt `beleg` ausdrücklich aus.
- **Kein Assistent „Schritt für Schritt“** für die Werkstatt (nicht in `HILFE_WERKZEUGE`), damit er nicht die Skript-Hilfe zeigt.
- **Nicht gebaut:** Sprung vom Befund in „Zu prüfen“ zum einzelnen Feld (der Klick wählt den Beleg), „Für Azubis drucken“/„Lösungen drucken“ als eigene Knöpfe (Druck läuft über die vorhandene Seiten-Druckfunktion).

### Offen
Browser-Prüfung (Handy/Laptop), Kern-Deploy aus Kopie vor dem Livegang, `npm run hilfe:leseseite`.

## QA Test Results

**Datum:** 2026-12-19 · **Prüfer:** QA (Claude, Opus) · **Stand:** Commit 316e12a + ungesicherte Frontend-Änderungen; Kern `vercel-kern` a7d0d12 (nicht deployt)

**Wie geprüft:** Statische Durchsicht von Regeln, Routen, Oberfläche und Kern (`belege.py`), Probeläufe der Regeln mit Testdaten, automatische Tests. **Kein Browser-Test:** Dev-Server und Playwright laufen auf diesem Rechner nicht (Absturzgefahr). Handy/Laptop, Druck und Browser-Vielfalt muss die Lehrkraft selbst durchklicken.

### Automatische Tests
| Lauf | Ergebnis |
|---|---|
| `npx vitest run` (alle) | 469 Dateien, 6.636 Tests grün |
| `werkzeugkiste-belege.test.ts` (+2 QA-Tests) | 38 grün |
| `tsc --noEmit` | ohne Fehler |
| ESLint (Werkzeugkiste, Belege, Routen) | 0 Fehler, 6 Warnungen nur in älteren Dateien |
| Kern: `kern_belege_test`, `kern_loesungsblatt_test`, `kern_vorschau_marken_test`, `kern_sicherheit_test` | 20 / 39 / 9 / 8 grün |
| E2E (Playwright) | nicht ausgeführt (siehe oben) |

### Akzeptanzkriterien
| Bereich | Ergebnis |
|---|---|
| Einstieg (Kachel, Gruppe, Beschreibung, für alle sichtbar) | ✅ |
| Schritt 1: Fall 20–1.000 Zeichen mit Beispiel | ✅ |
| Schritt 1: Verkehrsträger (5 → Dropdown), national/grenzüberschreitend | ✅ (Knopfleiste wie bei allen Werkzeugen statt `AdminSegmented`) |
| Schritt 1: Stufe, Lernfeld, Dauer optional | ✅ |
| Schritt 1: Belege angehakt nach Tabelle, mindestens einer | ✅ (letztes Häkchen lässt sich nicht lösen) |
| Schritt 1: Schalter „Fehler zum Finden“ + Zahl 1–5 | ⚠️ funktioniert, steckt aber unter „Mehr Optionen“ (BUG-5) |
| Schritt 2: Auftrag kopieren, ausgedachte Namen, Belege passen zueinander, Antwort einfügen | ✅ (Kern-Auftrag geprüft) |
| Schritt 3: Vorschau, fehlende Pflichtfelder, Widersprüche (Gewicht, Packstücke, Namen, Datum, Rechnungssumme) | ✅ (im Baukasten, bewusste Abweichung) |
| Schritt 3: Felder direkt ändern, erneut prüfen | ✅ |
| Schritt 3: unlesbare Antwort → verständlicher Satz, nichts verloren | ✅ |
| Schritt 3: eingebaute Fehler nicht als Widerspruch, aber „Absichtlicher Fehler n von m“ | ✅ |
| Fehler: genau so viele wie eingestellt | ❌ bei nationalem Fall nicht erreichbar (BUG-2) |
| Fehler: eindeutig, Lösung mit Beleg, Feld, falsch, richtig, Begründung | ⚠️ ja, außer bei Zahlen mit Leerzeichen (BUG-3) |
| Fehler: einzeln entfernen, Zahl passt sich an | ✅ über „Entfernen“; ❌ beim Löschen eines ganzen Belegs (BUG-1) |
| Ergebnis: Einstieg, Belege, 3–8 Aufträge, Erwartungshorizont, Sie-Form, Material mit Herkunft | ✅ |
| Drucken: A4, je Beleg eine Seite, schwarz auf weiß | ✅ (Druckregeln im Kern; nicht am Gerät geprüft) |
| Drucken: getrennte Knöpfe „Für Azubis drucken“ / „Lösungen drucken“ | ⚠️ nicht gebaut, Weg über Seite + Lösungsblatt (BUG-7) |
| Für Azubis (Link), vergrößern, waagerecht im Beleg scrollen | ✅ im Code; Handy nicht geprüft |
| Lösungen und Kennzeichnung nie in der Azubi-Seite (auch nicht im Quelltext) | ✅ Kern schreibt nur falsche Werte, `fehler` und `nur_lehrkraft`-Lösung fehlen (Kern-Test) |
| Lösungen (Link) | ✅ (Lösungsblatt mit Abschnitt „Fehler in den Belegen“) |
| Baukasten: Beleg-Block verschieben, duplizieren, löschen, Felder bearbeitbar | ✅ (aber BUG-1) |
| Hilfetext, Wörter | ✅; `npm run hilfe:leseseite` noch offen |

### Edge Cases
| Fall | Ergebnis |
|---|---|
| CMR bei Luft | ✅ Hinweis, Weitermachen möglich |
| Echte Firmen | ✅ Auftrag verlangt erfundene Namen, Hinweis in „Zu prüfen“ |
| KI liefert weniger Belege | ✅ leere Vorlage mit Markierung; ❌ Markierung verschwindet nie (BUG-4) |
| KI liefert Fehler | ✅ werden verworfen, die App baut selbst ein |
| Sehr lange Feldinhalte | ✅ „zu lang für den Beleg“ |
| Zahlen in falschem Format | ⚠️ englische Schreibweise ok, Leerzeichen als Tausendertrenner nicht (BUG-3) |
| Seite verlassen mit ungespeicherten Änderungen | ✅ Baukasten speichert selbst |
| Kopie aus dem Regal | ✅ `fehler` stehen im Block und kommen mit |

### Gefundene Fehler

**BUG-1 (Medium) – Auftrag „Fehler finden“ veraltet nach Löschen, Duplizieren oder Verschieben eines Belegs**
`fehlerAuftragAktualisieren` läuft nur beim Einbauen und bei „Entfernen“. Löscht die Lehrkraft einen Beleg mit Fehlern, steht im Auftrag an die Azubis weiter „In den Belegen sind 3 Fehler versteckt“, obwohl es nur noch 2 sind (im Probelauf bestätigt). Die Musterlösung nennt den gelöschten Fehler. Beim Duplizieren wird die Zahl zu klein, beim Verschieben passen die Nummern der Lösung nicht mehr zur Kennzeichnung „Absichtlicher Fehler n von m“. „Zu prüfen“ meldet nichts, weil Baukasten-Vorschau und „Änderungen übernehmen“ ohne `fehlerSoll` prüfen.
*Nachstellen:* 3 Fehler einbauen → im Baukasten den CMR löschen → Auftrag lesen.
*Vorschlag:* beim Speichern des Entwurfs (oder in Vorschau/Übernehmen) `fehlerAuftragAktualisieren` laufen lassen, oder in `pruefeBelege` die Zahl im Auftrag mit der tatsächlichen Zahl vergleichen.

**BUG-2 (Medium) – Bei nationalem Fall weniger Fehler als bestellt, und alle in der Rechnung**
Vorwahl national = Speditionsauftrag, Lieferschein, Rechnung, E-Mail. Gewicht-, Packstück- und PLZ-Regeln brauchen 3 Belege mit dem Wert, es gibt aber nur 2. Bei 5 bestellten Fehlern werden 4 eingebaut, **alle in der Rechnung** (Umsatzsteuer, Rechenfehler, Steuernummer, Rechnungsdatum), bei jedem Startwert. Die Abweichung wird gemeldet („Bestellt waren 5 …“), aber AC „genau so viele“ und das Ziel „verschiedene Belege“ sind verfehlt. Das ist der häufigste Fall (Standard ist „national“).
*Vorschlag:* Regeln für zwei Belege, bei denen ein dritter Wert die Wahrheit festlegt (z. B. Lieferschein-Positionen, Auftragsnummer, Liefertermin vor Ladedatum, fehlende Unterschrift im Speditionsauftrag), oder schon in Schritt 1 sagen, wie viele Fehler mit der Auswahl gehen.

**BUG-3 (Medium) – Zahlen mit Leerzeichen als Tausendertrenner werden falsch gelesen**
`leseZahl('ca. 12 600 kg')` = 12, `leseZahl('1 850,00 €')` = 1 (im Probelauf bestätigt). Folgen: falsche Widersprüche in „Zu prüfen“ („Menge × Einzelpreis ist 1.850,00 €, nicht 1,00 €“). Schreibt die KI alle Gewichte so, baut die Gewicht-Regel einen Fehler auf Basis von 12 ein: Der Beleg zeigt „22 600 kg“, die Lösung sagt „nennen 12“. Das Leerzeichen (auch geschütztes) ist nach DIN 5008 üblich.
*Vorschlag:* Leerzeichen/geschütztes Leerzeichen zwischen Zifferngruppen als Tausendertrenner lesen und beim Ersetzen das ganze Zahlwort ersetzen.

**BUG-4 (Low) – „Von der KI nicht geliefert“ verschwindet nie**
Füllt die Lehrkraft einen leer angelegten Beleg aus, bleibt `nicht_geliefert` stehen: „Zu prüfen“ zeigt weiter „Wichtig: … von der KI nicht geliefert“, die Vorschau den Hinweis, und fehlende Pflichtfelder dieses Belegs werden nicht gemeldet. Wegbekommen nur über den Quelltext.
*Vorschlag:* Markierung entfernen, sobald ein Feld ausgefüllt ist (oder Knopf „Fertig ausgefüllt“).

**BUG-5 (Low) – Schalter „Fehler zum Finden“ versteckt unter „Mehr Optionen“**
Spec und Tech Design sehen ihn direkt in Schritt 1 vor, „Mehr Optionen“ nur für Stufe, Lernfeld, Dauer. Der Hilfetext fordert zum Einschalten auf, der Schalter ist aber erst nach Aufklappen sichtbar.

**BUG-6 (Low) – Sie und du gemischt im Lehrkräfte-Bereich**
Der Lehrkräfte-Bereich duzt. Neue Texte siezen: „Bitte beschreiben Sie den Fall …“ (direkt neben „Du kannst trotzdem weitermachen.“), „Bitte prüfen Sie, dass keine echten Firmen …“, alle Befunde aus `pruefeBelege`, im Beleg-Formular „Füllen Sie …“, „Nur Sie sehen sie“, Freitext-Hinweis, Routen-Fehler „Bitte versuchen Sie es erneut“. Die Spec zitiert „Bitte prüfen Sie …“ wörtlich – dann bitte die Spec auch anpassen.

**BUG-7 (Low) – Kleine Lücken in der Bedienung (teils dokumentierte Abweichungen)**
- Keine eigenen Knöpfe „Für Azubis drucken“ / „Lösungen drucken“ (Weg über Seite und Lösungsblatt).
- Klick auf einen Befund springt zum Beleg, nicht zum Feld.
- Ist ein Pflichtfeld absichtlich leer (Regel „pflichtfeld“), zeigt das Formular „Pflichtfeld, hier fehlt noch etwas“ statt „Hier steckt ein absichtlicher Fehler“. Das verleitet zum Ausfüllen, danach meldet „Zu prüfen“ einen geänderten Fehler.
- Fehler in Positionen (Rechenfehler) sind im Formular bei der Position nicht gekennzeichnet.

### Sicherheit (Red Team)
- ✅ Anlegen nur mit `requireTeacherOrAdmin`, Werkzeug muss freigeschaltet und vom Typ „Fall“ sein, Fall 20–1.000 Zeichen serverseitig, Einstellungen höchstens 100 Zeichen je Feld, unbekannte Felder fallen über `einstellungenFuerWechsel` weg.
- ✅ Fehlerliste, Kennzeichnung und Lösungen der Aufträge stehen nicht in der Azubi-Seite (Kern-Test `kern_belege_test`).
- ✅ Lösungstext wird in `fehlerLoesung` maskiert, im Kern alle Werte über `_esc`.
- ✅ Kein Wechsel zu anderen Werkzeugen, keine Kopie „anderes Werkzeug“.
- Keine neuen Datenbank-Tabellen oder RLS-Regeln.

### Vor dem Livegang beachten
- **Kern zuerst deployen** (aus Kopie, siehe Notiz „Kern-Deploy aus Kopie“): Das Werkzeug ist in der App `aktiv: true`, ohne neuen Kern schlagen `einlesen-fall` und `belege-umwandeln` fehl.
- `npm run hilfe:leseseite`.
- Browser-Prüfung durch die Lehrkraft: Handy (Beleg vergrößern, waagerecht scrollen), Druck A4, Azubi-Link, Lösungen (Link).

### Korrekturen (2026-12-19, nach der QA)
| Fehler | Behoben durch |
|---|---|
| BUG-1 | `fehlerAuftragAbgleichen` läuft nach jeder Änderung im Baukasten (`use-editor-zustand`) und vor dem Bauen in „Änderungen übernehmen“. Zahl und Lösung folgen Löschen, Duplizieren und Verschieben. Abgeglichen wird über eine Prüfsumme der Fehler (`belege_fehlerstand`): Eigener Text der Lehrkraft bleibt, solange sich die Fehler nicht ändern. Ein von der Lehrkraft gelöschter Auftrag wird nicht neu angelegt. |
| BUG-2 | Neue Regeln **Lieferdatum** (Lieferschein), **Ladedatum** (Speditionsauftrag) und **Empfänger fehlt** (Lieferschein/Speditionsauftrag). Jeder Vorschlag nennt die Felder, die ihn beweisen. Ein Fehler darf diese Felder nicht verfälschen, so bleibt jeder Fehler eindeutig. Die Auswahl probiert bis zu 24 fest gesetzte Reihenfolgen und nimmt die beste: zuerst die bestellte Zahl, dann möglichst viele Belege. National (Speditionsauftrag, Lieferschein, Rechnung) gehen jetzt 5 Fehler auf 3 Belegen. |
| BUG-3 | `leseZahl` liest Leerzeichen, geschütztes und schmales Leerzeichen als Tausendertrenner. `ersetzeZahl` behält den Trenner („12 600 kg“ → „12 900 kg“). |
| BUG-4 | Wird ein Feld oder eine Position eines nicht gelieferten Belegs ausgefüllt, fällt `nicht_geliefert` weg. |
| BUG-5 | Im Schritt „Fall beschreiben“ stehen „Fehler zum Finden einbauen“ und „Anzahl Fehler“ direkt. Im Werkzeug bleiben sie unter „Mehr Optionen“, weil höchstens drei Einstellungen direkt stehen (Test). |
| BUG-6 | Texte an die Lehrkraft duzen jetzt (Fall-Prüfung, Hinweis auf echte Firmen, Beleg-Formular, Routen-Fehler, Kern-Hinweis `_NOCHMAL`). Was die Azubis lesen, bleibt in der Sie-Form. |
| BUG-7 | Knopf „Lösungen drucken“ im Lösungen-Fenster, Hilfetext nennt beide Druckwege (Seite für Azubis, Lösungen). Ein Klick auf einen Befund mit Feld öffnet die Schublade mit dem Cursor im Feld. Absichtliche Fehler stehen im Formular vor „fehlt noch etwas“ und sind auch bei Positionen gekennzeichnet. |

Tests: 12 neue (Regeln, Formular, Fall-Schritt). Vitest 6.648 grün, `tsc` und ESLint ohne Befund, Kern `kern_belege_test` grün, `npm run hilfe:leseseite` erledigt. **Kern-Änderung** (`belege.py`, ein Satz) ist noch nicht committet und geht mit dem Kern-Deploy aus.

### Ergebnis
- Kriterien: Großteil erfüllt; 2 nicht erfüllt (genaue Fehlerzahl national, Zahl nach Löschen), 3 teilweise.
- Fehler: 0 Critical, 0 High, 3 Medium, 4 Low.
- **Produktionsreif: JA, mit Einschränkung.** Keine Critical/High-Fehler. BUG-1 bis BUG-3 sollten vor dem Einsatz im Unterricht behoben werden, weil sie Azubis falsche Aufgaben (falsche Fehlerzahl) oder der Lehrkraft falsche Lösungen geben können.

### Nachprüfung (2026-12-19)
Korrekturen BUG-1 bis BUG-7 gegen den Stand 2a5974b geprüft: `tsc` ohne Fehler, Vitest (Belege, Werkzeugkiste-API, Werkzeugkiste-Komponenten) 80 Dateien / 1.416 Tests grün, Kern `kern_belege_test` OK (Kern jetzt committet: c5ab5bb). Keine duzend/siezend vermischten Texte mehr in den Belege-Dateien gefunden. Kein Browser-Test (Dev-Server nicht erlaubt).
**Produktionsreif: JA.** 0 Critical, 0 High, 0 offene Medium. Vor dem Livegang: Kern zuerst deployen, dann Browser-Prüfung durch die Lehrkraft (Handy, Druck A4, Azubi-Link, Lösungen-Link).

## Deployment
**Deployed: 2026-12-19** · https://spedilern.vercel.app (Tag v1.164.0-PROJ-164)
- Kern zuerst: `werkzeugkiste-kern` aus sauberer Kopie (Stand c5ab5bb), `/api/gesund` ok, `einlesen-fall` ohne Kennwort 401.
- App per CLI aus sauberem Worktree, Ready. Keine Migrationen. Routen ohne Login: 401.
- Offen: Browser-Prüfung durch die Lehrkraft (Handy, Druck A4, Azubi-Link, Lösungen-Link) und Praxistest mit echter KI.
