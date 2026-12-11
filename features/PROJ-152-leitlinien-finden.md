# PROJ-152: Leitlinien finden – alle Handlungsleitlinien an einem Ort

## Status: Deployed
**Created:** 2026-12-11
**Last Updated:** 2026-12-11

## Kontext
Die Schule hat 25 Handlungsleitlinien (HLL). Ihr Text liegt seit PROJ-122 schon als geprüfte Momentaufnahme in der App (`src/lib/checklisten/daten/leitlinien.json`). Sichtbar ist davon aber nur, was zu einer der zwei Checklisten gehört. Wer wissen will, was bei Krankheit, Klassenfahrt oder Zeugnissen gilt, muss das PDF im Ordner der Schulleitung suchen.

Dieses Feature macht **jede** Leitlinie in wenigen Sekunden auffindbar, auch solche, zu denen es noch keine Checkliste gibt. Es ist der erste Schritt eines Plans:
1. **PROJ-152: Breite.** Alle Leitlinien auffindbar und lesbar.
2. PROJ-123: Checklisten nach Häufigkeit nachziehen (erscheinen automatisch auf der Seite ihrer Leitlinie).
3. Später: „Steht bald an“ auf der Startseite (aus festen Schuljahresdaten, PROJ-126).
4. Später: Hinweise an passenden Stellen der App (z. B. Noten-Export → „Weitergabe von Informationen“).

### Entscheidungen (Nutzer, 2026-12-11)
- **E1 – „Leitlinien“ ersetzt „Checklisten“** im Menü. Ein Menüpunkt; jede Leitlinie hat ihre Seite, eine vorhandene Checkliste steht dort mit drin. Alte Checklisten-Adressen leiten weiter.
- **E2 – Keine Kurzfassung „Auf einen Blick“.** Die Seite zeigt Titel, Stand, Bereich und den Originaltext, ohne zusammengefasste Angaben.
- **E3 – Alle 25 Leitlinien werden gezeigt**, auch „Eintragung Kalender“ und „Anleitung Horde“.
- **E4 – Herunterladen:** die zwei Formulare **und** die Original-PDFs. Ausgenommen sind das PDF „Wahl Ausschüsse mit Namen“ (Schülersprecher-Namen) und die überholte Fassung „Teilzeitanträge und Stundenmeldungen“ (2025).
- **E5 – Suchwörter leitet Claude aus den PDFs ab.** Keine Umfrage im Kollegium; fehlende Wörter werden später ergänzt.
- **E6 – Keine Kopplung an den Abwesenheitskalender (PROJ-120).** Die Schule nutzt einen anderen Kalender.

## Dependencies
- Requires: PROJ-122 (Momentaufnahme der Leitlinien, Original-Darstellung, Stand-Hinweis, Checklisten-Seite)
- Requires: PROJ-141 (Schnellsuche ⌘K findet Inhalte)
- Requires: PROJ-45 / PROJ-83 / PROJ-135 / PROJ-139 / PROJ-140 (Rahmen, Bedienmuster, Farben, Listen- und Filter-Muster, Hilfe-Knopf)
- Requires: PROJ-44 / PROJ-127 (Lehrer-Rollen; neue Seiten in beiden Proxy-Freigabelisten in `roles.ts`)
- Berührt: PROJ-123 (neue Checklisten hängen sich an ihre Leitlinie), PROJ-124 (die Info-Seiten von PROJ-124 bauen auf der Leitlinien-Seite auf; der dort geplante Abschnitt „Zum Nachschlagen“ in der Checklisten-Übersicht entfällt, weil hier alle Leitlinien gelistet sind), PROJ-60 (Konto löschen: Angeheftet/Zuletzt benutzt werden mit gelöscht)

## User Stories
- Als **Lehrkraft** möchte ich alle Leitlinien der Schule an einer Stelle sehen, damit ich nicht im Ordner der Schulleitung suchen muss.
- Als **Lehrkraft** möchte ich mit meinen eigenen Worten suchen („krank“, „Ausflug“, „Noten an den Betrieb“), damit ich die Leitlinie finde, ohne ihren Titel oder ihre Nummer zu kennen.
- Als **Lehrkraft** möchte ich über „Ich möchte …“ die häufigsten Anlässe mit einem Klick erreichen.
- Als **Lehrkraft** möchte ich eine Leitlinie gut lesbar am Handy und am Laptop öffnen und sehen, wie aktuell sie ist.
- Als **Lehrkraft** möchte ich das Original-PDF oder ein Formular herunterladen, um es auszudrucken oder auszufüllen.
- Als **Lehrkraft** möchte ich direkt zur Checkliste springen, wenn es zu einer Leitlinie eine gibt.
- Als **Lehrkraft** möchte ich Leitlinien, die ich oft brauche, anheften und die zuletzt geöffneten wiederfinden.
- Als **Lehrkraft** möchte ich die Leitlinien auch über die Schnellsuche (⌘K / Strg+K) finden, egal auf welcher Seite ich gerade bin.

## Acceptance Criteria

### Menü und Adressen
- [ ] Der Menüpunkt „Checklisten“ heißt jetzt **„Leitlinien“** (`/admin/leitlinien`), sichtbar für alle Lehrer-Rollen (Lehrkraft, Bereichs-Admin, Super-Admin). Azubis werden umgeleitet, Schnittstellen antworten mit 403.
- [ ] `/admin/checklisten` leitet auf `/admin/leitlinien` weiter, `/admin/checklisten/[id]` auf die Seite der zugehörigen Leitlinie mit geöffneter Checkliste. Gespeicherte Haken und Durchläufe bleiben erhalten.
- [ ] Die neuen Seiten stehen in beiden Proxy-Freigabelisten (`roles.ts`); die Wächter-Tests decken sie ab.
- [ ] Der Begriff „Leitlinie“ steht in `src/lib/begriffe.ts`; Seitenleiste, Handy-Menü und Schnellsuche lesen ihn von dort.

### Übersicht „Leitlinien“
- [ ] Seitenkopf über `AdminPageHeader`: Titel „Leitlinien“, ein Satz Beschreibung, Hilfe-Knopf mit eigenem Text (`hilfe-seiten.ts`, `hilfe-texte.ts`, danach `npm run hilfe:leseseite`).
- [ ] Oben ein Suchfeld. Darunter **„Ich möchte …“** mit 8 Kacheln für häufige Anlässe: *mich krank- oder gesundmelden*, *eine Dienstreise beantragen*, *Reisekosten abrechnen*, *eine Klassenfahrt planen*, *Zeugnisse erstellen*, *das Klassentagebuch abgeben*, *Teilzeit oder Stunden beantragen*, *bei einem Notfall helfen*. Jede Kachel führt zur passenden Leitlinie (bzw. Checkliste), nie ins Leere.
- [ ] Darunter **alle 25 Leitlinien** als Liste über `AdminList`: Titel, Gebiet (z. B. „Interne Kommunikation“; „Bereich“ bleibt Spedition/Tourismus), Stand als Datum, Hinweis „mit Checkliste“, wenn es eine gibt. Sortierung nach Titel; Filter über `AdminFilterBar` nach Gebiet.
- [ ] Ist etwas **angeheftet**, steht oben ein Abschnitt „Angeheftet“; darunter **„Zuletzt geöffnet“** mit den letzten 5. Ohne Einträge erscheinen die Abschnitte nicht (kein leerer Kasten).
- [ ] Angefangene Checklisten (heute auf der Checklisten-Übersicht) erscheinen weiterhin, als Abschnitt „Angefangen“ mit „3 von 8 erledigt“.
- [ ] Der Hinweis „Verbindlich ist das PDF der Schulleitung.“ steht auf der Übersicht.

### Suche
- [ ] Jede Leitlinie hat **mindestens 6 Alltagswörter bzw. -wendungen** (z. B. Krankmeldung: „krank“, „Krankmeldung“, „gesund“, „fehle“, „Arzt“, „AU“). Ein Test prüft die Mindestzahl.
- [ ] Die Suche durchsucht Titel, Alltagswörter und den vollen Text der Leitlinie. Treffer im Titel oder in den Alltagswörtern stehen vor Treffern nur im Text.
- [ ] Groß-/Kleinschreibung, Umlaute (ae/ä), Bindestriche und gängige Wortformen („Klassenfahrten“ → „Klassenfahrt“) stören nicht.
- [ ] Ein Treffer nur im Text zeigt einen kurzen Ausschnitt mit dem Suchwort, damit klar ist, warum er erscheint.
- [ ] Die Suche wirkt beim Tippen (ohne Absenden) und verschiebt die Seite nicht. Der Suchtext steht nicht in der Adresse (wie PROJ-139).
- [ ] Ein Test mit mindestens 20 Alltagsanfragen prüft, dass die erwartete Leitlinie unter den ersten 3 Treffern ist (z. B. „Ausflug“ → Klassenfahrt, „Noten an Betrieb“ → Weitergabe von Informationen, „Beamer kaputt“ → Meldung Mängel THV, „Wahlhelfer“ → Freie Tage für WahlhelferInnen).
- [ ] Ohne Treffer: `AdminFilterEmpty` mit dem Satz „Keine Leitlinie gefunden. Versuch ein anderes Wort oder frag die Schulleitung.“

### Schnellsuche (⌘K / Strg+K)
- [ ] Die Schnellsuche findet Leitlinien über dieselben Wörter wie die Seitensuche und zeigt sie als eigene Gruppe „Leitlinien“. Ein Treffer öffnet die Leitlinien-Seite.
- [ ] Die Schnellsuche wird dadurch nicht spürbar langsamer (Treffer erscheinen wie bisher beim Tippen).

### Seite einer Leitlinie
- [ ] Seitenkopf mit Brotkrumen „Leitlinien > Titel“, darunter Gebiet und Stand („Stand: 07.04.2025“). (Zuständigkeit und „Gültig ab“ gestrichen, Entscheidung des Nutzers 2026-12-11: Die Angaben liegen nicht einheitlich vor und stehen im Text.)
- [ ] Der Leitlinientext ist mit der vorhandenen Darstellung aus PROJ-122 einheitlich gesetzt (Überschriften, Absätze, Listen, Warnhinweise, Tabellen). Lange Tabellen scrollen in sich, die Seite nie seitlich.
- [ ] **Gibt es eine Checkliste**, steht oben eine Aktion „Checkliste öffnen“ (Hauptaktion, grün), bei angefangenem Durchlauf mit Fortschritt („3 von 8 erledigt“). Die Checkliste selbst funktioniert wie bisher (Original daneben bzw. als Tab).
- [ ] **Herunterladen:** „Original als PDF“ (Umriss) für alle Leitlinien außer den in E4 genannten; bei „Fächerbefreiungen“ und „Erste Hilfe“ zusätzlich das jeweilige Formular. Dateinamen sind lesbar (z. B. `Leitlinie Dienst- und Fortbildungsreise.pdf`).
- [ ] Die PDFs sind **nur für angemeldete Lehrer-Rollen** abrufbar, nicht über eine öffentliche Adresse.
- [ ] **Anheften** über einen Knopf im Seitenkopf („Anheften“ / „Angeheftet“, Zustand auch ohne Farbe erkennbar, `auswahl-optik.ts`).
- [ ] Das Öffnen der Seite trägt sie in „Zuletzt geöffnet“ ein.
- [ ] Der Hinweis „Verbindlich ist das PDF der Schulleitung.“ steht auf jeder Seite.
- [ ] Ändert sich der Leitlinientext in Schulrecht, erscheint derselbe gelbe Hinweis wie bei den Checklisten (PROJ-122).
- [ ] Druckansicht: hell auf weiß, ohne Navigation, mit Titel und Stand.

### Angeheftet und Zuletzt geöffnet
- [ ] Beides gilt **je Konto** (gleich auf Laptop und Handy) und ist nur für die Person selbst sichtbar.
- [ ] Höchstens 10 angeheftete Leitlinien; beim elften erklärt ein Hinweis, dass zuerst eine gelöst werden muss.
- [ ] Beim Löschen des Kontos (PROJ-60) werden die Einträge mit gelöscht.

### Allgemein
- [ ] Ladezustand als Skeleton (`AdminLoadingState`), Fehler mit „Erneut versuchen“ (`AdminErrorState`). Die Liste der Leitlinien selbst lädt nicht nach (sie liegt in der App); nur Angeheftet/Zuletzt/Angefangen laden nach und zeigen bis dahin nichts.
- [ ] Alle Farben über `ws-*`-Tokens, höchstens zwei Pillen je Zeile, Bedienelemente mindestens 44 px, Tastatur- und Vorlese-tauglich.
- [ ] Hilfe-Text für „Leitlinien“ ersetzt den bisherigen für „Checklisten“; die Knopfnamen darin stimmen wörtlich mit der Oberfläche überein (`hilfe-texte.test.ts`).

## Edge Cases
- **Leitlinie ohne Stand** („Voraussetzungen Klassenfahrt“): Es steht „Stand: nicht angegeben“, kein leeres Feld und kein falsches Datum.
- **Zwei Fassungen zum Thema Teilzeit:** Gezeigt und heruntergeladen wird nur die gültige (2026, „Anträge und Stundenmeldungen“). Die Suche nach „Teilzeit“ führt dorthin.
- **Namen in Leitlinien:** „Wahl Ausschüsse“ erscheint ohne Personennamen und ohne PDF (E4). „Zuständigkeiten – Abwesenheit Schulleitung“ zeigt die Namen (Entscheidung E4 aus PROJ-124), nur für Lehrer-Rollen.
- **Kalender-Leitlinien** werden normal gezeigt (E3), aber nirgends mit dem Abwesenheitskalender der App verknüpft (E6).
- **Alte Lesezeichen** auf `/admin/checklisten/…` führen zur richtigen Leitlinie; unbekannte Kennungen führen zur Übersicht, nicht auf eine Fehlerseite.
- **Angeheftete Leitlinie verschwindet** aus dem Bestand (z. B. weil die Schulleitung sie zurückzieht): Der Eintrag wird beim Laden still übersprungen, kein Fehler.
- **Neues PDF der Schulleitung** liegt vor, die Momentaufnahme ist aber noch alt: Die App zeigt weiter die alte Fassung mit dem gelben Änderungs-Hinweis; das herunterladbare PDF passt immer zur gezeigten Fassung.
- **Suchbegriff passt auf viele Leitlinien** („Antrag“, „Sekretariat“): Treffer werden nach Titel/Alltagswörtern vor Text sortiert; alle bleiben sichtbar.
- **Handy, schmaler Bildschirm:** Kacheln „Ich möchte …“ zweispaltig, Liste als Karten (`AdminList`), Herunterladen-Knöpfe untereinander.
- **Kein Netz beim Öffnen einer Leitlinie:** Der Text kommt mit der Seite; nur Angeheftet/Zuletzt fehlen dann, ohne Fehlermeldung über die ganze Seite.

## Technical Requirements
- Performance: Übersicht und Leitlinien-Seite öffnen am Handy in unter 1 s; Suchtreffer erscheinen beim Tippen in unter 100 ms (Suche im Browser über einen kleinen Index aus Titel, Alltagswörtern und Text).
- Sicherheit: nur Lehrer-Rollen; PDFs nicht öffentlich; Angeheftet/Zuletzt per RLS nur für die eigene Person.
- Inhalte: Alltagswörter und die Zuordnung PDF ↔ Leitlinie stehen als feste Datei im Code (wie die Checklisten), nicht in der Datenbank.

## Nicht Teil dieses Features
- Kurzfassung „Auf einen Blick“ (E2)
- Neue Checklisten (PROJ-123), Entscheidungshilfe und Notfall-Ansicht (PROJ-124), Fristen (PROJ-126)
- „Steht bald an“ auf der Startseite, Hinweise an anderen Stellen der App
- Bearbeiten von Leitlinien in der App (die Leitlinien kommen von der Schulleitung)

## Offene Fragen
- Soll die Schulrecht-Suche (PROJ-88) bei einem Leitlinien-Treffer auf die neue Leitlinien-Seite verlinken? (kleiner Zusatz, ggf. in `/architecture` entscheiden)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Backend nötig?
**Ja, aber nur wenig.** Die 25 Leitlinien, ihre Alltagswörter und die Zuordnung zu den PDFs liegen fest in der App (wie die Checklisten). Eine Datenbank braucht nur das, was je Person gemerkt wird: **Angeheftet** und **Zuletzt geöffnet**. Dazu kommt ein geschützter Weg für die PDFs.

### A) Bausteine (Seitenbaum)
```
Menü (Seitenleiste, Handy-Menü, Schnellsuche)
+-- „Checklisten“ heißt jetzt „Leitlinien“

/admin/leitlinien  (Übersicht)
+-- Seitenkopf (Titel, ein Satz, Hilfe-Knopf)
+-- Suchfeld (wirkt beim Tippen)
+-- „Ich möchte …“  (8 Kacheln, 2 Spalten am Handy)
+-- Angeheftet            (nur wenn etwas angeheftet ist)
+-- Zuletzt geöffnet      (letzte 5, nur wenn vorhanden)
+-- Angefangen            (angefangene Checklisten, „3 von 8 erledigt“)
+-- Alle Leitlinien       (AdminList, Filter nach Bereich)
|   +-- Treffer mit kurzem Textausschnitt, wenn nur im Text gefunden
|   +-- Leer: „Keine Leitlinie gefunden …“
+-- Hinweis „Verbindlich ist das PDF der Schulleitung.“

/admin/leitlinien/[kennung]  (eine Leitlinie)
+-- Seitenkopf mit Brotkrumen „Leitlinien > Titel“
|   +-- Hauptaktion „Checkliste öffnen“ (nur wenn es eine gibt, mit Fortschritt)
|   +-- Anheften / Angeheftet, „Original als PDF“, ggf. Formular (Umriss)
+-- Angaben: Bereich, Stand, Zuständigkeit, Gültig ab
+-- Gelber Hinweis bei geändertem Text (wie PROJ-122)
+-- Leitlinientext (vorhandene Darstellung aus PROJ-122)
+-- Hinweis „Verbindlich ist das PDF …“
+-- Druckansicht (hell, ohne Navigation)

Alte Adressen /admin/checklisten[/id] → leiten auf die Leitlinie weiter
```
Wiederverwendet wird fast alles: Seitenkopf, Liste, Filterleiste, Hilfe-Knopf, Lade-/Fehler-/Leerzustände, Auswahl-Optik, die Originaldarstellung und die Checklisten-Seite. Neu sind nur Kacheln, Anheften-Knopf und die Suche.

### B) Daten (einfach gesagt)
**Fest in der App (eine Inhaltsdatei, kein Datenbankeintrag):**
- Je Leitlinie: lesbare Kennung für die Adresse, Titel, Bereich, Stand, Alltagswörter (mindestens 6), welche PDFs und Formulare dazugehören, welche Checkliste (falls vorhanden).
- Die 8 „Ich möchte …“-Anlässe mit Ziel.
- Der volle Leitlinientext liegt schon seit PROJ-122 in der App.
- Nicht aufgenommen: „Wahl Ausschüsse“-PDF mit Namen und die alte Teilzeit-Fassung (E4).

**Je Person in der Datenbank (nur für sie selbst sichtbar):**
- *Angeheftet*: Person, Leitlinie, Zeitpunkt. Höchstens 10.
- *Zuletzt geöffnet*: Person, Leitlinie, Zeitpunkt des Öffnens. Gezeigt werden die letzten 5; ältere Einträge werden beim Schreiben gleich aufgeräumt.
- Beim Löschen des Kontos verschwinden beide Listen mit (wie bei den Checklisten).

**Unverändert:** Haken und Durchläufe der Checklisten bleiben, wie sie sind. Die Adresse der Checkliste ändert sich, ihre Kennung nicht.

### C) Technik-Entscheidungen (mit Begründung)
1. **Suche im Browser über einen kleinen Index.** 25 Texte sind klein (rund 70 KB gesamt). So erscheinen Treffer beim Tippen sofort (Ziel unter 100 ms), ohne Server-Anfrage und ohne dass der Suchtext irgendwo gespeichert wird. Der Index wird aus Titel, Alltagswörtern und Text vorab gebaut; die ganze Sammlung liegt nicht im normalen Seitenpaket, sondern wird erst auf der Leitlinien-Seite geladen.
2. **Eigene, kleine Such-Logik statt Fremdpaket.** Gebraucht wird: Umlaute und Groß-/Kleinschreibung ignorieren, einfache Wortformen („Klassenfahrten“ → „Klassenfahrt“), Gewichtung Titel/Alltagswörter vor Text, Ausschnitt. Das ist mit etwa 100 Zeilen machbar und gut testbar; ein Paket wäre für 25 Dokumente überdimensioniert.
3. **Schnellsuche (⌘K) nutzt dieselbe Such-Logik.** Es gibt bereits die Gruppe „Checklisten“; sie wird zu „Leitlinien“ und durchsucht alle 25 statt zwei Listen. Auf dem Server, damit das Paket der Schnellsuche klein bleibt; die Regeln sind dieselben wie in der Seitensuche (ein gemeinsames Stück Code, damit beide immer gleich antworten).
4. **PDFs nur über eine geschützte Schnittstelle.** Die PDFs liegen nicht im öffentlichen Ordner der App. Eine Schnittstelle prüft die Anmeldung und die Lehrer-Rolle und gibt dann die Datei mit lesbarem Namen heraus. Ablage: **mit der App ausgeliefert, außerhalb des öffentlichen Ordners** (4,5 MB gesamt, ändert sich nur, wenn die Schulleitung ein neues PDF schickt). Das passt dazu, dass das PDF immer zur gezeigten Fassung gehört. Ein privater Speicher in der Datenbank wäre mehr Aufwand ohne Nutzen bei so wenigen, seltenen Dateien.
5. **Eine neue Seite = zwei Freigabelisten.** `/admin/leitlinien` und die Schnittstellen kommen in beide Proxy-Listen (`roles.ts`); die Wächter-Tests prüfen es.
6. **Weiterleitung statt Umbenennung der Daten.** Alte Adressen bleiben als dünne Weiterleitung bestehen; unbekannte Kennungen führen zur Übersicht, nie auf eine Fehlerseite.
7. **Zuletzt geöffnet beim Öffnen schreiben, still im Hintergrund.** Schlägt es fehl (kein Netz), sieht die Person keinen Fehler; der Text kommt ja mit der Seite.
8. **Suchtext nie in die Adresse.** Filter (Bereich) stehen in der Adresse, wie im Listen-Muster PROJ-139.
9. **Offene Frage Schulrecht-Suche:** Empfehlung **ja**, ein Treffer aus einer Leitlinie verlinkt auf deren Seite. Das ist ein einzelner Link und kostet fast nichts; kann aber auch als eigener kleiner Schritt nach dem Livegang folgen.

### D) Reihenfolge des Baus
1. Inhaltsdatei (25 Leitlinien, Alltagswörter, PDF-Zuordnung, Anlässe) und Such-Logik mit Test (20 Alltagsanfragen, Mindestzahl Wörter).
2. Datenbank: Angeheftet / Zuletzt geöffnet (mit Rückweg-Skript, RLS nur eigene Zeilen, Löschen mit Konto).
3. Übersicht und Leitlinien-Seite, Menü/Begriffe, Weiterleitungen.
4. PDF-Schnittstelle und Herunterladen.
5. Schnellsuche, Hilfe-Text, Wächter-Tests für `roles.ts`.

### E) Dependencies (Pakete)
**Keine neuen Pakete.** Alles mit vorhandenen Bausteinen (shadcn/ui, `AdminList`, `AdminFilterBar`, Seitenleiste).

### F) Risiken
- **Alltagswörter sind von Claude abgeleitet (E5)**: Lücken zeigen sich erst im Alltag. Gegenmittel: der 20-Anfragen-Test jetzt, Ergänzen später; „Keine Leitlinie gefunden“ verweist auf die Schulleitung.
- **Neue PDFs der Schulleitung** erfordern ein Neuerzeugen der Momentaufnahme und Austausch der PDFs; das ist vorhandener Ablauf aus PROJ-122.
- **Server/Client-Grenze:** Icons in Kacheln und Zeilen als fertiges Element übergeben, nie als Funktion (bekannte Produktionsfalle).


## Implementation Notes (Frontend, 2026-12-11)
**Gebaut:**
- Inhalt: `src/lib/leitlinien/inhalt.ts` (25 Leitlinien mit Adresse, Titel, ≥ 6 Alltagswörtern, PDF-Zuordnung, Prüfsumme), `anlaesse.ts` (8 Kacheln), `bereich.ts`, `adressen.ts`, `katalog.ts` (Checkliste ↔ Leitlinie), `server.ts` (Text aus der Momentaufnahme, nur Server), `such-logik.ts` (gemeinsame Suche für Seite und Schnellsuche).
- Seiten: `/admin/leitlinien` (Übersicht), `/admin/leitlinien/[slug]` (Leitlinie), `/admin/leitlinien/[slug]/checkliste/[id]` (bestehende Checklisten-Seite). `/admin/checklisten` und `/admin/checklisten/[id]` leiten weiter; unbekannte Kennungen führen zur Übersicht. `checklisteHref()` liefert jetzt die neue Adresse, damit „Weitermachen“ und Schnellsuche mitgehen.
- Menü „Checklisten“ → „Leitlinien“ (`BEGRIFFE.leitlinien`), Hilfe-Text `leitlinien`, beide Proxy-Freigabelisten (`roles.ts`), Schnellsuche-Gruppe `leitlinien` (durchsucht alle 25 mit denselben Regeln).
- Tests: `leitlinien.test.ts` (24 Alltagsanfragen, Mindestzahl Wörter, Anlässe, Weiterleitungs-Ziele), `leitlinien-uebersicht.test.tsx`; vorhandene Tests angepasst. `tsc` und alle betroffenen Testordner grün.

**Abweichungen / Entscheidungen:**
- Eine Checkliste steht unter der **ersten** Leitlinie ihrer Quellen (Reisekosten → „Dienst- und Fortbildungsreise“).
- „Ich möchte …“, Angeheftet, Zuletzt und Angefangen verschwinden, solange gesucht wird (nur die Trefferliste bleibt).
- Titel „Anträge und Stundenmeldungen“ und „Außerordentliche Vertretungen im Unterricht“ sind lesbar korrigiert (Kennung in der Momentaufnahme bleibt).
- Für Angeheftet/Zuletzt/PDF erwartet das Frontend diese Schnittstellen (im Backend-Schritt zu bauen): `GET /api/admin/leitlinien/meine` → `{angeheftet, zuletzt}`; `PUT /api/admin/leitlinien/[slug]/anheften` `{angeheftet}`; `POST /api/admin/leitlinien/[slug]/geoeffnet`; `GET /api/admin/leitlinien/[slug]/pdf?datei=original|formular-N`.
- Offen: Schulrecht-Treffer verlinkt noch nicht auf die Leitlinie (kleiner Zusatz, nach Livegang).

## Implementation Notes (Backend, 2026-12-11)
**Gebaut:**
- Migration `supabase/migrations/20261211_proj152_leitlinien_merker.sql` (+ `_down`): Tabelle `leitlinien_merker` (Person, Leitlinie, angeheftet_am, zuletzt_am), RLS nur eigene Zeilen mit Lehrer-Rolle, `ON DELETE CASCADE` (Konto löschen räumt auf), Funktionen `leitlinie_anheften` (höchstens 10, atomar mit Sperre, idempotent) und `leitlinie_geoeffnet` (behält die letzten 5). **Noch nicht eingespielt** (RLS-Änderung braucht deine Freigabe).
- Schnittstellen unter `/api/admin/leitlinien`: `GET meine`, `PUT [slug]/anheften`, `POST [slug]/geoeffnet`, `GET [slug]/pdf?datei=original|formular-N`. Alle mit `requireTeacherOrAdmin`, Zod-Prüfung, nur bekannte Kennungen (sonst 404 ohne Datenbank), Fehlertexte ohne Technik.
- PDFs: 24 Originale + 2 Formulare in `private/leitlinien/` (nicht öffentlich, 4 MB), per `outputFileTracingIncludes` in `next.config.ts` mit der Funktion ausgeliefert. „Wahl Ausschüsse“ und die alte Teilzeit-Fassung fehlen bewusst (E4). Dateiname kommt nie aus der Eingabe.
- Tests: `src/app/api/admin/leitlinien/leitlinien.test.ts` (Zugriff 401/403, Eingaben, 409 bei 10, PDF-Pfadtricks, jede Zuordnung hat ihre Datei). Gesamte Testsuite grün.

**Vor dem Livegang:** Migration einspielen (Probe zuerst), dann Deploy; Browser-Prüfung mit Lehrkraft-Konto (Anheften, Zuletzt, PDF-Download, Schnellsuche).

## QA Test Results
**Geprüft:** 2026-12-11, Code-Review der Commits 003cb8e (Frontend) und 5fa7bc8 (Backend). Kein Dev-Server, kein Playwright, Migration noch nicht eingespielt.
**Automatisch:** `npx tsc --noEmit` ohne Fehler. `npx vitest run` über Leitlinien, Checklisten, Schnellsuche, Weitermachen, Admin-Komponenten, roles, hilfe-texte, begriffe, admin-nav, workspace-theme und nachschlagen: 64 Dateien, 936 Tests, alle grün. Dazu eine eigene Such-Probe mit 60 Alltagsanfragen gegen den echten Index (nur in einer Scratch-Datei, nicht im Repo). `npm run build` lief nicht.

### Acceptance Criteria

**Menü und Adressen**
- [x] Menüpunkt „Leitlinien“ (`/admin/leitlinien`, `teacherVisible`, `BEGRIFFE.leitlinien`). Die Proxy-Listen enthalten `/admin/leitlinien` und `/api/admin/leitlinien` (`roles.ts:148`, `roles.ts:205`). Alle Schnittstellen rufen `requireTeacherOrAdmin`. Ob Azubis tatsächlich umgeleitet werden: im Browser prüfen.
- [x] `/admin/checklisten` → `/admin/leitlinien`. `/admin/checklisten/[id]` → Checkliste unter ihrer Leitlinie. Unbekannte Kennung → Übersicht. Haken und Durchläufe bleiben unverändert, weil Schnittstellen und Tabellen gleich sind.
- [x] Beide Proxy-Freigabelisten sind eingetragen, `roles.test.ts` ist grün.
- [x] Der Begriff steht in `begriffe.ts`; Seitenleiste und Schnellsuche lesen ihn von dort.

**Übersicht**
- [x] `AdminPageHeader` mit Titel, einem Satz und Hilfe. Die Hilfe ist über `hilfe-seiten.ts` zugeordnet und wird mit `ERBEN` an die Unterseiten weitergegeben. Ob `npm run hilfe:leseseite` gelaufen ist, wurde nicht geprüft.
- [x] Suchfeld und 8 Kacheln „Ich möchte …“, alle mit gültigem Ziel (Test). Am Handy zwei Spalten.
- [x] 25 Leitlinien über `AdminList`: Titel, „mit Checkliste“, Bereich, Stand. Sortiert nach Titel, Filter Bereich über `AdminFilterBar`. Zur Wortwahl „Bereich“ siehe L5.
- [x] Die Abschnitte „Angeheftet“ und „Zuletzt geöffnet“ erscheinen nur, wenn es Einträge gibt; höchstens 5 zuletzt geöffnete. Funktioniert erst nach der Migration.
- [x] Abschnitt „Angefangen“ mit „x von y erledigt“. Kleine Abweichung zur Detailseite, siehe L8.
- [x] Der Hinweis „Verbindlich ist das PDF der Schulleitung.“ steht auf der Übersicht (`leitlinien-uebersicht.tsx:225`).

**Suche**
- [x] Jede Leitlinie hat mindestens 6 Alltagswörter (Test).
- [x] Durchsucht werden Titel, Alltagswörter und Text, gewichtet 100 / 60 / 10.
- [~] Groß-/Kleinschreibung, Umlaute und Bindestriche funktionieren. Wortformen nur teilweise: siehe M2.
- [~] Ein reiner Text-Treffer zeigt einen Ausschnitt. Bei Suchwörtern mit Umlaut fehlt das Wort im Ausschnitt oft, siehe L1.
- [x] Die Suche wirkt beim Tippen, der Suchtext steht nicht in der Adresse (`useListFilters`). Dass sich die Seite dabei nicht verschiebt, lässt sich nur im Browser prüfen.
- [x] Test mit 24 Alltagsanfragen ist grün. Das Spec-Beispiel „AU“ besteht ihn aber nicht, siehe M1.
- [~] Ohne Treffer erscheint der richtige Satz, aber über `AdminEmptyState` statt `AdminFilterEmpty`, siehe L4.

**Schnellsuche**
- [x] Eigene Gruppe „Leitlinien“ mit derselben Such-Logik (`gruppen.ts:316-329`); der Treffer verlinkt auf die Leitlinien-Seite. Der Index wird einmal je Server-Instanz gebaut, das dürfte die Suche nicht spürbar langsamer machen. Gemessen ist das nicht, nur im Browser prüfbar.

**Seite einer Leitlinie**
- [ ] Brotkrumen und Titel sind da, Bereich und Stand stehen in der Beschreibung. **Zuständigkeit und „Gültig ab“ fehlen**, siehe M4.
- [x] Der Text wird mit der Darstellung aus PROJ-122 gesetzt (`OriginalAnsichtView`, `mitKopf={false}`). Ob lange Tabellen in sich scrollen: im Browser prüfen.
- [~] Die grüne Hauptaktion zur Checkliste mit Fortschritt ist gebaut. Den Knopf „Checkliste öffnen“ gibt es heute aber nirgends, siehe M3.
- [x] „Original als PDF“ als Umriss-Knopf, ausgenommen „Wahl Ausschüsse“; Formulare bei „Erste Hilfe“ und „Fächerbefreiungen“. Dateiname z. B. `Leitlinie Dienst- und Fortbildungsreise.pdf` über `filename*`.
- [x] PDFs liegen nur hinter `requireTeacherOrAdmin`, nicht unter `public/`.
- [x] Knopf „Anheften“ / „Angeheftet“ mit `aria-pressed`, Optik `GEWAEHLT`, Wechsel von Wort und Icon. Funktioniert erst nach der Migration.
- [x] „Zuletzt geöffnet“ wird beim Öffnen still eingetragen (`meldeGeoeffnet`).
- [x] Der Hinweis „Verbindlich …“ kommt über `OriginalAnsichtView` (`original-ansicht.tsx:28`).
- [x] Gelber Hinweis bei abweichender Prüfsumme (`leitlinie-seite.tsx:124`). Alle 25 Prüfsummen stimmen heute (Test).
- [x] Druckansicht: Seitenkopf mit Titel und Bereich/Stand, Aktionen `print:hidden`, Druck hell. Das tatsächliche Druckbild nur im Browser prüfbar.

**Angeheftet und Zuletzt**
- [x] Gilt je Konto: die RLS lässt nur eigene Zeilen mit Lehrer-Rolle zu. Wirksam erst nach der Migration.
- [x] Höchstens 10, atomar über eine Sperre je Person; beim elften Fehler 409 mit dem Satz „Du hast schon 10 Leitlinien angeheftet. Löse zuerst eine.“, angezeigt als Toast.
- [x] `ON DELETE CASCADE` auf `auth.users`.

**Allgemein**
- [x] `loading.tsx` mit `AdminLoadingState`. Die Liste ist sofort da, Angeheftet/Zuletzt/Angefangen laden still nach.
- [~] Kein `AdminErrorState` mit „Erneut versuchen“. Das ist nach dem Spec-Satz „zeigen bis dahin nichts“ vertretbar.
- [x] Nur `ws-*`-Tokens, höchstens 1 Pille je Zeile, Bedienelemente `min-h-11`, eine grüne Aktion.
- [~] Der Hilfe-Text ersetzt den alten und `hilfe-texte.test.ts` ist grün. Der Knopf **Checkliste öffnen** kommt in der Oberfläche aber nie vor, siehe M3.

**Edge Cases:** „Stand: nicht angegeben“ ✓. Teilzeit: nur die gültige Fassung ✓, Suche führt dorthin aber erst auf Platz 2 (L2). „Wahl Ausschüsse“: der Text enthält keine Personennamen und es gibt kein PDF ✓. Keine Kopplung an den Kalender ✓. Alte Lesezeichen ✓. Verschwundene angeheftete Leitlinie wird übersprungen (`meine/route.ts:24`, Übersicht `flatMap`) ✓. Kein Netz: still, ohne Fehler über die ganze Seite ✓.

### Bugs

**Critical:** keine. **High:** keine.

**Medium**
- **M1 – „AU“ findet die Krankmeldung nicht.** Das Spec-Beispiel und Alltagswort „AU“ liefert alle 25 Leitlinien. Vorne stehen Aufsichtspflicht, Außerordentliche Attestpflicht, Außerordentliche Vertretungen und Klassenfahrt (Titel-Präfix „au“ = 100 Punkte); „Krank- und Gesundmeldung“ steht nicht unter den ersten 4. Ursache: Suchwörter ab 2 Zeichen passen als Präfix auf jedes Wort (`such-logik.ts:40`, `such-logik.ts:45`). Vorschlag: Suchwörter unter 3 Zeichen nur als ganzes Wort werten. Nachstellen: Übersicht → „AU“ tippen.
- **M2 – Häufige Wortformen fehlen.** „Krankheit“ liefert nur 2 reine Text-Treffer (Attestpflicht, Vertretungen), aber nicht die Krankmeldung. „erkrankt“ liefert 0 Treffer, „Urlaub“ nur einen Text-Treffer. Ursache: `stamm` (`such-logik.ts:31-34`) kürzt nur eine Endung, und `passt` (`such-logik.ts:47`) erlaubt höchstens 2 Zeichen Überlänge. Vorschlag: Alltagswörter ergänzen („Krankheit“, „erkrankt“) und/oder Endungen wie -heit/-ung/-keit abschneiden. Dazu ein Test.
- **M3 – Den Knopf „Checkliste öffnen“ gibt es heute nirgends, Hilfe-Text und AC passen nicht.** Beide Checklisten (Dienstreise beantragen, Reisekosten abrechnen) hängen an „Dienst- und Fortbildungsreise“. Diese Seite zeigt deshalb „Checkliste: Dienstreise beantragen“ (grün) und „Checkliste: Reisekosten abrechnen“ (Umriss) (`leitlinie-seite.tsx:84`). Die Hilfe sagt „Wähle auf der Leitlinie **Checkliste öffnen**“ (`hilfe-texte.ts`, Aufgabe „Eine Checkliste abarbeiten“). Der Test merkt das nicht, weil der Text im Code vorkommt. Vorschlag: den Hilfe-Text neutral formulieren („Wähle auf der Leitlinie die Checkliste.“) oder die Knopfnamen angleichen.
- **M4 – Zuständigkeit und „Gültig ab“ fehlen auf der Leitlinien-Seite.** Das AC verlangt sie „wo vorhanden“. Gezeigt werden nur Bereich und Stand (`leitlinie-seite.tsx:67`); weder Momentaufnahme noch `inhalt.ts` enthalten diese Felder. Entweder nachziehen oder das AC bewusst streichen (Entscheidung des Nutzers).

**Low**
- **L1 – Im Ausschnitt fehlt bei Umlauten das Suchwort.** Die Stelle im Absatz wird mit der umlautfreien Stammform gesucht (`such-logik.ts:89`: „prufung“ in „…prüfung…“). Wird sie nicht gefunden, beginnt der Ausschnitt am Absatzanfang. Belegt: „Prüfung“ → Ausschnitte von „Eintragung Kalender – Anleitung – Horde“ und „Stundenausfall und Stundenmehrung“ enthalten kein „Prüfung“. Vorschlag: auch im Absatz normalisiert suchen.
- **L2 – „Teilzeit“ zeigt die gültige Fassung erst auf Platz 2.** Vorne steht „Freie Unterrichtstage bei Vollzeit und Teilzeit“ (Titel-Treffer, 180 Punkte), dahinter „Anträge und Stundenmeldungen“ (90). Laut Edge Case soll die Suche „dorthin“ führen. Vorschlag: „Teilzeit“ in den Titel-Vergleich einbeziehen oder einen Gewichtsbonus geben.
- **L3 – „Krankmeldung“:** „Außerordentliche Attestpflicht“ (Alltagswort „Krankmeldung Schüler“) steht vor „Krank- und Gesundmeldung – Personal“ (beide 90 Punkte, Gleichstand nach Alphabet).
- **L4 – Leer-Zustand über `AdminEmptyState` statt `AdminFilterEmpty`** (`leitlinien-uebersicht.tsx:205`), mit eigenem Knopf „Suche zurücksetzen“. Text und Verhalten stimmen, das Muster weicht ab.
- **L5 – Wörterliste: „Bereich“ bedeutet laut DESIGN.md nur Spedition/Tourismus.** Filter, Spalte und Marke „Bereich: Interne Kommunikation“ sowie „Alle Bereiche“ (`leitlinien-uebersicht.tsx:45-48`, `:117`) benutzen das Wort für die Gliederung des Qualitätshandbuchs. Die Spec fordert „Bereich“ selbst. Bitte entscheiden: z. B. „Gebiet“/„Thema der Schule“ oder eine Ausnahme in `begriffe.ts` festhalten.
- **L6 – Kommentar und Code der Migration widersprechen sich.** Kopf: „nur die letzten 5 nicht angehefteten bleiben“ (`20261211_proj152_leitlinien_merker.sql:8`). Der Code behält die letzten 5 einschließlich angehefteter (`:89-93`). Das Verhalten passt zum AC, nur der Kommentar ist falsch.
- **L7 – Abweichende „angefangen“-Regel.** Die Übersicht zeigt eine Checkliste schon ab „0 von N erledigt“ als angefangen (`leitlinien-uebersicht.tsx:78`), die Detailseite erst ab einem Haken (`leitlinie-seite.tsx:41`).
- **L8 – Vor der Migration bleibt „Anheften“ ohne Erklärung ausgegraut.** `ladeMeine` schlägt fehl, `angeheftet` bleibt `null` (`leitlinie-seite.tsx:93`). Nach der Migration erledigt; bei einem Fehler der Schnittstelle fehlt aber jeder Hinweis.
- **L9 – Commit-Hygiene.** Der Backend-Commit 5fa7bc8 enthält auch PROJ-18-Änderungen (push-erinnerung, push-lauf-protokoll, rate-limit). Das hat nichts mit PROJ-152 zu tun, beim Deploy beachten.

### Sicherheits-Audit
- **Zugriff:** Seiten und Schnittstellen stehen in beiden Proxy-Listen. Jede Route (`meine`, `anheften`, `geoeffnet`, `pdf`) ruft zuerst `requireTeacherOrAdmin`. Unbekannte Kennungen ergeben 404, ohne dass die Datenbank gefragt wird. ✓
- **PDF-Route:** Der Dateiname kommt nur aus `inhalt.ts` (Slug über Nachschlagen, `datei` nur `original` oder `^formular-(\d{1,2})$`). `../`, `%2e%2e` und absolute Pfade sind nicht möglich. Dateien liegen in `private/leitlinien/` außerhalb von `public/`. `Cache-Control: private, no-store`, `nosniff`, `attachment`. „Wahl Ausschüsse“ hat kein PDF und die alte Teilzeit-Fassung ist nicht abgelegt ✓. Kleinigkeit: `formular-00` liefert 404 „gerade nicht verfügbar“ plus Log-Eintrag; harmlos.
- **`outputFileTracingIncludes`:** Der Schlüssel `'/api/admin/leitlinien/[slug]/pdf'` passt laut picomatch-Prüfung auf die Route. Ob die PDFs wirklich in der Vercel-Funktion landen, ist nicht belegt: kein Build gelaufen. **Vor dem Livegang prüfen** (siehe unten).
- **RLS und Funktionen:** RLS ist an, `REVOKE ALL … FROM anon` für Tabelle und Funktionen, `EXECUTE` nur für `authenticated`. Alle vier Regeln prüfen `owner_id = auth.uid() AND has_teacher_role()`. Die Funktionen laufen als SECURITY INVOKER, die RLS gilt also auch dort. Die Kennung wird in der Datenbank per Regex und CHECK geprüft. Die Grenze 10 sitzt atomar hinter `pg_advisory_xact_lock` je Person. „Letzte 5“ wird beim Schreiben aufgeräumt. ✓
- **Eingaben:** Zod `.strict()` auf `{angeheftet: boolean}`, ungültiges JSON ergibt 400. Fehlertexte sind deutsche Sätze ohne Technik; Datenbank-Fehler werden nur im Server-Log protokolliert. ✓
- **Server/Client-Grenze:** Die Server-Seiten übergeben nur einfache Daten (`eintraege`, `detail`). Icons werden nur innerhalb von Client-Komponenten benutzt (`SearchX` an `AdminEmptyState` client→client). ✓
- **Datenschutz:** Der Suchtext steht nicht in der Adresse, die Schnellsuche protokolliert ihn nicht. Der volle Text aller 25 Leitlinien (~70 KB) geht nur auf `/admin/leitlinien` an angemeldete Lehrer-Rollen. Ist so geplant ✓. Namen in „Zuständigkeiten – Abwesenheit Schulleitung“ sind nur für Lehrer-Rollen sichtbar ✓.

### Nur im Browser oder nach der Migration prüfbar
1. Erst die Probe `supabase/tests/proj152_leitlinien_merker_probe.sql`, dann die Migration einspielen. Danach: Anheften, Lösen, beim elften Anheften den Toast, Zuletzt geöffnet (höchstens 5), dasselbe Konto auf zweitem Gerät, Konto löschen räumt auf.
2. PDFs im Deploy (Vorschau): Download „Original als PDF“ und beide Formulare, Dateiname im Browser, 401/403 ohne Anmeldung bzw. als Azubi. Alternativ lokal `npm run build` und prüfen, ob `.next/server/app/api/admin/leitlinien/[slug]/pdf/route.js.nft.json` die Dateien unter `private/leitlinien` enthält.
3. Azubi wird von `/admin/leitlinien` umgeleitet; Schnittstellen antworten 403.
4. Weiterleitungen `/admin/checklisten` und `/admin/checklisten/dienstreise-beantragen`; Brotkrumen auf der Checkliste unter der Leitlinie (es gibt keinen Schritt zurück zur Leitlinie selbst).
5. Schnellsuche ⌘K: Gruppe „Leitlinien“, Ausschnitt, Tempo.
6. Handy 375 px (Kacheln zweispaltig, Karten, Knöpfe untereinander), 768 px, 1440 px; Hell/Dunkel; Tastatur und Vorlesen; Druckbild.
7. `npm run hilfe:leseseite` nach der Hilfe-Änderung.

### Empfehlung
Keine Critical- oder High-Bugs, formal also freigabefähig. **Empfehlung: noch nicht „Approved“.** Vorher M1–M3 beheben (kleine Änderungen an Such-Logik, Alltagswörtern und Hilfe-Text), M4 entscheiden, die Migration einspielen und die Browser-Prüfung (Punkte 1–3) machen.

### Nachbesserung nach QA (2026-12-11)
- M1 behoben: Suchwörter unter 4 Zeichen („AU“) passen nur als ganzes Wort.
- M2 behoben: „Krankheit“, „erkrankt“, „Erkrankung“ als Alltagswörter der Krankmeldung (Test ergänzt).
- M3 behoben: Mehrere Checklisten heißen „Checkliste öffnen: <Name>“; Hilfe-Text passt dazu.
- M4 erledigt: Kriterium „Zuständigkeit“ und „Gültig ab“ gestrichen (Entscheidung des Nutzers).
- L1 behoben (Ausschnitt findet Umlaute), L2/L3 behoben (ein ganzes Alltagswort zählt +70; „Teilzeit“ und „Krankmeldung“ führen auf Platz 1), L4 behoben (`AdminFilterEmpty` mit eigenem Satz), L5 behoben (Gliederung heißt „Gebiet“, in `begriffe.ts` und DESIGN.md), L6 behoben (Kommentar der Migration), L7 behoben („angefangen“ erst ab einem Haken, wie auf der Detailseite), L8 behoben (Anheften bleibt benutzbar, wenn der Stand nicht geladen werden kann).
- L9: Commit-Verlauf bereinigt, fremde PROJ-18-Änderungen liegen wieder uncommittet im Arbeitsverzeichnis.
- Bekannt: Commit 5fa7bc8 enthält versehentlich fremde PROJ-18-Änderungen (Push-Cron); vor dem Push trennen.

## Deployment
- **Produktion:** https://spedilern.vercel.app (Deploy 2026-12-11, CLI aus sauberem Worktree)
- **Datenbank:** Migration `20261211_proj152_leitlinien_merker.sql` am 2026-12-11 eingespielt, Probe bestanden (rls, Grenze 10, letzte 5, Fremdsicht, Azubi gesperrt).
- **Nummer:** Das Feature hieß anfangs PROJ-151; die Nummer war auf `origin/main` schon an „Lösungen per Link teilen“ vergeben und wurde vor dem Deploy auf PROJ-152 geändert (frühe Commits tragen noch PROJ-151).
- **Geprüft:** Build und PDF-Einbindung (`.nft.json` enthält `private/leitlinien`), Testsuite 5943 grün, ohne Anmeldung: Seiten leiten zur Anmeldung, Schnittstellen und PDF antworten 401.
- **Offen:** Browser-Prüfung mit Lehrkraft-Konto (Anheften, Zuletzt, PDF-Download, Schnellsuche, Handy, Druck), Azubi-Umleitung.
