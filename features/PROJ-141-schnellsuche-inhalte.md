# PROJ-141: Schnellsuche findet auch Inhalte (Phase 6, Teil 3b)

## Status: Architected
**Created:** 2026-12-01
**Last Updated:** 2026-12-02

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

### Überblick in einem Satz
Die bestehende Schnellsuche bekommt **eine** neue, nur lesende Schnittstelle, die alle Inhaltsgruppen gleichzeitig mit den Rechten der Person durchsucht. Seiten und Aktionen bleiben im Browser und erscheinen sofort.

### A) Aufbau der Oberfläche
```
Schnellsuche (⌘K / Strg+K, bestehender Dialog, am Handy bildschirmfüllend)
+-- Eingabefeld „Seite, Frage, Nachweis, Material …“ (max. 100 Zeichen)
+-- Statuszeile (nur Screenreader + ruhig sichtbar): „Sucht …“ / „12 Treffer“
+-- Trefferliste
|   +-- Seiten            (sofort, im Browser gefiltert, inkl. Alltagswörter)
|   +-- Aktionen          (sofort, wie heute)
|   +-- Fächer und Themen ┐
|   +-- Fragen            │
|   +-- Leistungsnachweise│ vom Server, ab 2 Zeichen,
|   +-- Übungsprüfungen   │ je Gruppe höchstens 4 Treffer
|   +-- Materialien       │ + Zeile „Alle n anzeigen“
|   +-- Regal             │
|   +-- Lehrerzimmer      │
|   +-- Checklisten       │
|   +-- Schulrecht        ┘ (+ „Im Schulrecht nach „…“ suchen“)
|   +-- Nutzer            (zuletzt, ab 3 Zeichen, nur wer die Nutzerliste öffnen darf)
+-- Bereichs-Hinweis      „3 Treffer in Tourismus anzeigen“ (nur mit Umschalter)
+-- Fußzeile bei Teilausfall „Nicht alles konnte durchsucht werden“
+-- Leerzustand           „Nichts gefunden für „…““ + Vorschlag
```
Jeder Treffer: Symbol der Gruppe · Titel mit hervorgehobenem Suchwort · eine ruhige Herkunftszeile (`ws-muted`), höchstens zwei Zeilen, mindestens 44 px hoch.

**Neue Bausteine** (alle unter `src/components/admin/schnellsuche/`):
- **Treffer-Zeile** – Titel, Hervorhebung, Herkunftszeile, „ausgeblendet“-Hinweis
- **Bereichs-Hinweis** und **Statuszeile** (mit Ansage für Screenreader)
- **Such-Hook** – wartet kurz nach dem Tippen, bricht alte Anfragen ab, verwirft späte alte Antworten, hält die alten Treffer sichtbar, bis neue da sind (kein Flackern)

Die bestehende `admin-command-palette.tsx` wird umgebaut, nicht ersetzt. Weiter mit shadcn-`Command` (cmdk), aber mit **eigener Reihenfolge statt der eingebauten Filterung**: Nur so können Server-Treffer neben Seiten stehen, ohne dass cmdk sie wegsortiert, und nur so steht „krank“ → Abwesenheiten sicher oben.

### B) Daten – was gespeichert wird
**Nichts Neues.** Die Suche liest nur vorhandene Tabellen. Es gibt keinen Suchverlauf, keine Protokollzeile, keinen Zwischenspeicher mit Suchtext.

Was die Schnittstelle je Treffer zurückgibt:
- Gruppe, Kennung, Titel
- kurzer Textausschnitt rund um die Fundstelle (nur bei Fragen, Antworten, Schulrecht)
- Herkunftszeile (z. B. „LOP › Luftfracht“, „SP10C · Entwurf“, bei „Alle Bereiche“ zusätzlich der Bereich)
- Ziel-Adresse
- je Gruppe die Gesamtzahl (für „Alle n anzeigen“)
- Liste der Gruppen, die ausgefallen sind
- ggf. Bereichs-Hinweis: Bereich + Anzahl

**Schulrecht** liegt heute nur im Python-Kern. Damit die Suche ohne Kern-Aufruf und ohne Kaltstart (bis 10 s) auskommt, bekommt die App ein kleines **Inhaltsverzeichnis als Datei im Code** (Rechtsquelle, Paragraph, Überschrift). Es wird per Skript aus dem Kern erzeugt (`npm run schulrecht:verzeichnis`), wie schon die Hilfe-Leseseite. Nach jeder Pflege der Schulrecht-Aufbereitung wird es neu erzeugt; ein Test meldet, wenn es fehlt oder leer ist.

**Alltagswörter** („krank“, „Noten“, „Kahoot“ …) stehen als Liste im Code bei den Menüeinträgen (`admin-nav.ts`, dort gibt es schon `aliases`). Ein Test sichert die Zuordnungen ab.

### C) Technische Entscheidungen (mit Begründung)

| Entscheidung | Warum |
|---|---|
| **Eine Schnittstelle für alle Gruppen** (`/api/admin/schnellsuche`), die Gruppen laufen auf dem Server gleichzeitig | Eine Anmeldeprüfung, ein Zähler fürs Bremsen, eine Antwort. Fällt eine Gruppe aus oder braucht länger als ca. 2 s, kommt sie als „ausgefallen“ zurück und die anderen erscheinen trotzdem (E). |
| **Suchtext nur im Nachrichtenkörper** (POST), nie in der Adresse | Adressen landen in Protokollen von Vercel und Browser; der Körper nicht (D). Fehlermeldungen nennen den Suchtext nie. |
| **Rechte über die Anmeldung der Person** (Zeilenschutz der Datenbank), dazu dieselben Zusatzbedingungen wie die jeweilige Listenseite | Die Suche kann so nie mehr zeigen als die Seite. Jede Gruppe ist ein eigener kleiner Baustein, der die Bedingungen der Listen-Schnittstelle **wiederverwendet**, statt sie nachzubauen (z. B. Materialien nur eigene, Regal nur freigegebene, Papierkorb nie). |
| **Nutzer: eine kleine Lesefunktion in der Datenbank** (neue Migration) | Die E-Mail liegt in der Anmeldetabelle. Heute lädt die Nutzerliste dafür alle Konten seitenweise, das ist für eine Tippsuche zu langsam. Die Funktion sucht Name/E-Mail mit denselben Bereichs- und Rollenregeln wie die Nutzerliste, gibt nur Kennung, Namen (oder E-Mail, wenn kein Name da ist) und Bereich zurück und darf nur vom Server aufgerufen werden. Azubis erreichen sie nie. |
| **Umlaute ohne Datenbank-Erweiterung**: der Server erzeugt je Wort die Schreibweisen (ä ↔ ae, ö ↔ oe, ü ↔ ue, ß ↔ ss); jedes Wort muss in einer seiner Schreibweisen vorkommen | Reicht für alle genannten Fälle, keine Änderung an der Datenbank, gut testbar. `%` und `_` gelten wörtlich – das gibt es schon (`question-search.ts`). Höchstens 6 Wörter. |
| **Kein Suchindex nötig** | Bei der heutigen Menge (einige tausend Fragen, wenige hundert sonst) ist die einfache Textsuche weit unter 1 s. Wird es später zu langsam, kann ein Index nachgerüstet werden, ohne dass sich an der Oberfläche etwas ändert. |
| **Reihenfolge auf dem Server je Gruppe**: zuerst Treffer am Titelanfang, dann im Text; Gruppen in fester Reihenfolge | Gleiches Ergebnis auf jedem Gerät; testbar. |
| **Bremse: eigener Zähler „suche“** (ca. 60 Anfragen je Minute) im bestehenden Rate-Limit | Tippen erzeugt viele Anfragen; der normale Schreib-Zähler würde sonst andere Aktionen mitbremsen. Hinweis bei Überschreitung: „Kurz durchatmen – die Suche geht gleich wieder.“ |
| **Bereich (E3)**: der Server liest den Umschalter beim Absenden. Findet er im gewählten Bereich nichts, zählt er nur noch, wie viele Treffer es in anderen Bereichen gäbe | Ein Klick auf den Hinweis sucht in diesem Bereich (der Server prüft, ob die Person ihn wählen darf). Erst das Öffnen eines Treffers stellt den Umschalter um, mit Toast. Ohne Umschalter kein Hinweis. |
| **„Alle n anzeigen“ und „Im Schulrecht suchen“** übergeben den Suchtext über den Verlaufseintrag (`searchState`, wie PROJ-139) | Der Suchtext steht nie in der Adresse. |
| **Ziele, die es noch nicht gibt**, werden ergänzt: Lerninhalte mit aufgeklappter Frage, Übungsprüfungen und Regal „an dieser Stelle“, Schulrecht an einem Paragraphen | Die Seiten lesen dafür eine Kennung aus der Adresse (keine Suchtexte). Ist der Eintrag inzwischen weg, zeigt die Seite „Diesen Eintrag gibt es nicht mehr“. |
| **Neue Schnittstelle in beide Freigabelisten für Lehrkräfte** (`roles.ts`), nicht für Azubis | Bekannte Falle (sonst Fehler 403 im Live-Betrieb); die Wächter-Tests prüfen es. |

**Was im Browser passiert, was auf dem Server:**
- Browser: Seiten, Aktionen, Alltagswörter, Hervorhebung, Warten nach dem Tippen, Abbrechen alter Anfragen, Offline-Hinweis („Gerade keine Verbindung“), „Bitte neu anmelden“ bei abgelaufener Sitzung, ⌘/Strg+Enter = neuer Tab, Nachfrage bei ungespeicherten Änderungen (`mayNavigate`, wie heute).
- Server: Rechte, Bereich, Suche je Gruppe, Kürzen auf 4 Treffer + Gesamtzahl, Bereichs-Hinweis, Bremse, Nachweis-Code ohne Bindestrich und unabhängig von Groß/Klein.

### D) Bausteine und Reihenfolge des Baus
1. **Such-Kern (Bibliothek)**: Text säubern (Leerzeichen, 100 Zeichen, Sonderzeichen), Wörter und Umlaut-Schreibweisen, Rangfolge, Textausschnitt. Reine Funktionen mit Tests.
2. **Server**: Schnittstelle, ein Baustein je Gruppe, Nutzer-Lesefunktion (Migration + Rückweg), Bremse, Freigabelisten, Schulrecht-Verzeichnis. Rechte-Tests je Gruppe (fremder Nachweis, fremdes Material, nicht freigegebenes Regal, fremde „nur für Nachweise“-Fragen, Nutzer außerhalb des Zugriffs, Azubi = 403).
3. **Oberfläche**: Umbau der Schnellsuche, Treffer-Zeile, Hook, Bereichs-Hinweis, Alltagswörter.
4. **Ziel-Seiten**: Kennung in der Adresse lesen (Lerninhalte, Übungsprüfungen, Regal, Schulrecht) und „gibt es nicht mehr“.
5. **Abschluss**: B7 im Plan abhaken, Hilfetext der Schnellsuche (falls vorhanden) anpassen.

### E) Abhängigkeiten (Pakete)
Keine neuen Pakete. Genutzt wird, was da ist: `cmdk` (über shadcn `Command`), `zod`, Supabase.

### F) Offene Punkte für die Umsetzung
- **Freigegeben 2026-12-02:** Design und A1–A3 bestätigt; Schulrecht über die Verzeichnis-Datei (nicht live vom Kern).
- Die Migration (Nutzer-Lesefunktion) wird wie üblich vor dem Push eingespielt; Probe und Migration als Link nennen.

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
