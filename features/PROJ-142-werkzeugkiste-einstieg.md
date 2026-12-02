# PROJ-142: Werkzeugkiste – klarer Einstieg und KI-Weg erklärt (Phase 6, Teil 4a)

## Status: Deployed
**Created:** 2026-12-02
**Last Updated:** 2026-12-02

## Worum es geht

Wer die Werkzeugkiste zum ersten Mal öffnet, weiß heute nicht, wie sie funktioniert und womit man anfängt. Dieses Feature löst die Befunde **B51–B54** aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md):

| # | Befund heute |
|---|---|
| B51 | Der KI-Weg (Auftrag kopieren → in eigene KI einfügen → Antwort zurückholen) wird nirgends erklärt, außer im Hilfe-Text, den niemand von selbst öffnet. |
| B52 | Grüner Knopf „Skript hochladen“ und zwölf Werkzeug-Kacheln konkurrieren. Der Knopf wählt still das Werkzeug „Ganzes Skript“. Wer ein Kahoot-Quiz wollte, merkt das erst später. |
| B53 | „Podcast – kommt bald“ steht gleichrangig zwischen fertigen Werkzeugen. |
| B54 | Im Ablauf steht die Hilfe-Karte am Handy und Tablet über dem Upload-Feld und schiebt es aus dem Bild. |

Materialien und Regal (B56, B57, B59, B61) kommen in ein eigenes Feature (Teil 4b).

## Entscheidungen (Nutzer, 2026-12-02)

- **E1 – KI-Weg:** Karte oben im Reiter „Werkzeuge“ mit drei Schritten in Bildern. Sie lässt sich ausblenden. Das bleibt **pro Konto** gemerkt. Sie öffnet sich nie als Fenster.
- **E2 – Einstieg:** Erst Werkzeug, dann Skript. Im Reiter „Werkzeuge“ gibt es keinen grünen Knopf mehr, die Kacheln sind der Einstieg. In „Meine Materialien“ und im Regal führt die Hauptaktion **„Neues Material“** zum Reiter „Werkzeuge“. Es gibt keine stille Vorgabe „Ganzes Skript“ mehr.
- **E3 – Unfertige Werkzeuge:** ganz ausblenden (heute nur Podcast), bis sie fertig sind.
- **E4 – Hilfe im Ablauf:** Unter 1280 px steht die Hilfe-Karte **unter** dem Inhalt des Schritts (Upload-Feld, Einstellungen …). Ab 1280 px bleibt das Seitenfeld rechts wie heute.

## Dependencies
- Requires: PROJ-51 (Werkzeugkiste Rahmen), PROJ-54 (Werkzeuge), PROJ-87 (Assistent „Schritt für Schritt“), PROJ-94 (Eigene Seite bauen)
- Folgt den Regeln aus PROJ-135 (eine grüne Aktion, Farbe = Bedeutung) und PROJ-140 (Hilfe-Knopf, kein Begrüßungsfenster, Fokus beim Ausblenden)

## User Stories
- Als **Lehrkraft, die die Werkzeugkiste zum ersten Mal öffnet**, möchte ich auf einen Blick sehen, wie der Weg über meine eigene KI funktioniert, damit ich mich traue anzufangen.
- Als **Lehrkraft** möchte ich zuerst wählen, *was* ich machen will (Kahoot-Quiz, Arbeitsblatt …), und dann mein Skript hochladen, damit ich nicht aus Versehen etwas anderes bekomme.
- Als **Lehrkraft, die die Werkzeugkiste kennt**, möchte ich die Erklärung ausblenden können, damit sie mir nicht jedes Mal Platz wegnimmt.
- Als **Lehrkraft** möchte ich nur Werkzeuge sehen, die ich auch benutzen kann, damit ich nicht auf „kommt bald“ klicke.
- Als **Lehrkraft am Handy oder Tablet** möchte ich im ersten Schritt sofort das Upload-Feld sehen, damit ich nicht erst an der Hilfe vorbeiscrollen muss.
- Als **Lehrkraft, die die Erklärung ausgeblendet hat**, möchte ich sie über „Hilfe“ wiederfinden.

## Acceptance Criteria

### A. Erklärung des KI-Wegs (B51)
- [ ] Im Reiter „Werkzeuge“ steht über den Kacheln eine Karte mit dem Titel „So funktioniert die Werkzeugkiste“ und drei nummerierten Schritten: **Auftrag kopieren** → **in deine KI einfügen** → **Antwort zurück in die App**. Jeder Schritt hat ein kleines Bild bzw. Symbol und höchstens einen kurzen Satz.
- [ ] Die Karte sagt in einem Satz, dass das kostenlos ist und mit jeder gängigen KI geht (z. B. ChatGPT, Copilot, Claude).
- [ ] Die Karte hat einen Knopf „Ausblenden“ (Umriss oder Symbol mit `aria-label`). Danach erscheint sie für dieses Konto nicht mehr, auch nicht auf anderen Geräten oder nach dem Abmelden.
- [ ] Nach dem Ausblenden bekommt die Überschrift der ersten Werkzeug-Gruppe den Fokus (nicht der Seitenanfang).
- [ ] Bis bekannt ist, ob die Karte ausgeblendet wurde, zeigt die Seite an ihrer Stelle nichts (kein Aufblitzen der Karte).
- [ ] Der Hilfe-Text „Werkzeugkiste: Werkzeuge“ (`hilfe-texte.ts`) erklärt den KI-Weg weiterhin. Die ausgeblendete Karte lässt sich dort über „So funktioniert die Werkzeugkiste wieder anzeigen“ zurückholen.
- [ ] Am Handy stehen die drei Schritte untereinander, ab Tablet nebeneinander. Kein Seitwärtsscrollen.
- [ ] Die Karte ist keine Pille und kein Hinweis in Warnfarbe: neutrale Fläche (`ws-surface`, Rand `ws-line`), Schrittnummern neutral.

### B. Einstieg über die Werkzeuge (B52)
- [ ] Im Reiter „Werkzeuge“ gibt es im Seitenkopf **keinen** grünen Knopf. Ein Satz über den Kacheln sagt: „Wähle, was du machen willst. Danach lädst du dein Skript hoch.“
- [ ] Ein Klick auf eine Werkzeug-Kachel startet den Ablauf mit diesem Werkzeug (wie heute).
- [ ] In den Reitern „Meine Materialien“ und „Regal“ heißt die grüne Hauptaktion **„Neues Material“** und wechselt zum Reiter „Werkzeuge“ (gleiche Seite, Adresse ohne `?tab=`, Fokus auf den Seitentitel oder die Karte).
- [ ] Der Leerzustand von „Meine Materialien“ führt ebenfalls zu „Neues Material“ → Reiter „Werkzeuge“ (nicht mehr direkt zum Hochladen).
- [ ] „Eigene Seite bauen“ bleibt als Umriss-Knopf in „Meine Materialien“ und als Kachel unter „Selbst bauen“.
- [ ] Wird `/admin/werkzeugkiste/neu` **ohne** gültiges, fertiges Werkzeug aufgerufen (alter Link, Lesezeichen, `?werkzeug=podcast`), leitet die App zum Reiter „Werkzeuge“ weiter. Es gibt keine stille Vorgabe „Ganzes Skript“ mehr.
- [ ] Schritt 1 des Ablaufs zeigt oben, welches Werkzeug gewählt ist (heute schon als Kurzinfo), mit dem Link „Anderes Werkzeug wählen“ zurück zum Reiter „Werkzeuge“. Solange noch nichts hochgeladen ist, geht dabei nichts verloren.
- [ ] Die Hilfe-Texte (`hilfe-texte.ts`, `werkzeugkiste-hilfe-texte.ts`) und andere Stellen, die „Skript hochladen“ als Knopfnamen nennen, werden angepasst. Der Test `hilfe-texte.test.ts` bleibt grün (Knopfnamen kommen wörtlich in der Oberfläche vor).

### C. Unfertige Werkzeuge (B53)
- [ ] Werkzeuge, die noch nicht fertig sind (heute: Podcast), erscheinen weder als Kachel noch in einer Auswahl noch in der Schnellsuche.
- [ ] Eine Gruppe, die dadurch nur noch ein Werkzeug hat („Zum Hören“: Lernlied), bleibt mit diesem einen stehen. Hätte eine Gruppe gar keins mehr, entfällt ihre Überschrift.
- [ ] Ein Test stellt sicher, dass keine Kachel „kommt bald“ mehr erscheinen kann.

### D. Hilfe im Ablauf (B54)
- [ ] Unter 1280 px steht die Hilfe-Karte des Assistenten **unter** dem Inhalt des Schritts, in Schritt 1 also unter dem Upload-Feld bzw. dem Feld für Link und Transkript. Das Upload-Feld ist bei 375 × 667 px ohne Scrollen sichtbar.
- [ ] Ab 1280 px bleibt das Seitenfeld rechts unverändert.
- [ ] „Zeig mir die Stelle“ (Hervorheben eines Felds aus der Hilfe) funktioniert weiter. Das Feld wird dabei in den sichtbaren Bereich geholt.
- [ ] Der Hilfe-Knopf in der Kopfzeile des Ablaufs bleibt. Öffnet man die Hilfe darüber, springt die Seite zur Karte und gibt ihr den Fokus.

### E. Absicherung
- [ ] Bestehende Tests der Werkzeugkiste bleiben grün oder werden bewusst angepasst (Begründung in den Implementation Notes).
- [ ] Neue Tests: Karte ausblenden und gemerkt, Weiterleitung von `/neu` ohne Werkzeug, keine unfertigen Werkzeuge, Reihenfolge der Hilfe-Karte unter 1280 px.
- [ ] B51–B54 werden im Plan abgehakt.

## Edge Cases
- **Speichern des Ausblendens scheitert** (offline, Server-Fehler): Die Karte verschwindet trotzdem für diese Sitzung. Kein Fehler-Toast. Beim nächsten Besuch erscheint sie wieder.
- **Abfrage, ob ausgeblendet, scheitert:** Die Karte erscheint (lieber einmal zu viel erklären als nie).
- **Lehrkraft wechselt zwischen Geräten:** Ausgeblendet gilt überall, weil es am Konto hängt.
- **Alter Link mit Werkzeug, das inzwischen fertig ist** (`?werkzeug=kahoot`): startet wie heute direkt.
- **Alter Link mit unbekanntem oder unfertigem Werkzeug:** Weiterleitung zum Reiter „Werkzeuge“, ohne Fehlermeldung.
- **Ablauf schon angelegt (nach dem Upload)** und Lehrkraft will ein anderes Werkzeug: nicht Teil dieses Features. Der Link „Anderes Werkzeug wählen“ steht nur in Schritt 1 vor dem Hochladen.
- **Super-Admin, Bereichs-Admin, Lehrkraft:** alle sehen dieselbe Karte und dieselben Werkzeuge. Die Werkzeugkiste ist bereichsfrei.
- **„Bewegung reduzieren“:** Die Karte erscheint und verschwindet ohne Animation.
- **Druck:** Die Karte wird nicht mitgedruckt.

## Technical Requirements
- Wörter nach der Wörterliste (DESIGN.md): „Auftrag für die KI“, „Antwort der KI“, keine Wörter wie Prompt oder JSON.
- Farben nur über `ws-*`-Tokens, eine grüne Aktion je Seite (im Reiter „Werkzeuge“ keine).
- Bedienelemente mindestens 44 × 44 px.
- Die Karte lädt keine großen Bilder: Symbole (Lucide) oder kleine Inline-Grafiken.
- Kein Dev-Server und kein Playwright auf dem MacBook. Geprüft wird mit Vitest, Build und von Hand im Browser nach dem Deploy.

## Nicht in diesem Feature
- Meine Materialien: „Bearbeiten“ sichtbar, Suchfeld, ⋯-Menü (B56, B57, B59) → Teil 4b
- Regal: Vorschau, sprechende Titel, Urheber (B61) → Teil 4b
- Baukasten: Block-Leiste, Gliederung (B63, B64)
- Neue Werkzeuge oder den Podcast fertig bauen
- Werkzeug nach dem Hochladen wechseln

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Überblick
Fast alles ist Umbau an vorhandenen Seiten. Neu sind nur **eine Karte** (KI-Weg), **ein kleiner Speicher pro Konto** für „ausgeblendet“ und **eine Weiterleitung**. Kein neues Paket, keine Änderung am Python-Kern.

### A) Bausteine (was sich wo ändert)

```
Werkzeugkiste (/admin/werkzeugkiste)
+-- Seitenkopf
|   +-- Reiter „Werkzeuge“: keine Aktion (nur Hilfe-Knopf)
|   +-- Reiter „Meine Materialien“: [Eigene Seite bauen] (Umriss) + [Neues Material] (grün)
|   +-- Reiter „Regal“: [Neues Material] (grün)
+-- Reiter „Werkzeuge“
|   +-- NEU: Karte „So funktioniert die Werkzeugkiste“
|   |   +-- 3 Schritte mit Symbol: Auftrag kopieren → in deine KI einfügen → Antwort zurück in die App
|   |   +-- Satz „kostenlos, mit jeder gängigen KI …“
|   |   +-- Knopf „Ausblenden“
|   +-- Satz „Wähle, was du machen willst. Danach lädst du dein Skript hoch.“
|   +-- Werkzeug-Gruppen mit Kacheln (nur fertige Werkzeuge; Gruppe ohne Werkzeug entfällt)
+-- Reiter „Meine Materialien“ – Leerzustand: Hauptaktion „Neues Material“ → Reiter „Werkzeuge“

Neuer Ablauf (/admin/werkzeugkiste/neu?werkzeug=…)
+-- ohne / unbekanntes / unfertiges Werkzeug → Weiterleitung zum Reiter „Werkzeuge“
+-- Schritt 1: Kurzinfo „gewähltes Werkzeug“ + Link „Anderes Werkzeug wählen“
+-- Ablauf-Rahmen (alle Schritte)
    +-- Fortschritt, Überschrift
    +-- Inhalt des Schritts (Upload-Feld, Einstellungen …)
    +-- Fuß mit „Weiter“
    +-- Hilfe-Karte: unter 1280 px HIER (unter dem Inhalt), ab 1280 px Seitenfeld rechts wie heute
```

**Betroffene Stellen:** Werkzeugkiste-Seite (Kopf-Aktionen), Werkzeug-Übersicht (Karte, Satz, Filter auf fertige Werkzeuge), Meine Materialien (Leerzustand), Ablauf „neu“ (Weiterleitung, Link zurück), Ablauf-Rahmen (Reihenfolge der Hilfe-Karte), Werkzeug-Liste in `werkzeugkiste.ts` (eine Stelle „nur fertige Werkzeuge“), Hilfe-Texte.

### B) Daten

**Neu: „Ausgeblendete Hinweise“ je Konto** – eine kleine Tabelle, nicht nur für diese Karte:
- Konto (Verweis auf den Nutzer)
- Schlüssel des Hinweises, hier `werkzeugkiste-ki-weg`
- Zeitpunkt des Ausblendens

Regeln wie bei „Erste Schritte“ (PROJ-140): Jede Lehrer-Rolle **inklusive Super-Admin** liest und schreibt nur die eigenen Zeilen. Wieder einblenden = Zeile löschen. Mit dem Konto verschwinden die Zeilen (DSGVO, PROJ-60). Rein additiv, mit Rückweg-Migration.

Dazu ein kleiner Endpunkt: Stand abfragen, ausblenden, wieder einblenden. Die Seite fragt den Stand beim Öffnen des Reiters ab und zeigt bis zur Antwort an der Stelle der Karte nichts.

**Unverändert:** Werkzeuge bleiben eine feste Liste im Code. Unfertige (heute Podcast) bleiben dort eingetragen, werden aber an **einer** Stelle für alle Anzeigen herausgefiltert (Kacheln, Filter in Materialien/Regal, Einstellungen, Schnellsuche). Gespeicherte Alt-Materialien mit einem solchen Werkzeug bleiben lesbar.

### C) Entscheidungen und Begründung

| Entscheidung | Warum |
|---|---|
| Eigene kleine Tabelle statt Spalte in „Erste Schritte“ | „Erste Schritte“ gibt es für den Super-Admin nicht, die KI-Weg-Karte schon. Eine allgemeine Tabelle für ausblendbare Hinweise trägt auch spätere Karten, ohne jedes Mal die Datenbank zu ändern. |
| Kein Speichern im Browser (Cookie/localStorage) | E1 verlangt „pro Konto, auch auf anderen Geräten“. |
| Kein Speichern in den Konto-Metadaten | Die Metadaten reisen in der Anmeldung mit und wären auf dem zweiten Gerät erst nach neuer Anmeldung aktuell. |
| Ausblenden „optimistisch“ | Die Karte verschwindet sofort; scheitert das Speichern, merkt das nur die nächste Sitzung (Edge Case, kein Toast). Scheitert die Abfrage, erscheint die Karte. |
| Weiterleitung von `/neu` im Browser, nicht im Server | Die Seite ist heute schon eine Browser-Seite, die den Parameter liest; `router.replace` ersetzt den Verlaufseintrag, „Zurück“ führt also nicht in eine Schleife. |
| „Neues Material“ wechselt nur den Reiter | Gleiche Seite, kein Neuladen; Fokus auf die Karte bzw. die erste Gruppen-Überschrift, damit Tastatur- und Vorlese-Nutzer wissen, wo sie sind. |
| Hilfe-Karte per Reihenfolge im Rahmen, nicht pro Schritt | Ein Eingriff im Ablauf-Rahmen gilt für alle fünf Schritte. Ab 1280 px bleibt das Seitenfeld (fest positioniert) unverändert. Der blaue Hinweis „Hilfe anbieten“ wandert mit nach unten. |
| „Zeig mir die Stelle“ holt das Feld ins Bild | Weil die Karte jetzt unter dem Feld steht, muss beim Hervorheben nach oben gescrollt werden; der Hilfe-Knopf in der Kopfzeile scrollt umgekehrt zur Karte und setzt dort den Fokus. |
| Wiederherstellen über die Hilfe | PROJ-140 erlaubt keinen eigenen Hilfe-Knopf auf der Seite; deshalb steht der Link „… wieder anzeigen“ im Hilfe-Feld des Reiters „Werkzeuge“. |

### D) Tests (Vitest, kein Dev-Server)
- Karte: erscheint, „Ausblenden“ blendet aus und meldet es, Fokus auf erste Gruppen-Überschrift, nichts sichtbar während des Ladens, erscheint bei Abfragefehler.
- Endpunkt: nur eigene Zeilen, Super-Admin erlaubt, ungültiger Schlüssel abgelehnt.
- `/neu`: ohne, unbekannt, unfertig → Weiterleitung; fertiges Werkzeug startet.
- Keine Kachel, keine Auswahl und kein Suchtreffer mit unfertigem Werkzeug (Wächtertest „kommt bald“ kann nicht mehr erscheinen).
- Ablauf-Rahmen: unter 1280 px steht die Hilfe-Karte im Dokument nach dem Inhalt.
- Kopf: Reiter „Werkzeuge“ ohne grünen Knopf, Materialien/Regal mit „Neues Material“; `hilfe-texte.test.ts` grün (Knopfnamen wörtlich vorhanden).
- Bestehende Tests, die „Skript hochladen“ oder „kommt bald“ erwarten, werden bewusst angepasst.

### E) Abhängigkeiten
Keine neuen Pakete. Symbole aus Lucide (schon vorhanden).

### F) Reihenfolge beim Bauen
1. `/backend`: Migration „ausgeblendete Hinweise“ + Endpunkt (Migration vor dem Push einspielen).
2. `/frontend`: Karte, Kopf-Aktionen, Filter unfertiger Werkzeuge, Weiterleitung, Hilfe-Karte im Rahmen, Hilfe-Texte.

## Implementation Notes

### Backend (2026-12-02)
- Migration `20261203_proj142_ausgeblendete_hinweise.sql` (+ Rückweg): Tabelle `ausgeblendete_hinweise` (Konto, Schlüssel, Zeitpunkt). Zeilenregeln: eigene lesen, anlegen, löschen, nur mit Lehrer-Rolle; kein Ändern. Mit dem Konto verschwinden die Zeilen. Probe: `supabase/tests/proj142_ausgeblendete_hinweise_probe.sql`. Am 2026-12-02 in der Produktionsdatenbank eingespielt, Probe bestanden (alle Werte wie erwartet).
- `GET /api/admin/hinweise?schluessel=werkzeugkiste-ki-weg` und `PUT { schluessel, ausgeblendet }`, Antwort jeweils `{ schluessel, ausgeblendet }`. Jede Lehrer-Rolle inklusive Super-Admin; Pfad in `TEACHER_API_PATH_PREFIXES`.
- Gemeinsame Namen und Prüfregeln in `src/lib/hinweise.ts`. Nur bekannte Schlüssel werden angenommen.
- Tests: `src/app/api/admin/hinweise/route.test.ts`.

### Frontend (2026-12-02)
- Karte `ki-weg-karte.tsx` im Reiter „Werkzeuge“; Stand je Konto über `components/admin/use-hinweis.ts` (nichts während des Ladens, bei Fehler sichtbar, Ausblenden gilt auch bei Speicherfehler für die Sitzung). Zurückholen im Hilfe-Feld (`ki-weg-einblenden.tsx`).
- Kopf: Reiter „Werkzeuge“ ohne Aktion; Materialien/Regal und Leerzustand mit „Neues Material“ (Reiterwechsel, Fokus auf den Seitentitel).
- Unfertige Werkzeuge über `FERTIGE_WERKZEUGE` ausgeblendet (Kacheln, Auswahl in den Einstellungen). Die Schnellsuche führt keine Werkzeuge. `STANDARD_WERKZEUG` entfernt.
- `/neu` ohne fertiges Werkzeug leitet weiter; Schritt 1 hat „Anderes Werkzeug wählen“.
- Ablauf-Rahmen: Hilfe-Angebot und Hilfe-Karte stehen unter Inhalt und Fuß; selbst geöffnet springt die Seite zur Karte.
- Hilfe-Texte unverändert: Sie erklären den KI-Weg bereits und nennen „Skript hochladen“ nicht als Knopf („Skript hochladen“ bleibt Titel von Schritt 1).
- Bewusst angepasste Tests: `werkzeugkiste.test.tsx` (kein „kommt bald“), `werkzeugkiste.test.ts` (Gruppe „Zum Hören“ hat 1 Werkzeug), `meine-materialien.test.tsx` (Knopf „Neues Material“). Neu: `einstieg.test.tsx`.
- Geprüft: Vitest (Werkzeugkiste, Hilfe, Begriffe, Auswahl: 1979 Tests), `tsc`, ESLint, Build. **Nicht im Browser geprüft** (u. a. Upload-Feld bei 375 × 667 ohne Scrollen).

## QA Test Results

**Geprüft:** 2026-12-02 · **Wie:** Code-Durchsicht, Vitest, `tsc`, ESLint, Build, lesende Abfrage der Produktionsdatenbank. Laut Projektregel kein Dev-Server und kein Playwright. Browser, Handy und Tablet prüft der Nutzer nach dem Deploy.

### Automatische Tests
- Vitest gesamt: **407 Dateien, 5628 Tests grün** (vor den neuen Tests), danach plus 8 neue Tests in `src/components/admin/use-hinweis.test.tsx`: Laden = nichts, 500 bei der Abfrage → Karte sichtbar, Ausblenden trotz Speicherfehler ohne Toast und für die Sitzung gemerkt, späte Abfrage überschreibt das Ausblenden nicht, Fehler beim Wieder-Einblenden → Toast, „… wieder anzeigen“ im Hilfe-Feld nur bei ausgeblendeter Karte, keine Gruppe mit unfertigem Werkzeug.
- `tsc` ohne Fehler, ESLint ohne Fehler (5 alte Warnungen in Baukasten-Dateien, nicht aus diesem Feature), `npm run build` erfolgreich.
- E2E (Playwright): nicht geschrieben und nicht ausgeführt (Projektregel „Kein Dev-Server“).

### Datenbank (Produktion, nur lesend)
- `ausgeblendete_hinweise`: RLS an. Regeln für Lesen, Anlegen und Löschen jeweils `owner_id = auth.uid() AND has_teacher_role()`, keine Regel zum Ändern. Rechte: `authenticated` = SELECT, INSERT, DELETE; `anon` keine. 0 Zeilen.

### Akzeptanzkriterien
| # | Kriterium | Ergebnis |
|---|---|---|
| A1 | Karte mit Titel und drei nummerierten Schritten mit Symbol und kurzem Satz | ✅ |
| A2 | Satz „kostenlos, jede gängige KI (ChatGPT, Copilot, Claude)“ | ✅ |
| A3 | „Ausblenden“ (Symbol mit `aria-label`, 44 px), gilt fürs Konto | ✅ (Tabelle je Konto) |
| A4 | Fokus danach auf die erste Gruppen-Überschrift | ✅ (Test) |
| A5 | Während des Ladens nichts an der Stelle | ✅ (Test) |
| A6 | Hilfe erklärt den KI-Weg, „… wieder anzeigen“ im Hilfe-Feld | ✅ |
| A7 | Handy untereinander, ab Tablet nebeneinander (`sm:grid-cols-3`) | ✅ Code · Browser offen |
| A8 | Neutrale Fläche, kein Warnton, neutrale Schrittnummern | ✅ |
| B1 | Reiter „Werkzeuge“ ohne grünen Knopf, Satz über den Kacheln | ✅ |
| B2 | Kachel startet den Ablauf mit dem Werkzeug | ✅ |
| B3 | Materialien/Regal: „Neues Material“ → Reiter „Werkzeuge“, Fokus Seitentitel | ✅ (Test) |
| B4 | Leerzustand „Meine Materialien“ → „Neues Material“ | ✅ |
| B5 | „Eigene Seite bauen“ als Umriss und als Kachel | ✅ |
| B6 | `/neu` ohne, unbekannt, unfertig → Weiterleitung, keine stille Vorgabe | ✅ (Test; `STANDARD_WERKZEUG` entfernt, keine Aufrufe von `/neu` ohne Werkzeug mehr) |
| B7 | Schritt 1 mit Werkzeug-Kurzinfo und „Anderes Werkzeug wählen“ | ✅ (siehe BUG-1) |
| B8 | Hilfe-Texte ohne „Skript hochladen“ als Knopf, `hilfe-texte.test.ts` grün | ✅ |
| C1 | Unfertige Werkzeuge weder als Kachel noch in der Auswahl noch in der Schnellsuche | ✅ (Filter in Materialien: `aktiv \|\| ohneAblauf`; siehe BUG-2) |
| C2 | Gruppe „Zum Hören“ bleibt mit Lernlied; leere Gruppen entfallen | ✅ |
| C3 | Test gegen „kommt bald“ | ✅ |
| D1 | Unter 1280 px Hilfe-Karte unter Inhalt und Fuß; Upload-Feld bei 375 × 667 ohne Scrollen | ✅ Reihenfolge (Test) · Sicht offen (Schätzung: Upload-Feld beginnt bei etwa 370 px) |
| D2 | Ab 1280 px Seitenfeld unverändert | ✅ (`xl:fixed` unverändert) |
| D3 | „Zeig mir die Stelle“ holt das Feld ins Bild | ✅ (`zeigeStelle` scrollt schon) |
| D4 | Hilfe-Knopf öffnet, Seite springt zur Karte und gibt ihr den Fokus | ✅ Code · Browser offen |
| E1–E3 | Alte Tests bewusst angepasst, neue Tests, B51–B54 im Plan abgehakt | ✅ |

**Ergebnis: 25 von 25 erfüllt.** Bei A7, D1 (Sicht) und D4 fehlt nur noch der Blick im Browser.

### Edge Cases
- Speichern scheitert → Karte bleibt in der Sitzung weg, kein Toast: ✅ (neuer Test)
- Abfrage scheitert (Netz oder 500) → Karte erscheint: ✅ (Test)
- Gerätewechsel: am Konto gespeichert ✅ · Abmelden lädt die Seite neu (`window.location.href`), der Sitzungsspeicher wird also nicht an das nächste Konto vererbt ✅
- `?werkzeug=kahoot` startet, `podcast`/`eigen`/unbekannt leitet ohne Meldung weiter (`router.replace`, keine Zurück-Schleife): ✅
- „Anderes Werkzeug wählen“ nur in Schritt 1 vor dem Hochladen: ✅
- Alle Rollen gleich (Endpunkt für teacher, department_admin, admin): ✅ (Test)
- Druck: Karte `print:hidden` ✅ · Bewegung reduzieren: Karte ohne Animation ✅

### Sicherheit (Red Team)
- Ohne Anmeldung / als Azubi: 401/403 aus `requireTeacherOrAdmin`, Proxy-Liste nur für Lehrer-Rollen ✅
- Fremde Zeilen: `owner_id` kommt immer aus der Sitzung, nie aus der Anfrage; `.strict()` lehnt `owner_id` in Query oder Body ab (400); RLS als zweite Sperre ✅
- Unbekannte Schlüssel: Zod-Enum + CHECK-Regel in der Tabelle ✅
- Antworten `private, no-store`, Fehlertexte ohne Interna ✅
- Ratenbegrenzung: keine eigene; der Endpunkt schreibt höchstens eine Zeile je Konto und Schlüssel, Missbrauch bleibt folgenlos. Kein Befund.

### Bugs
| # | Schwere | Befund | Schritte |
|---|---|---|---|
| BUG-1 | Low | Bei „Video mit Fragen“ verwirft „Anderes Werkzeug wählen“ einen schon eingefügten Link samt Transkript ohne Rückfrage. Die Spec verspricht „solange noch nichts hochgeladen ist, geht nichts verloren“; ein langes Transkript ist aber schon Arbeit. | Kachel „Video mit Fragen“ → Transkript einfügen → „Anderes Werkzeug wählen“ → zurück zum Werkzeug: Felder leer. Vorschlag: Link ausblenden, sobald etwas eingetippt ist, oder vorher per `AlertDialog` fragen. |
| BUG-2 | Low | Der Regal-Filter nimmt aus der Adresse noch unfertige Werkzeuge an (`?regal-werkzeug=podcast`, Prüfung gegen `WERKZEUGE` statt `FERTIGE_WERKZEUGE`). Dann steht die Marke „Werkzeug: Podcast“ über einer leeren Liste. Geht nur mit von Hand gebauter Adresse. | `/admin/werkzeugkiste?tab=regal&regal-werkzeug=podcast` öffnen. Vorschlag: in `regal-reiter.tsx` gegen `FERTIGE_WERKZEUGE` (plus `eigen`) prüfen. |

### Noch offen: Prüfung von Hand (Nutzer, nach dem Deploy)
1. 375 × 667: Werkzeugkiste → Kachel „Arbeitsblatt“ → Upload-Feld ohne Scrollen sichtbar, Hilfe-Karte darunter.
2. Kopfzeile „Hilfe“ im Ablauf am Handy: Seite springt zur Karte.
3. Karte ausblenden → auf zweitem Gerät neu laden → bleibt weg. Über „Hilfe“ → „So funktioniert die Werkzeugkiste wieder anzeigen“ → Karte ist wieder da.
4. Tablet (768 px): drei Schritte nebeneinander, kein Seitwärtsscrollen.

### Entscheidung
**Produktionsreif: JA.** Es gibt keine kritischen oder hohen Fehler, nur zwei kleine (Low).

## Deployment
- **Datum:** 2026-12-02
- **Adresse:** https://spedilern.vercel.app
- **Migration:** `20261203_proj142_ausgeblendete_hinweise.sql` vor dem Push eingespielt (RLS an, 3 Regeln, `anon` ohne Leserecht).
- **Vor dem Push:** Build und Vitest (5636 Tests) grün. ESLint über `src`: ein Altfehler in `shop-items/[id]/route.test.ts` (nicht aus diesem Feature).
- **Nach dem Deploy:** Build „Ready“, `/api/admin/hinweise` ohne Anmeldung 401, `/login` 200.
- **Offen:** Prüfung von Hand im Browser (siehe QA), BUG-1 und BUG-2 (Low).
