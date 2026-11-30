# PROJ-135: Farben mit fester Bedeutung, weniger Pillen & ein Anlegen-Muster (Phase 6, Teil 1)

## Status: Deployed
**Created:** 2026-11-28
**Last Updated:** 2026-11-30

## Worum es geht
Phase 6 aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md), Teil 1 von 6. Heute ist im Lehrkräfte-Bereich fast alles grün: die Hauptaktion, der aktive Menüpunkt, das gewählte Segment, der aktive Reiter, die Zähler im Menü, Schalter, Erfolg und Status. Grün steht 747-mal in 148 Dateien. Eine Lehrkraft erkennt deshalb nicht, **was sie als Nächstes tun soll**. Dazu kommen Bereichs-Pillen in jeder Zeile, obwohl oben schon ein Bereich gewählt ist, und das Anlegen sieht überall anders aus (Dialog, Seite, Assistent, Dialog im Dialog).

Dieses Feature legt fest, wofür jede Farbe steht, und setzt das im ganzen Bereich um. Gleiches gilt für Pillen und das Anlegen.

**Befunde (aus dem Plan):** B83 (Grün für alles), B85 (Anlegen uneinheitlich), B86 (zu viele Pillen), B87 (Wichtiges klein und grau).

## Entscheidungen (Nutzer, 2026-11-28)
- **E1 – Zuschnitt:** Phase 6 wird in sechs Features geteilt: 1) Farben, Pillen und Anlegen-Muster (dieses Feature), 2) Listen und Filter, 3) Hilfe, Erste Schritte und Suche, 4) Werkzeugkiste klarer, 5) Schüleransicht für Lehrkräfte, 6) Tempo. Dieses Feature kommt zuerst, weil die anderen auf den Farbregeln aufbauen.
- **E2 – Was grün bleibt:** die Hauptaktion, Erfolgsmeldungen, die Status „läuft“ und „fertig“, eingeschaltete Schalter und der Tastatur-Fokus. **Neutral** werden der aktive Menüpunkt, das gewählte Segment, der aktive Reiter und die Zähler im Menü.
- **E3 – Umfang:** der ganze Bereich unter `/admin`, auch Werkzeugkiste und Baukasten. Für den Baukasten gilt **A1** (2026-11-30): Die Leiste in der Vorschau bleibt blau, Schublade und Dialoge folgen der Farbregel.
- **E4 – Bereichs-Pille:** erscheint in Listen und Karten nur, wenn oben „Alle Bereiche“ gewählt ist.
- **E5 – Anlegen:** Die Regel kommt in DESIGN.md, und alle Fälle von „Dialog im Dialog“ werden umgebaut. Zu lange Dialoge, die eigentlich eine Seite sein müssten, kommen auf eine Liste für später.

## Dependencies
- Baut auf: PROJ-45 (Farb-Tokens `ws-*`), PROJ-83 (AdminSegmented, AdminTabs, AdminRowActions), PROJ-130 (Bereichs-Umschalter), PROJ-118 (Baukasten-Quelle `bedien-design.ts`)
- Vor: die übrigen fünf Features aus Phase 6. Sie benutzen die Farbregeln von hier.
- Nicht betroffen: die Schülerseite (Phase 7) und die Papier-Ansichten (Druck, QR-Code bleiben `bg-white text-black`).

## User Stories
- Als **Lehrkraft, die die App nicht kennt**, will ich auf jeder Seite sofort sehen, welcher Knopf die Hauptaktion ist, damit ich ohne Suchen weiterkomme.
- Als **Lehrkraft** will ich, dass Grün immer dasselbe bedeutet („das ist die Aktion“ oder „das hat geklappt“), damit ich Farben nicht jedes Mal neu deuten muss.
- Als **Lehrkraft mit einem gewählten Bereich** will ich nicht in jeder Zeile „Spedition“ lesen, damit die Listen ruhiger werden und das Wichtige auffällt.
- Als **Lehrkraft** will ich, dass Anlegen überall gleich funktioniert (Kurzes im Dialog, Langes auf einer Seite mit Schritten), damit ich nie in einem Dialog über einem Dialog lande und den Faden verliere.
- Als **Lehrkraft am Handy oder am Beamer** will ich, dass wichtige Angaben (Titel, Datum, Status) gut lesbar sind und nicht klein und grau, damit ich sie auch aus der Entfernung erkenne.
- Als **Entwickler** will ich, dass ein Test fehlschlägt, wenn jemand Grün wieder für „aktiv“ oder „gewählt“ benutzt, damit die Regel nicht schleichend verloren geht.

## Acceptance Criteria

### A. Farbregel festgeschrieben
- [ ] `docs/DESIGN.md` (Abschnitt Lehrkräfte-Bereich) bekommt eine Tabelle **„Farbe = Bedeutung“**:
  - **Grün:** Hauptaktion (höchstens eine je Seitenkopf, wie bisher), Erfolg (Toast, Häkchen), Status „läuft“ und „fertig“, Schalter an, Tastatur-Fokus.
  - **Neutral** (`ws-text` auf `ws-raised`, Rand `ws-muted`): aktiver Menüpunkt, gewähltes Segment, aktiver Reiter, Zähler, Auswahl in Listen.
  - **Blau:** Info und Links.
  - **Orange:** Warnung, „Vertretung fehlt“, „wartet auf dich“.
  - **Rot:** nur Fehler, Löschen und wirklich Dringendes.
  - **Gold:** nur Auszeichnungen.
- [ ] Die Regel steht auch im Plan unter Phase 6 als „umgesetzt in PROJ-135“.

### B. Neutral statt grün (B83)
- [ ] Der aktive Menüpunkt in der Seitenleiste und in der Handy-Schublade ist neutral hervorgehoben (Fläche `ws-raised`, Schrift `ws-text`, halbfett). Er bleibt deutlich vom nicht aktiven Punkt unterscheidbar, auch ohne Farbe (Fläche und Schriftstärke).
- [ ] Das gewählte Segment in `AdminSegmented` ist neutral. Wählbar und gewählt unterscheiden sich mit einem Kontrast von mindestens 3 : 1 (WCAG 1.4.11, Nicht-Text-Kontrast), in Hell und Dunkel.
- [ ] Der aktive Reiter in `AdminTabs` wird mit einer Linie in `ws-text` unterstrichen, nicht mehr grün.
- [ ] Die Zähler im Menü (z. B. neue Meldungen) sind neutral. Ein Zähler, der „wartet auf dich“ bedeutet, ist orange.
- [ ] Zeilenaktionen (Bearbeiten-Symbol und `⋯`) sind Umriss- oder Geister-Knöpfe, nie gefüllt grün.
- [ ] Ausgewählte Zeilen (Checkbox) sind neutral hervorgehoben, nicht grün.
- [ ] Grün gefüllt ist auf jeder Seite höchstens **ein** Knopf: die Hauptaktion. Weitere Aktionen sind `variant="outline"`. Das gilt auch in Dialogen: dort ist der bestätigende Knopf grün, „Abbrechen“ ist Umriss.
- [ ] Erfolgsmeldungen, Häkchen und die Status „läuft“ und „fertig“ bleiben grün.
- [ ] Rot erscheint nur bei Fehlern, beim Löschen (im `⋯`-Menü unten, im `AlertDialog`) und bei Dringendem. Wo Rot heute nur Aufmerksamkeit erzeugt, wird es orange oder neutral.
- [ ] Baukasten (A1): `bedien-design.ts` und die blaue Leiste bleiben unverändert. Schublade, Dialoge und Kataloge rund um die Vorschau folgen der Farbregel.

### C. Weniger Pillen (B86)
- [ ] Die Bereichs-Pille (Spedition/Tourismus) erscheint in Listen, Tabellen und Karten nur, wenn oben „Alle Bereiche“ gewählt ist.
- [ ] Ist ein Bereich gewählt, fehlt die Pille. Auf Detailseiten steht der Bereich weiter als ruhige Zeile.
- [ ] Lange Fachnamen in Zeilen erscheinen als Kürzel (z. B. „BGP“). Der volle Name steht im `title` und wird von Screenreadern vorgelesen.
- [ ] Eine Zeile zeigt höchstens **zwei** Pillen. Was darüber hinausgeht, steht in der Detailansicht.
- [ ] Status-Pillen (Entwurf, Offen, Geschlossen, Freigegeben …) bleiben, folgen aber der Farbregel aus A.

### D. Wichtiges sichtbar (B87)
- [ ] Titel, Datum und Status einer Zeile stehen in `ws-text`, nicht in `ws-muted` oder `ws-faint`.
- [ ] `ws-muted` ist für Nebentext und Labels, `ws-faint` nur für Hinweise und Gruppentitel. Die DESIGN.md sagt das ausdrücklich.
- [ ] Die Hauptaktion steht im Seitenkopf rechts und ist der auffälligste Knopf der Seite. Filter und Suche sind nicht größer als die Hauptaktion. (Das Listen- und Filter-Muster selbst ist Teil 2 von Phase 6.)

### E. Ein Anlegen-Muster (B85)
- [ ] `docs/DESIGN.md` bekommt die Regel: **Kurz = Dialog** (bis etwa 5 Felder, ein Schritt). **Lang = eigene Seite mit Schritten** (wie „Leistungsnachweis anlegen“ aus PROJ-133). **Nie Dialog im Dialog.** Eine Rückfrage per `AlertDialog` (z. B. „Wirklich löschen?“) ist erlaubt.
- [ ] Alle Anlegen-Wege im Bereich sind in einer Liste in dieser Spec erfasst (Ort, heutige Form, Soll-Form).
- [ ] Jeder Fall, in dem ein Dialog einen zweiten Dialog öffnet (außer `AlertDialog` und der Ausnahme A3), ist umgebaut: Der zweite Schritt wird ein Schritt im selben Dialog, ein ausklappbarer Bereich oder eine eigene Seite.
- [ ] Dialoge, die nach der Regel eine Seite sein müssten (mehr als ein Schritt oder viele Felder), stehen auf der Liste „später“ in dieser Spec und im Plan. Sie werden in diesem Feature nicht umgebaut.

### F. Absicherung
- [ ] Ein Test schlägt fehl, wenn eine Datei unter `src/components/admin`, `src/app/admin` oder `src/components/werkzeugkiste` Grün für einen aktiven oder gewählten Zustand benutzt (z. B. `data-[active=true]:…ws-green`, `data-[state=on]:…ws-green`, `data-[state=active]:…ws-green`).
- [ ] Der bestehende Kontrast-Test `src/lib/workspace-theme.test.ts` deckt neue oder geänderte Tokens ab: Text mindestens 4,5 : 1, gewähltes Segment gegen nicht gewähltes mindestens 3 : 1.
- [ ] `bedien-design.test.tsx` läuft weiter grün.
- [ ] Im Plan sind B83, B85, B86 und B87 abgehakt (☑, oder ◐ mit Hinweis auf die Liste „später“).

## Edge Cases
- **Kein Grün mehr für „aktiv“, aber Tastatur-Fokus grün:** Fokus-Ring und aktiver Zustand dürfen nicht verwechselt werden. Der Fokus ist ein Ring, der aktive Zustand ist eine Fläche.
- **Farbenblindheit / Graustufen:** Aktiv, gewählt und Status müssen auch ohne Farbe erkennbar sein (Fläche, Schriftstärke, Unterstreichung, Symbol oder Text).
- **Seiten ohne Hauptaktion** (z. B. Änderungsprotokoll): Es gibt keinen grünen Knopf. Kein Knopf wird „zur Not“ grün.
- **Leere Liste:** Die Hauptaktion steht nur im Leerzustand (Regel aus PROJ-45). Dort ist sie grün, im Kopf fehlt sie.
- **Mehrere gleichwertige Aktionen** (z. B. „Freigeben“ und „Verlängern“ auf der Nachweis-Seite): Die Aktion, die der Ablauf als Nächstes erwartet, ist grün. Die anderen sind Umriss. Wechselt der Status, wechselt auch die grüne Aktion.
- **„Alle Bereiche“ gewählt, aber eine Liste hat nur Einträge eines Bereichs:** Die Pille erscheint trotzdem, weil die Regel am Umschalter hängt und nicht am Inhalt. So springt die Darstellung nicht beim Filtern.
- **Lehrkraft ohne Bereichs-Umschalter** (nur ein Bereich freigegeben): Sie hat immer einen Bereich gewählt, also erscheint nie eine Pille.
- **Fach ohne Kürzel:** Der Name wird mit „…“ gekürzt, der volle Name steht im `title`.
- **Dialog im Dialog, der fachlich nötig scheint** (z. B. „Neue Notenschlüssel-Vorlage“ beim Anlegen): Er wird ein ausklappbarer Bereich im selben Schritt. Danach ist die neue Vorlage gleich ausgewählt.
- **Hell und Dunkel:** Jede neue oder geänderte Farbe gilt in beiden Modi und im Modus „Wie System“.
- **Druck:** Druckbögen bleiben schwarz auf weiß und sind nicht betroffen.

## Technical Requirements
- Nur bestehende `ws-*`-Tokens oder neue Tokens in beiden Modi. Keine festen Farbwerte (Regel aus PROJ-45).
- Barrierefreiheit: WCAG AA für Text (4,5 : 1) und für Bedienelemente (3 : 1).
- Animationen unverändert (höchstens 200 ms, entfallen bei „Bewegung reduzieren“).
- Keine Datenbank-Änderung, keine neuen Umgebungsvariablen.

## Nicht in diesem Feature
- Listen-Muster (Tabelle ab Laptop, Karten am Handy, Aktionsspalte immer sichtbar, höchstens 5 Spalten) und Filter-Muster: Teil 2 von Phase 6
- „Erste Schritte“, „?“-Hilfe, Schnellsuche über Inhalte: Teil 3
- Werkzeugkiste (KI-Weg erklären, „kommt bald“ ausblenden, Vorschau im Regal, B63 Block-Leiste): Teil 4
- Schüleransicht für Lehrkräfte: Teil 5
- Tempo: Teil 6
- Umbau langer Dialoge zu eigenen Seiten (nur erfasst, siehe E5)
- Schülerseite (Phase 7)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
**Stand:** 2026-11-30, freigegeben mit dem Start von `/frontend` (2026-11-30). Reine Oberfläche: keine Datenbank, keine neuen Schnittstellen, keine neuen Pakete.

### Entscheidungen aus der Architektur (Nutzer, 2026-11-30)
- **A1 – Baukasten-Leiste bleibt blau** (ersetzt E3 für die Vorschau). Die Bearbeiten-Leiste ist heute durchgehend blau, nicht grün. In der Vorschau heißt Blau „Bedienung“ und Grün „richtige Lösung“ (PROJ-116). `bedien-design.ts` bleibt unverändert, die Pakete werden nicht neu gebaut. Schublade, Dialoge und Kataloge rund um die Vorschau folgen der neuen Farbregel.
- **A2 – „Fragen bearbeiten“ im Nachweis-Entwurf wird eine eigene Seite.** Das ist der eine echte Dialog im Dialog außerhalb des Baukastens.
- **A3 – Ausnahme Baukasten am Handy:** Dort darf über der Schublade ein Auswahlfenster liegen (Katalog, Bildauswahl, Bild beschriften). Am Laptop ist die Schublade kein Fenster. Der Umbau steht auf der Liste „später“.

### Bestand (gezählt am 2026-11-30)
| Was | Ergebnis |
|---|---|
| Grün | 686 Stellen in 135 Dateien. Davon sind 101 nur der Fokus-Ring (bleibt) und rund 115 gefüllte Hauptknöpfe (bleiben, je Seite geprüft). |
| Grün für „aktiv/gewählt“ | rund 25 Stellen: Menü, Segment, Reiter und etwa 20 nachgebaute Zustände |
| Blau gefüllte Knöpfe | 7 Stellen. Sie sind eine zweite „Hauptaktion“ und fallen weg. |
| Bereichs-Pille | `DepartmentTag` erfüllt E4 schon (Übungsprüfungen, Fragen, Papierkorb). Offen sind nur die Nachweis-Liste und die Pillen im Lehrerzimmer. |

### Aufbau: wo was geändert wird
```
Farbregel (DESIGN.md, Tabelle „Farbe = Bedeutung“)
|
+-- 1. Gemeinsame Bausteine            wirken sofort auf allen Seiten
|   +-- Menü (admin-nav): aktiver Punkt, Zähler
|   +-- Segment (admin-segmented)
|   +-- Reiter (admin-tabs)
|   +-- NEU: gemeinsame Auswahl-Optik  eine Quelle für „gewählt/aktiv“
|
+-- 2. Nachgebaute Zustände            auf die gemeinsame Optik umgestellt
|   +-- Lehrerzimmer-Filter, Kalender (heute, Filter), Nutzer-Zeilen
|   +-- Nachweis: Fragensuche, Schrittanzeige
|   +-- Werkzeugkiste: Einstellungen, Teilen, Regal-Filter
|   +-- Baukasten: Katalog, Bild-Dialog, Bild beschriften
|
+-- 3. Seite für Seite                 eine grüne Aktion, Pillen, Textfarben
|
+-- 4. NEU: Seite „Fragen bearbeiten“  (A2)
|
+-- 5. Wächter-Test + Kontrast-Test
```

### Gewählt und aktiv: die neutrale Optik
**Befund:** Die Spec sah `ws-raised` mit Rand `ws-line` vor. Das erreicht nur 1,1 : 1 (Fläche) und 1,4 : 1 (Rand), die eigene Vorgabe von 3 : 1 wäre verfehlt. Lösung ohne neues Token:

| Baustein | Gewählt | Nicht gewählt |
|---|---|---|
| Segment, Filter-Pille, Auswahlkarte | Fläche `ws-raised`, **Rand `ws-muted`** (mindestens 5 : 1), Schrift `ws-text`, halbfett | ohne Rand oder Rand `ws-line`, Schrift `ws-muted` |
| Menüpunkt | Fläche `ws-raised`, Schrift `ws-text`, halbfett, **senkrechter Strich links in `ws-text`** | Schrift `ws-muted`, normale Stärke |
| Reiter | Unterstrich `ws-text`, halbfett | ohne Unterstrich |
| Zeile mit Häkchen | Fläche `ws-raised` | – |

- Heute ist jeder Menüpunkt halbfett. Damit die Schriftstärke etwas sagt, werden nicht aktive Punkte normal. Im eingeklappten Menü (nur Symbole) bleiben Fläche und Strich.
- Der Zusatz im Menü („mit Note“) steht in `ws-faint`. Das reicht auf `ws-raised` im hellen Modus nicht (4,2 : 1). Im aktiven Punkt wird er `ws-muted`.
- Der grüne Fokus-Ring liegt außen und bleibt deutlich verschieden vom neutralen Rand.

### Grenzfälle, einheitlich entschieden
| Fall | Farbe | Warum |
|---|---|---|
| Häkchen in Checkboxen, Schalter an | grün | „an“ (E2). Nur die Zeile dahinter wird neutral. |
| Schrittanzeige: aktueller Schritt | neutral | Das ist „aktiv“. |
| Schrittanzeige: erledigter Schritt | grün mit Häkchen | Das ist „fertig“. |
| Richtige Antwort, Fortschrittsbalken | grün | Erfolg |
| „Heute“ im Kalender, angehefteter Beitrag | neutral | Hervorhebung, kein Erfolg |
| Datei wird über ein Feld gezogen | blau | Hinweis |
| Menü-Zähler: neue Hinweise | neutral | nur Info |
| Menü-Zähler: Aufgaben, Meldungen | orange | „wartet auf dich“ (heute schon so) |
| Punkt am eingeklappten Symbol | orange, wenn etwas wartet, sonst `ws-muted` | wie die Zähler |
| Blau gefüllter Knopf | grün, wenn er der einzige bestätigende Knopf ist, sonst Umriss | eine Hauptaktion |
| Bestätigen im Lösch-Dialog | rot gefüllt | Löschen |

Auch Rot wird je Seite geprüft: Es bleibt bei Fehlern, beim Löschen und bei Dringendem.

### Pillen
- **Nachweis-Liste:** Klasse und Fach werden Text unter dem Titel. Pillen bleiben für Status und Freigabe. Die Bereichs-Pille läuft über `DepartmentTag`; ihre Spalte erscheint nur bei „Alle Bereiche“.
- **Lehrerzimmer:** Bereich und Fach eines Beitrags werden eine Textzeile.
- **Übrige Listen:** höchstens zwei Pillen. Reihenfolge: Status, dann Hinweis, was zu tun ist. Der Rest wird Text oder wandert in die Details.
- **Fächer:** Alle Fächer haben schon ein Kürzel in den Daten. Eine gemeinsame Anzeige zeigt das Kürzel, den vollen Namen im `title` und für Screenreader.
- **Nutzerliste:** Der Bereich ist dort eine Textspalte, keine Pille. Sie bleibt.

### Neue Seite „Fragen bearbeiten“ (A2)
```
Nachweis-Detailseite (Entwurf)  --[Fragen bearbeiten]-->  eigene Seite
+-- Seitenkopf: Brotkrumen, Titel, "Speichern" (grün)
+-- Fragenliste mit Auswahl (heutiger Baustein, unverändert)
+-- Aktionen als Umriss: Vorschlag · Neue Frage · Aus Aufgabenblatt
    +-- öffnen je EIN Dialog über der Seite (bestehende Dialoge)
```
- Alle Funktionen bleiben. Die Dialoge selbst werden nicht neu gebaut.
- Aufruf nur im Entwurf und mit denselben Rechten wie heute. Sonst führt die Seite zur Detailseite zurück und sagt warum. Die Prüfung auf dem Server bleibt, wie sie ist.
- Ungespeicherte Änderungen: Rückfrage vor dem Verlassen.
- Wechselt „Vorschlag“ zum Import, schließt sich der erste Dialog, bevor der zweite aufgeht.
- Die neue Adresse liegt unter dem Nachweis. Sie wird gegen die Freigabelisten für Lehrkräfte in `roles.ts` geprüft (bekannte Falle).

### Anlegen-Wege (Liste aus Abschnitt E)
| Ort | Heute | Soll |
|---|---|---|
| Leistungsnachweis anlegen | Seite mit Schritten | bleibt, Vorbild |
| **Nachweis-Entwurf: Fragen bearbeiten** | **Dialog, öffnet 4 weitere** | **eigene Seite (dieses Feature)** |
| Nachweis: Notenschlüssel-Vorlage im Schritt 3 | ein Dialog über der Seite | bleibt (kein Dialog im Dialog) |
| Fragen hinzufügen | ein Dialog mit drei Wegen | bleibt, auf „später“ prüfen |
| Frage schreiben/bearbeiten | ein Dialog, lang | später: Seite |
| Übungsprüfung anlegen und importieren | zwei Dialoge, lang | später: Seite mit Schritten |
| Bereich (Super-Admin) | ein Dialog, rund 10 Felder | später: Seite |
| Abwesenheit eintragen | ein Dialog, rund 10 Felder | ruht (zurückgestellt) |
| Konto anlegen | ein Dialog, 6 Felder | bleibt |
| Fach, Thema, Abwesenheitsart, Shop-Gegenstand | kurzer Dialog | bleibt |
| Sammel-Anlage Konten (CSV), Lehrerzimmer-Beitrag | Seite | bleibt |
| Werkzeugkiste: neues Material | Seite mit Schritten | bleibt |
| Werkzeugkiste: eigene Seite bauen, Teilen, Link | kurzer Dialog | bleibt |
| Baukasten am Handy: Katalog, Bild | Fenster über der Schublade | Ausnahme A3, „später“ |

Die Liste wird beim Bau Zeile für Zeile bestätigt.

**Beim Bau bestätigt (2026-11-30):** Alle Dialoge und Schubladen wurden samt eingebetteter Bausteine durchsucht. Außerhalb des Baukastens öffnete nur „Fragen bearbeiten“ weitere Dialoge. Die übrigen Treffer sind Seiten, die selbst Dialoge enthalten. Ergänzt:

| Ort | Heute | Soll |
|---|---|---|
| Nachweis: Fragen bearbeiten | **eigene Seite (umgesetzt)** | – |
| Nachweis: Aufgabenblatt-Import | ein Dialog mit mehreren Schritten | später: Seite mit Schritten |
| Nachweis: Vorschlag erstellen | ein Dialog, Angaben und Vorschau | später prüfen |
| Nachweis: eigene Frage neu | ein Dialog, wie „Frage schreiben“ | später: Seite |
| Notenschlüssel-Vorlage, Nachweis duplizieren | kurzer Dialog | bleibt |

### Absicherung
- **Wächter-Test** nach dem Vorbild der Wörterliste (PROJ-130): liest alle Dateien des Bereichs und schlägt fehl bei
  1. Grün an einem aktiven oder gewählten Zustand (Reiter, Segment, Menü, gewählte Zeile),
  2. Grün in einer Bedingung wie „aktiv“, „gewählt“, „aktuell“,
  3. gefüllten blauen Knöpfen.
  Ausnahmen (Häkchen, Schalter, richtige Antwort, Skizzen im Katalog) stehen mit Begründung in einer Liste im Test.
- **Grenze:** „Höchstens eine grüne Aktion je Seite“ lässt sich so nicht sicher prüfen, weil sich Knöpfe je nach Zustand abwechseln. Dafür gibt es eine Seitenliste, die beim Bau und in der QA abgehakt wird.
- **Kontrast-Test:** neu sind Rand `ws-muted` auf `ws-surface`, `ws-bg` und `ws-raised` (mindestens 3 : 1) sowie `ws-text` auf `ws-raised` (4,5 : 1).

### Warum so
- **Bausteine zuerst:** Drei Bausteine und eine gemeinsame Optik ändern den größten Teil der Seiten auf einmal. Danach bleibt nur Feinarbeit.
- **Kein neues Token:** Die vorhandenen Farben reichen, Hell, Dunkel und „Wie System“ stimmen damit von selbst.
- **Keine Änderung an `src/components/ui`:** Die Schülerseite bleibt unberührt.
- **Kein Suchen-und-Ersetzen:** Grün bedeutet heute mal Erfolg, mal Auswahl. Jede Stelle wird einzeln entschieden.

### Bauschritte (je ein Commit)
1. Farbregel in DESIGN.md, gemeinsame Auswahl-Optik, Menü, Segment, Reiter, Kontrast-Test
2. Nachgebaute Zustände in Lehrkräfte-Bereich und Werkzeugkiste, Wächter-Test
3. Seite für Seite: eine grüne Aktion, blaue Knöpfe, Pillen, Textfarben, Rot
4. Seite „Fragen bearbeiten“, Anlegen-Regel in DESIGN.md, Plan und Befunde nachführen

Nach Schritt 1 gibt es ein Vorschaubild (Menü, Segment, Reiter in Hell und Dunkel) zur Freigabe, bevor der Rest folgt.

### Risiken
- **Breite der Änderung:** rund 135 Dateien werden durchgesehen. Gegenmittel: vier Schritte, Tests nach jedem Schritt.
- **Tests, die Farben prüfen:** Einige bestehende Tests fragen grüne Klassen ab und werden angepasst.
- **Optik nur im Browser beurteilbar:** Kein Dev-Server auf diesem Rechner, daher Vorschaubild und Browser-Blick nach dem Deploy.

### Pakete
Keine.

## Umsetzung (Frontend)

### Schritt 1 – gebaut am 2026-11-30, Vorschaubild vom Nutzer freigegeben
- **Eine Quelle:** `src/components/admin/auswahl-optik.ts` (gewählt, aktiv, Reiter, Menüpunkt, Zähler). Menü, `AdminSegmented` und `AdminTabs` lesen daraus.
- **Menü:** aktiver Punkt neutral mit Strich links, nicht aktive Punkte normal stark (auch Unterpunkte). Hinweise neutral, Aufgaben und Meldungen orange. Der Punkt am eingeklappten Symbol ist orange, sobald etwas wartet, sonst grau.
- **Zusätze („mit Note“, „Super-Admin“):** im aktiven Punkt und beim Überfahren `ws-muted`, weil `ws-faint` auf `ws-raised` nur 4,2 : 1 erreicht.
- **Nebenbei behoben:** Im Segment überschrieb der Ring des gewählten Werts den Fokus-Ring. „Gewählt“ ist jetzt ein Rand, der Fokus bleibt sichtbar.
- **DESIGN.md:** Tabelle „Farbe = Bedeutung“, Textfarben-Regel.
- **Tests:** `auswahl-optik.test.tsx` neu; Kontrast-Test um Rand „gewählt“, `ws-text` auf `ws-raised` und den orangen Zähler erweitert.
- **Vorschau:** `docs/vorschau/proj135-auswahl.png` (bisher/neu, Hell/Dunkel, rechts eingeklapptes Menü; Ersatzschrift statt Figtree).

### Schritt 2 – gebaut am 2026-11-30
- **Auf die neutrale Optik umgestellt:** Lehrerzimmer (Filter, Beitragsart, „Hilfreich“, angeheftete Antwort), Darstellung wählen (Konto-Menü, Mein Konto), Schrittanzeigen (Nachweis anlegen, Nachweis-Ablauf, Fragen hinzufügen, Sammel-Anlage, Werkzeugkiste), Fragensuche, ausgewählte Nutzer-Zeilen, Inhalts-Baum, Illustrations-Auswahl (war gold), Kalender („heute“, Hervorhebung), Werkzeugkiste (Einstellungen, Teilen, Regal-Filter), Baukasten-Schublade und -Dialoge (Gliederung, Katalog, Bildauswahl, Bild beschriften, Textknöpfe, Bildbreite, Hotspot-Punkt), Schulrecht (offene Kategorie, passende Stelle).
- **Schrittanzeige:** aktueller Schritt neutral, erledigter Schritt grün mit Häkchen.
- **Datei darüberziehen** ist blau. Der Ring bei „Zeig mir die Stelle“ ist ebenfalls blau, damit er nicht wie der Tastatur-Fokus aussieht.
- **Bleibt grün:** Häkchen, Schalter, richtige Antwort, „fertig“, „In Untis erfasst“, Erfolgsmeldungen, Fortschrittsbalken. `bedien-design.ts` ist unverändert.
- **Wächter-Test** `auswahl-waechter.test.ts`: Grün an Zustands-Varianten und in Zustands-Bedingungen. Eine begründete Ausnahme (Katalog-Skizze) und fünf Dateien mit Häkchen oder Schalter. Gegenprobe auf dem Stand vor Schritt 2: Er schlägt an. **Grenze:** Er erkennt Bedingungen am Namen (`aktiv`, `gewaehlt`, `current` …) und sieht nur den ersten Zweig; Klassen in Nachschlage-Objekten sieht er nicht.
- **Für Schritt 3 vorgemerkt:** Teil 3 des Wächters (gefüllte blaue Knöpfe, u. a. Fragensuche), „Vertretung fehlt“ im Kalender von Rot auf Orange (Tabelle in A).

### Schritt 3 – gebaut am 2026-11-30
**Blau gefüllte Knöpfe:** keine mehr, Wächter-Test prüft es. Bestätigen-Knöpfe in Dialogen sind grün (Verschieben, Rolle ändern, Ergebnisse freigeben, Fragen extrahieren); „Einstellungen speichern“, „Hinzufügen“ in der Fragensuche und „Bayerncloud KI öffnen“ sind Umriss.

**Eine grüne Aktion je Seite (durchgesehen):**
| Seite | Grün | Umriss geworden |
|---|---|---|
| Lerninhalte, alle Reiter | Fragen hinzufügen | „Prüfen“ je Meldung, „In neuen Nachweis“, Leerzustand eines Themas |
| Fragen hinzufügen (Material), Aufgabenblatt-Import | erst kopieren, dann weiter (wechselt) | der jeweils andere Knopf, „Fertig“ in der Vorschau |
| Nachweis anlegen, Schritt 2 | Weiter, bei leerer Liste „Frage suchen“ | der jeweils andere |
| Nachweis-Detailseite | die Aktion des Ablaufs | Fokus-Einstellungen, „Diese nehmen“ |
| Abwesenheiten | Abwesenheit eintragen (Kopf) | Leerzustand des Zeitraums |
| Lehrerzimmer-Beitrag | Antworten, beim Bearbeiten „Speichern“ | der jeweils andere |
| Mein Konto | keine | E-Mail und Passwort ändern |
| Meine Materialien | Skript hochladen | „Fortsetzen“ und „Bearbeiten“ je Zeile (war PROJ-119: grün) |
| Werkzeugkiste, Ablauf | Hauptknopf unten bzw. „Auftrag kopieren“ | Assistent, Überarbeiten-Hilfen |
| Übersicht, Nutzer, Übungsprüfungen, Shop, Bereiche, Notenschlüssel, Checklisten, Schulrecht | unverändert eine | – |

**Pillen:** Nachweis-Liste (Klasse und Fach als Text, Bereichsspalte nur bei „Alle Bereiche“), Nachweis-Detail, Lehrerzimmer (Bereich und Fach als Text, Kategorie neutral), Fragenliste, Meldungen, Aufgabenanalyse, kopierter Nachweis, Regal, Meine Materialien (Regal-Stand als Text), Nutzer, Nutzer-Detail. Neu: `FachKuerzel`. Die Schwierigkeit ist Text (`difficulty-badge.tsx` entfällt, `difficulty-label.ts` neu).

**Rot, Gold, Grün als Schmuck:** „Vertretung fehlt“ orange; „Vertretung zurücknehmen“ orange gestrichelt (war gold); Gesperrt, Entnommen und automatisch abgegeben orange; Abmelden, „gelöscht“, „schwer“, Rollen-Etikett, Symbolflächen und Avatar im Konto-Menü neutral. Geschlossene Nachweise sind neutral, orange heißt „Beitritt beendet“ oder „nicht freigegeben“. Notenschlüssel-Vorlagen haben jetzt Stift und `⋯`-Menü.

**Textfarben:** Datum in Zeilen `ws-text`; `ws-faint` auf Hover- und Auswahlflächen durch `ws-muted` ersetzt.

**Bewusst belassen:** „Sperren“ im Bestätigungsdialog bleibt rot (einschneidend), Ampeln der Aufgabenanalyse und Lösungsquoten, Kennfarben der Werkzeug-Gruppen und Abwesenheitsarten.

### Schritt 4 – gebaut am 2026-11-30
- **Neue Seite** `/admin/leistungsnachweise/[id]/fragen`: Seitenkopf mit „Speichern“ (grün) und „Zurück zum Nachweis“, darunter der unveränderte Fragen-Baustein. Nur im Entwurf, sonst zurück zur Detailseite mit Hinweis. Rückfrage bei ungespeicherter Auswahl. `edit-assessment-questions-dialog.tsx` ist gelöscht.
- **Lehrkraft-Zugang:** Die Adresse liegt unter `/admin/leistungsnachweise` und ist damit freigegeben (Test in `roles.test.ts`). Keine neue Schnittstelle.
- **Gemeinsamer Verlassen-Schutz** `use-leave-guard.ts`, auch „Nachweis anlegen“ benutzt ihn jetzt.
- **Nachgebessert (Kriterium D):** Knöpfe im Seitenkopf sind mindestens 44 px hoch, damit Filter und Suche nicht größer sind als die Hauptaktion.
- **Dokumente:** Anlegen-Regel in DESIGN.md, Plan Phase 6 mit Liste „später“, B83 und B86 ☑, B85 und B87 ◐.

**Offen:** Blick im Browser (kein Dev-Server auf diesem Rechner), dann `/qa`.

## QA Test Results

**Geprüft:** 2026-11-30, Stand `23ede41` (nicht gepusht)
**Weg:** kompletter Code-Unterschied (96 Dateien) gelesen, Suche über alle Dateien des Bereichs, Vitest, Produktions-Build. **Kein Browser:** Dev-Server und Playwright sind auf diesem Rechner gesperrt, der Stand ist nicht deployt. Aussehen, Chrome/Firefox/Safari, 375/768/1440 px, Hell/Dunkel und Tastatur sind deshalb **nicht** am Bildschirm geprüft.

### Automatische Tests
- [x] `npm test`: 385 Dateien, 5200 Tests grün (vor den neuen QA-Tests)
- [x] `npm run build`: erfolgreich, neue Seite `/admin/leistungsnachweise/[id]/fragen` vorhanden
- [x] ESLint über die geänderten Dateien: 0 Fehler, 15 Warnungen. (`npm run lint` bricht ab, bekannte Altlast.)
- [x] Neu: `src/hooks/use-leave-guard.test.tsx` (gemeinsamer Verlassen-Schutz hatte keinen eigenen Test)
- [ ] Neu, nicht ausgeführt: `tests/PROJ-135-farben-pillen-anlegen-muster.spec.ts` (Playwright)

### Akzeptanzkriterien
| # | Kriterium | Ergebnis |
|---|---|---|
| A1 | Tabelle „Farbe = Bedeutung“ in DESIGN.md | ✅ |
| A2 | Im Plan als umgesetzt vermerkt | ✅ |
| B1 | Aktiver Menüpunkt neutral | ✅ (Code) |
| B2 | Segment neutral, 3 : 1 | ✅ Rand gegen Fläche und gegen nicht gewählt getestet |
| B3 | Reiter mit Linie in `ws-text` | ✅ |
| B4 | Zähler neutral, „wartet“ orange | ✅ |
| B5 | Zeilenaktionen nie gefüllt grün | ✅ |
| B6 | Ausgewählte Zeilen neutral | ✅, Abweichung BUG-7 |
| B7 | Höchstens ein grüner Knopf | ❌ BUG-1 |
| B8 | Erfolg, Häkchen, „läuft/fertig“ bleiben grün | ✅ |
| B9 | Rot nur bei Fehler, Löschen, Dringendem | ✅ |
| B10 | Baukasten: Leiste unverändert, Rest folgt der Regel | ❌ BUG-2 |
| C1 | Bereichs-Pille nur bei „Alle Bereiche“ | ✅ |
| C2 | Detailseite: Bereich als ruhige Zeile | ✅ |
| C3 | Fach als Kürzel, voller Name im `title` und für Screenreader | ❌ BUG-6 (nur Regal) |
| C4 | Höchstens zwei Pillen je Zeile | ❌ BUG-4 |
| C5 | Status-Pillen folgen der Farbregel | ✅ |
| D1 | Titel, Datum, Status in `ws-text` | ❌ BUG-5 |
| D2 | Regel für `ws-muted` und `ws-faint` in DESIGN.md | ✅, eine Verletzung in BUG-7 |
| D3 | Hauptaktion nicht kleiner als Filter und Suche | ✅ (44 px im Seitenkopf) |
| E1 | Anlegen-Regel in DESIGN.md | ✅ |
| E2 | Alle Anlegen-Wege erfasst | ✅ |
| E3 | Kein Dialog im Dialog | ✅ alle 48 Dateien mit Dialog oder Schublade durchsucht |
| E4 | Liste „später“ in Spec und Plan | ✅ |
| F1 | Wächter-Test | ✅ mit den dokumentierten Grenzen (BUG-2 und BUG-3 sieht er nicht) |
| F2 | Kontrast-Test erweitert | ✅ |
| F3 | `bedien-design.test.tsx` grün | ✅, `bedien-design.ts`, `globals.css` und `src/components/ui` unverändert |
| F4 | Plan: B83, B85, B86, B87 abgehakt | ✅ |

**23 von 28 erfüllt**, 5 mit Abweichung (keine davon schwer).

### Grenzfälle
- [x] Fokus-Ring und „gewählt“ unterscheidbar (Ring gegen Rand und Fläche)
- [x] Graustufen: Fläche, Schriftstärke, Strich oder Unterstrich tragen den Zustand mit
- [x] Seite ohne Hauptaktion: kein grüner Knopf
- [x] Leere Liste: Aktion nur im Leerzustand (Nachweise, Übungsprüfungen, Shop, Bereiche, Vorlagen)
- [x] Nachweis-Seite: Grün wechselt mit dem Status
- [x] „Alle Bereiche“: Spalte hängt am Umschalter, nicht am Inhalt
- [x] Fach ohne Kürzel: gekürzter Name mit `title`
- [x] Vorschlag wechselt zum Import: erster Dialog schließt sich vorher
- [x] Neue Seite: nicht im Entwurf, zu wenige Fragen, Ablehnung des Servers, Ladefehler
- [ ] Hell, Dunkel, „Wie System“ und Druck nur über Tokens und Tests geprüft

### Sicherheit
- [x] Keine neue Schnittstelle, keine Datenbank-Änderung. Die Seite nutzt GET und PATCH `/api/admin/assessments/[id]` mit unveränderten Prüfungen; „nur im Entwurf“ gilt weiter auf dem Server.
- [x] Seitenschutz über `mayOpenAdminPath` (Test für Lehrkraft vorhanden)
- [x] Titel wird als Text ausgegeben, kein HTML
- [x] Verlassen-Schutz: nur interne Ziele, `//…` wird nicht als intern behandelt (Test)
- [x] Keine Geheimnisse im Unterschied

### Bugs

#### BUG-1: Nach dem Kopieren sind zwei Knöpfe grün
- **Schwere:** Medium
- **Ort:** Werkzeugkiste, Schritt 3 (`schritt-prompt.tsx`, `KopierKnopf`)
- **Schritte:** „Auftrag kopieren“ klicken, 3 Sekunden warten. **Soll:** nur „Ich habe die Antwort“ ist grün. **Ist:** Der Kopierknopf springt nach 2,5 Sekunden auf Grün zurück, „Ich habe die Antwort“ bleibt ebenfalls grün. Per Test nachgewiesen.
- **Ursache:** „Kopiert“ ist nur eine kurze Rückmeldung; die Farbe hängt daran statt am Stand des Ablaufs.
- **Priorität:** vor dem Deploy (Hauptweg der Werkzeugkiste, verletzt die eigene Regel)

#### BUG-2: „Bild hier ablegen“ ist grün auf blauer Ablegefläche
- **Schwere:** Low
- **Ort:** `editor-vorschau.tsx:471` (Datei über die Vorschau ziehen)
- **Soll:** blau (Grenzfall-Tabelle). **Ist:** Rahmen blau, Etikett grün gefüllt.

#### BUG-3: Grün als Schmuck oder Link ist stehen geblieben
- **Schwere:** Low
- **Orte:** Link „Lehrerzimmer“ (`admin-shell.tsx:138`, soll blau), Rolle (`konto-ueber-mich.tsx:194`), „Level“ (`konto-spielstand.tsx:70`), Bereichs-Kürzel (`departments/page.tsx:136`), Aktion im Änderungsprotokoll (`audit-log/page.tsx:347`), Symbole in Schnellsuche (`admin-command-palette.tsx:108`), Konto-Menü (`admin-account-menu.tsx:116`) und Wegwahl (`schritt-wegwahl.tsx:38`)
- **Ebenso Blau:** „Aus Datei importieren“ (`exam-sets-client.tsx:514`, andere Umriss-Knöpfe sind neutral) und „Meine Frage“ (`assessment-copy-review.tsx:364`, überall sonst neutral)

#### BUG-4: Nachweis-Liste zeigt bei „Alle Bereiche“ drei Pillen
- **Schwere:** Low
- **Schritte:** oben „Alle Bereiche“ wählen, Zeile eines geschlossenen Nachweises ansehen. **Ist:** Status, Freigabe und Bereich. **Soll:** höchstens zwei, der Bereich als Text.

#### BUG-5: Datum in zwei Tabellen noch grau
- **Schwere:** Low
- **Orte:** `regal-moderation.tsx:187`, `link-uebersicht.tsx:132` (beide Super-Admin)

#### BUG-6: Regal zeigt den langen Fachnamen statt des Kürzels
- **Schwere:** Low
- **Ort:** `regal-reiter.tsx:363`. Die Abfrage liefert nur `fach_name`; ein Kürzel bräuchte eine Änderung an der Datenbank-Funktion. Der Name wird gekürzt und steht im `title`.
- **Vorschlag:** so lassen, weil das Feature keine Datenbank-Änderung vorsieht.

#### BUG-7: „Gewählt“ in der Baukasten-Schublade uneinheitlich
- **Schwere:** Low
- **Orte:** `editor-gliederung.tsx:863`: Ein gewählter Block bekommt nur einen 2-px-Rand ohne Fläche (Kapitel und Deckblatt bekommen die Fläche), dadurch springt der Inhalt um 1 px. `bild-beschriften.tsx:531`: ausgeblendete, gewählte Markierung in `ws-faint` auf `ws-raised` (4,23 : 1 im hellen Modus, nötig 4,5 : 1).

#### BUG-8: „Fragen bearbeiten“ zeigt nach einem Ladefehler weiter „Wird geladen …“
- **Schwere:** Low
- **Ort:** `[id]/fragen/page.tsx`, Beschreibung im Seitenkopf neben der Fehlermeldung

#### BUG-9: Schnellsuche (⌘K) umgeht die Rückfrage
- **Schwere:** Low (vorbestehend seit PROJ-133, gilt jetzt auch für „Fragen bearbeiten“)
- **Schritte:** Auswahl ändern, ⌘K, andere Seite wählen. **Ist:** Wechsel ohne Rückfrage, die Auswahl ist weg. **Ursache:** Die Schnellsuche ruft `router.push` auf, der Schutz fängt nur Links ab.

### Offene Browser-Liste (nach dem Deploy)
1. Menü offen und eingeklappt, Segmente, Reiter in Hell und Dunkel, auch am Beamer und Handy (375 px)
2. Tab-Taste durch Menü, Segment, Filter: grüner Ring neben neutralem „gewählt“
3. Nachweis-Entwurf → „Fragen bearbeiten“: ändern, Zurück-Taste, „Zurück zum Nachweis“, Speichern, danach Zurück-Taste
4. Nachweis anlegen: Zurück-Taste (der Schutz wurde umgezogen)
5. Werkzeugkiste Schritt 3, Abwesenheiten (orange statt rot), Baukasten-Schublade und Katalog

### Zusammenfassung
- **Kriterien:** 23 von 28 erfüllt
- **Bugs:** 9 (0 Critical, 0 High, 1 Medium, 8 Low)
- **Sicherheit:** bestanden
- **Production Ready:** JA nach Code-Prüfung, Browser-Blick offen
- **Empfehlung:** BUG-1 vorher beheben, dazu in einem Zug BUG-2 bis 5, 7 und 8. BUG-6 so lassen, BUG-9 nach Wahl.

### Nachtrag: alle 9 Befunde behoben (2026-11-30)
- **BUG-1:** `KopierKnopf` bekommt `erledigt`; im Schritt 3 bleibt er nach dem Kopieren Umriss. Test `schritt-prompt.kopierknopf.test.tsx`.
- **BUG-2:** „Bild hier ablegen“ blau umrandet.
- **BUG-3:** Link „Lehrerzimmer“ blau; Rolle, Level, Bereichs-Kürzel, Protokoll-Aktion, Symbole, „Aus Datei importieren“ und „Meine Frage“ neutral.
- **BUG-4:** Bereich in der Nachweis-Liste ist Text.
- **BUG-5:** Datum in Regal-Moderation und Link-Übersicht in `ws-text`.
- **BUG-6:** Regal zeigt das Kürzel über `FachKuerzel`. Die Schnittstelle `GET /api/admin/werkzeugkiste/regal` lädt `subjects.code` zu den Fach-IDs der sichtbaren Karten nach (Dienst-Client wie in `…/regal/optionen`, nur Kürzel). Keine Datenbank-Änderung. Ohne Kürzel steht weiter der Name.
- **BUG-7:** Gewählter Block mit Fläche und Rand wie Kapitel, ohne Sprung; ausgeblendete gewählte Markierung in `ws-muted`.
- **BUG-8:** Nach Ladefehler kein „Wird geladen …“ mehr.
- **BUG-9:** `mayNavigate(href)` in `use-leave-guard.ts`; die Schnellsuche fragt vor `router.push`. Gilt auch für „Nachweis anlegen“.

Geprüft: `npm test` 387 Dateien, 5219 Tests grün; Build erfolgreich; ESLint 0 Fehler. Damit sind B7, B10, C3, C4 und D1 erfüllt (28 von 28 nach Code-Prüfung). Der Browser-Blick bleibt offen; zusätzlich ansehen: Regal-Karten (Kürzel) und ⌘K auf „Fragen bearbeiten“ mit geänderter Auswahl.

## Deployment
- **Datum:** 2026-11-30
- **App:** https://spedilern.vercel.app, Commit `87d8101`, Deployment `spedilern-8d80w3xy5`. Keine Migration, keine neuen Umgebungsvariablen, Kern unverändert.
- **Zum Zurückrollen:** `spedilern-4uix7vnxj`
- **Ohne Anmeldung geprüft:** neue Seite leitet zum Login, Regal- und Nachweis-Schnittstelle antworten 401. Keine Laufzeitfehler in der ersten Stunde.
- **Im Browser geprüft (Chrome, Laptop, Hell, Super-Admin, nichts gespeichert):** Menü, Zähler, Segmente, Reiter und Filter-Pillen neutral · Nachweis-Liste bei „Alle Bereiche“ mit Bereich als Text und zwei Pillen · Regal-Karte mit Kürzel („PUG“) · ⌘K beim Nachweis anlegen fragt nach, „Verlassen“ wechselt die Seite · „Fragen bearbeiten“ mit unbekannter Adresse zeigt Fehler und „Erneut versuchen“. Keine Konsolenfehler beim Wechsel zur Werkzeugkiste.
- **Noch offen:** Dunkel und „Wie System“, eingeklapptes Menü, Handy (375 px) und Beamer, Safari/Firefox, Tab-Taste, „Fragen bearbeiten“ mit echtem Entwurf (Ändern, Speichern, Zurück-Taste), Werkzeugkiste Schritt 3, Abwesenheiten, Baukasten.
