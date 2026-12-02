# PROJ-141: Schnellsuche findet auch Inhalte (Phase 6, Teil 3b)

## Status: Deployed
**Created:** 2026-12-01
**Last Updated:** 2026-12-02 (QA-Korrekturen)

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

## Implementation Notes – Frontend (2026-12-02)

**Gebaut:** Vertrag und Texthilfen (`src/lib/schnellsuche.ts`), Such-Hook und Treffer-Zeile (`src/components/admin/schnellsuche/`), umgebaute `admin-command-palette.tsx` (eigene Reihenfolge statt cmdk-Filter), Alltagswörter (`suchwoerter` in `admin-nav.ts`), Ziel-Seiten (`?frage=`, `?set=`, `?material=`, `?kuerzel=&nr=`). Tests, Typprüfung und Build sind grün. Nicht im Browser angesehen.

**Vertrag für das Backend** (Typen in `src/lib/schnellsuche.ts`):
- `POST /api/admin/schnellsuche` mit `{ q, bereich? }` → `SuchAntwort`; 401 = neu anmelden, 429 = gebremst.
- Ziel-Adressen liefert der Server in `treffer.ziel`: Frage `/admin/inhalte?fach=&thema=&frage=`, Übungsprüfung `/admin/exam-sets?set=`, Regal `/admin/werkzeugkiste?tab=regal&material=`, Schulrecht `/admin/schulrecht?kuerzel=&nr=`. Nutzer ohne Detailrecht: `ziel` = Nutzerliste, `suche` = Name.
- `GET /api/admin/werkzeugkiste/regal` muss zusätzlich `id` verstehen (genau dieser Eintrag, gleiche Sichtbarkeit). Bis dahin findet `?material=` nur Einträge der ersten Seite.
- `andereBereiche` nur, wenn der gewählte Bereich nichts liefert; `bereich` in der Anfrage prüft der Server.

**Abweichungen vom Design:**
- Der Suchtext für „Alle n anzeigen“ wird nur im Arbeitsspeicher übergeben (`handOverSearch` in `use-list-filters.ts`), nicht über `router.push` mit Verlaufseintrag; die Zielseite legt ihn dann in den Verlaufseintrag.
- Fächer/Themen, Übungsprüfungen und Checklisten haben kein Suchfeld: „Alle n anzeigen“ öffnet dort die Seite ohne Suchtext (Kriterium B nur teilweise erfüllt, Entscheidung offen).
- In der Ansicht „Treffer in anderem Bereich“ gibt es kein „Alle n anzeigen“.
- Seiten, die nur über ihre Beschreibung passen, stehen als „Weitere Seiten“ hinter den Inhalten.

## Implementation Notes – Backend (2026-12-02)

**Gebaut:**
- **Schnittstelle** `POST /api/admin/schnellsuche` (`requireContentAdmin`): Suchtext nur im Körper, auf 100 Zeichen gekürzt, `Cache-Control: no-store`. Alle Gruppen laufen gleichzeitig, je Gruppe Frist 2 s; Fehler oder Fristablauf → `ausgefallen`, die anderen erscheinen. Protokolliert wird nur der Gruppenname, nie der Suchtext.
- **Such-Kern** `src/lib/schnellsuche-server.ts`: Wörter (höchstens 6) mit Schreibweisen (Original, ä → ae, ae → ä), ein `.or()`-Filter je Wort (alle Wörter müssen passen, `%`/`_` wörtlich über `likePattern`), Rang (Titelanfang › Titel › Text), Ausschnitt um die Fundstelle, Code ohne Bindestrich.
- **Ein Baustein je Gruppe** (`_lib/gruppen.ts`), alle mit der Anmeldung der Person (Zeilenschutz) und den Bedingungen der Listenseite:
  - Fächer/Themen, Fragen, Übungsprüfungen: `deleted_at IS NULL`, Bereich der Leiste; Fragen nur an nicht gelöschten Fächern, private Nachweis-Fragen nur für den Super-Admin, Fund auch in Antworten (Ausschnitt „Antwort: …“), ausgeblendete mit `ausgeblendet`.
  - Nachweise: Sichtbarkeit über `can_view_assessment` (RLS), Titel/Klasse/Code; Treffer nur Titel, Klasse, Stand – keine Noten oder Namen.
  - Materialien: nur `owner_id = ich`, wie „Meine Materialien“ (Titel, Skriptname).
  - Regal: über `regal_liste` (entscheidet die Sichtbarkeit) mit dem längsten Wort in jeder Schreibweise, danach müssen im Speicher alle Wörter in Titel oder Notiz stehen. Eigene Freigaben fallen weg (stehen unter Materialien).
  - Lehrerzimmer: Titel, nie gelöscht oder gesperrt (`hidden_at`), auch nicht für Autor/in oder Moderation. Bereichsfrei.
  - Checklisten und Schulrecht: aus dem Code (keine Datenbank, kein Kern-Aufruf).
  - Nutzer: ab 3 Zeichen über die neue Datenbankfunktion `schnellsuche_nutzer` (nur `service_role`). Regeln wie `GET /api/admin/users`: Lehrkräfte nur Azubis mit Bereich im gewählten Bereich, Super-Admin alle Konten; ohne Detailrecht `ziel` = Nutzerliste + `suche`.
- **Bereich (E3):** `bereich` in der Anfrage muss ein vorhandener Bereich sein (sonst 400). Haben die Bereichs-Gruppen (Fächer, Fragen, Nachweise, Übungsprüfungen, Nutzer) im gewählten Bereich nichts, zählt der Server die Treffer der anderen Bereiche (`andereBereiche`), nur bei mehr als einem Bereich und nicht in „Alle Bereiche“.
- **Bremse:** eigener Zähler `suche` (60 je Minute) in `rate-limit.ts`; der Proxy antwortet mit „Kurz durchatmen – die Suche geht gleich wieder.“
- **Freigabeliste:** `/api/admin/schnellsuche` in `TEACHER_API_PATH_PREFIXES` (Wächter-Test grün).
- **Regal `?id=`:** `GET /api/admin/werkzeugkiste/regal?id=` sucht den Eintrag in dem, was `regal_liste` der Person zeigt (bis 2 000 Karten), sonst leere Liste.
- **Schulrecht-Verzeichnis:** `src/lib/schulrecht-verzeichnis.json` (10 Quellen, 663 Stellen, nur Kürzel/Nummer/Überschrift), erzeugt mit `npm run schulrecht:verzeichnis` aus dem Kern (`KERN_PFAD`, Standard `~/Schule/Werkzeugkiste`). Test prüft: vorhanden, nicht leer, eindeutig, kein Wortlaut.

**Migration:** `supabase/migrations/20261202_proj141_schnellsuche_nutzer.sql` (rein additiv, Rückweg `_down.sql`), Probe `supabase/tests/proj141_schnellsuche_probe.sql`. Muss vor dem Push eingespielt sein; ohne sie fällt nur die Gruppe „Nutzer“ aus.

**Tests:** `schnellsuche-server.test.ts` (13), `api/admin/schnellsuche/route.test.ts` (29: Zugang, Eingabe, Reihenfolge, Rechte je Gruppe, Nutzer-Regeln, Teilausfall und Frist, Suchtext nicht im Protokoll, Bereichs-Hinweis), Regal-Einzelabruf (2), Rate-Limit (1), Verzeichnis (3). Gesamte Suite 5 574 grün, Build grün.

**Abweichungen / Hinweise:**
- Regal und Lehrerzimmer: Die Gesamtzahl im Regal zählt nur bis 300 Kandidaten (3 Schreibweisen × 100); bei der heutigen Menge ohne Wirkung.
- Fragen: „alle Wörter“ heißt je Wort Fragetext **oder** eine Antwort; Antwort-Treffer je Wort auf 200 begrenzt (wie die Fragenliste).
- Super-Admin in „Alle Bereiche“ findet Nutzer aller Bereiche (die Nutzerliste zeigt ihm dort weiter seinen Arbeitsbereich, außer mit „alle“).
- Die Suche nutzt keinen Index; Messung der 1-Sekunden-Grenze steht für die QA aus.

## QA Test Results

**Tested:** 2026-12-02 · **Tester:** QA Engineer (AI)

**Wie geprüft:** Tests, Build, Code-Prüfung, kleine Nachstellungen in Vitest, lesende Abfragen an der Produktions-Datenbank. **Nicht geprüft:** Browser, Geräte (375/768/1440), Chrome/Firefox/Safari, Tastatur und Screenreader, Playwright (Dev-Server bringt den Rechner zum Absturz). Es wurden keine E2E-Tests geschrieben.

**Automatisch:** 5 574 Tests grün, Build grün. `npm run lint` bricht mit Konfigurationsfehler ab (Altlast).

**Migration:** `schnellsuche_nutzer` ist in der Datenbank vorhanden; Rechte, Azubi-Regel und E-Mail-Regel der Probe: ok.

### Acceptance Criteria
| Kriterium | Ergebnis |
|---|---|
| A1 Gruppen und Ziele | teilweise (BUG-3, BUG-6) |
| A2 Papierkorb/gesperrt nie, „ausgeblendet“ | ok (Code, Tests) |
| A3 Zeile „Im Schulrecht suchen“ | ok (Code); in neuem Tab ohne Text (BUG-7) |
| A4 Alltagswörter | ok (Tests) |
| B1/B2 ab 2/3 Zeichen, Platzhalter | ok |
| B3 Reihenfolge | ok |
| B4 4 Treffer, „Alle n anzeigen“ | fehlgeschlagen (BUG-4, BUG-8) |
| B5 Fundstelle hervorgehoben | fehlgeschlagen (BUG-5) |
| B6 Schreibweisen, alle Wörter | fehlgeschlagen (BUG-1, BUG-3) |
| B7–B9 kein Flackern, „Sucht …“, Leertext | ok (Code, Tests) |
| B10 Tastatur, B11 Handy | nicht im Browser geprüft |
| B12 Nachfrage bei Ungespeichertem | ok (Code) |
| C1, C3, C4 Bereich | ok (Code, Tests) |
| C2 Wechsel mit Toast | teilweise (BUG-7) |
| D1–D5 Rechte, Datenschutz, Bremse | ok (Code, Tests, Probe) |
| E1 Teilausfall | ok (Tests) |
| E2 unter 1 Sekunde | fehlgeschlagen (BUG-2) |
| E3 B7 im Plan abgehakt | offen (`docs/plan-uebersichtlichkeit.md`) |

### Sicherheit
Keine Lücke gefunden: Azubis bekommen 403, Nutzer-Funktion nur für `service_role`, Filterwerte sind maskiert, Suchtext nur im Körper und nicht in eigenen Protokollen. Rechte je Gruppe sind nur mit Mocks getestet, nicht mit echten Konten. Hinweis (Low): `*` wirkt in der Datenbanksuche als Platzhalter.

### Bugs

#### BUG-1 (High): Umschrift findet zentrale Wörter nicht
`abschlusspruefung` erzeugt nur `abschlusspruefung` und `abschlußprüfung`, nie `abschlussprüfung` (7 Fragen enthalten das Wort). Ebenso `steuerpruefung` → `steürprüfung`. Ursache: `suchWoerterMitVarianten` ersetzt alle ae/oe/ue/ss auf einmal. Betrifft alle Datenbank-Gruppen.

#### BUG-2 (High): Fragensuche zu langsam, nah an der 2-Sekunden-Frist
Gemessen mit Lehrkraft-Rechten: allein die Antwort-Suche braucht je Wort 0,9–1,4 s (8 341 Fragen, 41 683 Antworten, Zeilenschutz je Zeile), die Fragen-Abfrage danach weitere ca. 0,2 s. Dazu 250 ms Tipp-Pause und Netz. Ziel „unter 1 s“ wird verfehlt; unter Last fällt die Gruppe „Fragen“ voraussichtlich als „ausgefallen“ weg.

#### BUG-3 (High): Mehrere häufige Wörter lassen die Fragensuche scheitern
Je Wort kommen bis zu 200 Antwort-IDs in die Adresse. Nachgestellt (anonym, gleiche Filterform): 3 Wörter = 22 000 Zeichen noch ok, 5 Wörter = 37 000 Zeichen → HTTP 400. Beispiel: ein eingefügter Fragesatz („Wer haftet für den Frachtbrief“). Außerdem gehen durch die Grenze von 200 je Wort bei häufigen Wörtern Treffer verloren.

#### BUG-4 (Medium): „Alle n anzeigen“ verliert den Suchtext auf der schon offenen Seite
1. `/admin/inhalte?fach=…` öffnen. 2. ⌘K, Wort tippen, „Alle n anzeigen“ bei Fragen. Erwartet: Liste mit Suchtext. Tatsächlich: Suchtext sofort wieder leer. In Vitest nachgestellt: `handOverSearch` setzt ihn, das folgende `router.push` mit anderer Adresse liest den leeren neuen Verlaufseintrag. Gilt auch für andere Listen mit gesetztem Filter.

#### BUG-5 (Medium): Fundstelle oft nicht sichtbar
Titel und zweite Zeile sind je auf eine Zeile gekürzt. Steht das Wort weiter hinten im Fragetext (Titel bis 140 Zeichen, kein Ausschnitt) oder hinter „Herkunft · Antwort: …“, wird es abgeschnitten, vor allem am Handy. (Per Code, nicht im Browser.)

#### BUG-6 (Medium): Frage wird auf der offenen Seite nicht aufgeklappt
Ist die gesuchte Frage schon geladen, klappt der Fokus-Effekt sie auf, direkt danach setzt der Zurücksetz-Effekt `expandedId` auf `null` (`content-question-panel.tsx`), und `focused` verhindert einen zweiten Versuch. Dasselbe, wenn dieselbe Frage ein zweites Mal gewählt wird. (Per Code, nicht nachgestellt.)

#### BUG-7 (Medium): ⌘/Strg+Enter verliert Bereich und Suchtext
Treffer aus anderem Bereich im neuen Tab: Umschalter wird nicht gestellt, kein Toast, die Zielseite findet den Eintrag ggf. nicht. „Alle n anzeigen“, „Im Schulrecht suchen“ und Nutzer-Treffer öffnen im neuen Tab ohne Suchtext.

#### BUG-8 (Low): Zielseiten suchen anders als die Schnellsuche
Die Listen suchen den Text als zusammenhängende Phrase ohne Umschrift. Nach „Alle 7 anzeigen“ mit zwei Wörtern kann die Seite leer sein. Fächer/Themen, Übungsprüfungen, Checklisten öffnen ohne Suchtext (bekannte Abweichung).

#### BUG-9 (Low): Bereichs-Wechsel auch bei bereichsfreien Treffern
In der Ansicht „Treffer in anderem Bereich“ stellt auch ein Klick auf eigenes Material, Lehrerzimmer oder Schulrecht den Umschalter um.

### Summary
- **Bugs:** 9 (0 Critical, 3 High, 4 Medium, 2 Low)
- **Security:** bestanden (siehe Einschränkung)
- **Production Ready:** NEIN

### Korrekturen nach der QA (2026-12-02)
Alle 9 Befunde behoben, jeweils mit Test. Gesamte Suite 5 592 grün, Typprüfung und Build grün. Nicht im Browser angesehen.

| Bug | Korrektur |
|---|---|
| BUG-1 | `schreibweisen()` bildet je Stelle mit ae/oe/ue/ss alle Mischformen (bis 3 Stellen = 8, darüber „keine“ und „alle“). |
| BUG-2, BUG-3 | Neue Datenbankfunktion `fragen_suchen(p_woerter jsonb)` (Migration `20261202b_proj141_suche_schneller.sql`): Wörter samt Schreibweisen im Körper, `lower() LIKE ANY` über Fragetext und Antworten, Sichtbarkeit wie `questions_read`. Liefert Zeilen von `questions`, Filter/Einbettung bleiben beim Aufrufer. Gemessen (Produktionsdaten, ohne Zeilenschutz je Antwort): ca. 70 ms je Schreibweise, 2 Wörter mit 5 Schreibweisen ca. 430 ms, 6 häufige Wörter ca. 700 ms (vorher 0,9–1,4 s je Wort, ab 5 Wörtern Fehler 400). Keine Liste von Kennungen mehr in der Adresse, keine Grenze von 200 Antworten. |
| BUG-4 | `handOverSearch` meldet den Text nur sofort, wenn die Adresse gleich bleibt; sonst holt die Seite ihn beim Adresswechsel ab (nach dem neuen Verlaufseintrag). `useSearchHandOver` hört auch auf Adresswechsel. |
| BUG-5 | Steht das Wort weit hinten, zeigt der Titel einer Frage den Ausschnitt ab der Fundstelle; die zweite Zeile zeigt erst die Fundstelle, dann die Herkunft. Ausschnitte halten die Fundstelle vorn. |
| BUG-6 | Die Lerninhalte-Seite übernimmt `?frage=` in einen Zustand mit Zähler und nimmt es aus der Adresse; das Panel klappt je Wahl einmal auf, auch nach dem Neuladen der Liste und bei derselben Frage. |
| BUG-7 | ⌘/Strg+Enter öffnet den Tab sofort (nicht blockierbar), gibt den Suchtext über den Fensternamen mit (die Zielseite liest und leert ihn einmal) und lädt erst nach dem Bereichswechsel, mit Toast. |
| BUG-8 | Gleiche Suche auf den Zielseiten: Fragenliste über `fragen_suchen`, Materialien Wort für Wort mit Schreibweisen, Regal über die geänderte `regal_liste` (Wort für Wort, ä = ae), Nutzer und Nachweise mit `passtWoerter` (Nachweise auch Klasse). Nutzer-Treffer zeigen den Anzeigenamen, den die Nutzerliste durchsucht. Fächer/Themen, Übungsprüfungen und Checklisten klappen „Alle n anzeigen“ in der Suche auf (bis 40 Treffer). Lehrerzimmer bleibt bei seiner Volltextsuche (Wörter einzeln, ohne Wortteile). |
| BUG-9 | Der Bereich wird nur bei Bereichs-Inhalten umgestellt (`BEREICHS_GRUPPEN`). |
| Hinweis `*` | `*` wird in PostgREST-Mustern zu `_` (ein beliebiges Zeichen) statt beliebig vieler. |
| E3 | B7 im Plan abgehakt. |

**Migration:** `supabase/migrations/20261202b_proj141_suche_schneller.sql` (Rückweg `_down.sql`), Probe `supabase/tests/proj141_suche_schneller_probe.sql`. Muss vor dem Push eingespielt sein: Ohne sie fällt die Gruppe „Fragen“ aus und die Fragenliste findet mit Suchtext nichts.

## QA Test Results – 2. Durchlauf (nach den Korrekturen)

**Tested:** 2026-12-02 · **Tester:** QA Engineer (AI)

**Wie geprüft:** Tests (5 592 grün), Build (grün), Code-Prüfung des Korrektur-Commits, lesende Abfragen an der Produktions-Datenbank (Funktionen, Rechte, Zeitmessung mit Lehrkraft-Rolle). **Nicht geprüft:** Browser, Handy/Tablet, Chrome/Firefox/Safari, Tastatur und Screenreader, neuer Tab mit Fensternamen im echten Browser, `rpc('fragen_suchen')` mit Einbettung über die echte Schnittstelle (nur mit Mocks getestet). Keine neuen E2E-Tests (kein Dev-Server).

**Datenbank:** `fragen_suchen`, die neue `regal_liste` und die neue `schnellsuche_nutzer` sind eingespielt. `fragen_suchen` ist für `anon` gesperrt, Azubis bekommen nichts, private Fragen nur Super-Admin und Besitzer/in (wie `questions_read`), keine Spalte, die Lehrkräfte nicht ohnehin lesen dürfen.

### Nachprüfung der neun Befunde
| Bug | Ergebnis |
|---|---|
| BUG-1 Umschrift | behoben (Code, Tests, Datenbank: „abschlusspruefung“ findet 13 Fragen) |
| BUG-2 Tempo | behoben. Gemessen mit Lehrkraft-Rolle: meist 80–420 ms, erster Aufruf einmalig 1,1 s (ohne Netz und Tipp-Pause) |
| BUG-3 mehrere Wörter | behoben (6 häufige Wörter: ca. 0,4 s, kein Fehler) |
| BUG-4 „Alle n anzeigen“ | behoben (Code, Tests) |
| BUG-5 Fundstelle sichtbar | behoben laut Code; am Handy nicht angesehen |
| BUG-6 Frage aufklappen | behoben, aber neuer Fehler BUG-10 |
| BUG-7 neuer Tab | behoben laut Code und Tests; Browser offen |
| BUG-8 Zielseiten | behoben (Rest: BUG-11) |
| BUG-9 Bereichs-Wechsel | behoben |

Kriterien E2 (unter 1 Sekunde) und E3 (B7 abgehakt) gelten jetzt als erfüllt; E2 vorbehaltlich der Messung im Browser.

### Neue Befunde

#### BUG-10 (Medium): Gewählte Frage bleibt in späteren Suchen und Filtern hängen
1. In der Schnellsuche eine Frage wählen. 2. Auf der Seite Lerninhalte etwas anderes suchen (Suchfeld, „Alle n anzeigen“) oder einen Filter setzen.
Erwartet: nur passende Fragen. Tatsächlich: Die vorher gewählte Frage steht zusätzlich oben, auch wenn sie nicht passt; passt sie, klappt sie nach jeder Änderung erneut auf und die Liste springt zu ihr.
Ursache: `fokus` in `inhalte/page.tsx` wird nur beim Wechsel von Fach/Thema vergessen; `loadFirst` in `content-question-panel.tsx` stellt die Frage immer voran. (Per Code, nicht nachgestellt.)

#### BUG-11 (Low): Wörter nur aus Sonderzeichen werden uneinheitlich behandelt
Fragenliste und Materialien: Eine Suche nur nach „§“ oder „%“ filtert nicht mehr und zeigt alles. Regal, Nutzer und Nachweise verlangen dagegen auch das Sonderzeichen: Bei „Zoll & Export“ fällt ein Regal-Eintrag „Zoll und Export“ weg, den die Fragensuche fände. (Per Code.)

### Summary
- **Frühere Befunde:** 9 von 9 behoben (BUG-5 und BUG-7 ohne Browser-Bestätigung)
- **Neu:** 2 (0 Critical, 0 High, 1 Medium, 1 Low)
- **Security:** bestanden
- **Production Ready:** JA (kein Critical/High). Empfehlung: BUG-10 vor dem Deploy beheben, danach kurzer Browser-Blick.

### Korrekturen nach dem 2. Durchlauf (2026-12-02)
- **BUG-10:** Die gewählte Frage gilt nur in der ungefilterten Liste; sobald nach dem Zeigen gesucht oder gefiltert wird, vergisst die Seite sie (`onFocusDone`). Mit Test.
- **BUG-11:** `relevanteWoerter`: Sonderzeichen-Wörter zählen neben anderen Wörtern nicht; besteht der Text nur daraus, filtern die Listen danach (Fragen, Materialien, Regal, Nutzer, Nachweise). Keine neue Migration. Mit Test.
- Suite 5 594 grün, Typprüfung und Build grün.

## Deployment

**2026-12-02, erster Versuch (d1738b2, per CLI):** online, aber beim Blick in Produktion zwei Fehler, die weder Tests (Mocks) noch QA gefunden haben:
- Fragen fehlen in der Schnellsuche („Nicht alles konnte durchsucht werden“).
- Das Suchfeld auf „Lerninhalte“ liefert einen Fehler.

Ursache: Bei `rpc()` kann PostgREST nur nach ausgewählten Spalten filtern und sortieren (`deleted_at`, `created_at`, `is_private` fehlten) und gar nicht nach eingebetteten Tabellen (Bereich, Fach). Behoben mit der Funktion `fragen_suchen_im_bereich` (Migration `20261202c_proj141_fragen_suchen_bereich.sql`, Rückweg `_down.sql`, Probe `supabase/tests/proj141_fragen_suchen_bereich_probe.sql`). Die Abfrageformen sind gegen das echte PostgREST geprüft. **2026-12-02, zweiter Deploy (5ea489d):** Migration eingespielt und geprüft; live unter https://spedilern.vercel.app (per CLI).

**In Produktion geprüft (Super-Admin, Chrome am Rechner):** Fragenliste mit Suchtext und Filtern sowie Schnellsuche ohne Fehler und ohne ausgefallene Gruppe (0,7–0,85 s); Treffer öffnet die Frage aufgeklappt; Weitersuchen stellt sie nicht mehr dazu (BUG-10).

**Noch nicht geprüft:** Lehrkraft-Konto, gewählter Bereich in der Oberfläche (in der Datenbank geprüft), ⌘+Enter, Handy, Tastatur/Screenreader.

**Lehre:** `rpc()`-Abfragen mit Filtern gegen das echte PostgREST prüfen; Mocks zeigen solche Fehler nicht.
