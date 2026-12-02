# PROJ-143: Werkzeugkiste – Materialien und Regal aufgeräumt (Phase 6, Teil 4b)

## Status: Deployed
**Created:** 2026-12-02
**Last Updated:** 2026-12-02

## Worum es geht

In „Meine Materialien“ ist das ⋯-Menü einer Zeile überladen. Im Regal kann man ein Material nicht ansehen, bevor man es herunterlädt oder kopiert. Dieses Feature schließt die Befunde **B56, B57, B59 und B61** aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md) ab (Teil 4b; Teil 4a war [PROJ-142](PROJ-142-werkzeugkiste-einstieg.md)).

| # | Befund (26.11.) | Stand am 02.12.2026 |
|---|---|---|
| B56 | Meine Materialien: „Bearbeiten“ am Laptop nur nach Seitwärtsscrollen | Vermutlich durch PROJ-139 erledigt (`AdminList`, 5 Spalten, Aktionsspalte bleibt rechts stehen). **Hier nur noch im Browser bestätigen.** |
| B57 | Suchfeld „Titel“ winzig | Vermutlich durch PROJ-139 erledigt (`AdminFilterBar`, „Titel oder Skript suchen“). **Hier nur noch im Browser bestätigen.** |
| B59 | ⋯-Menü mit bis zu 8 Einträgen, „KI-Antwort herunterladen“ | offen |
| B61 | Regal: keine Vorschau, nur Herunterladen · Material ohne sprechenden Titel („Kahoot-Quiz“) · „Von: Lehrkraft“ anonym | Vorschau und Titel offen. „Von: Lehrkraft“ ist erledigt: Alle 8 Materialien im Regal zeigen einen echten Namen, weil der Name seit PROJ-121 Pflicht ist. |

**Live-Daten (02.12.2026):** 8 Materialien im Regal, davon 7 Interaktive Seiten (`format = seite`) und 1 Kahoot-Tabelle mit dem Titel „Kahoot-Quiz“. Bei den Interaktiven Seiten bietet das Regal heute nur „Lösungen ansehen“ (PROJ-136) und „Herunterladen“. Die Seite selbst sieht man erst nach einer Kopie oder dem Herunterladen.

## Entscheidungen (Nutzer, 2026-12-02)

- **E1 – ⋯-Menü:** Einträge in Gruppen mit Trennlinien. „Fürs Kollegium (Regal) …“ und „Für Azubis (Link) …“ werden **ein** Eintrag **„Teilen …“**. Der Dialog enthält beide Abschnitte schon heute. „KI-Antwort herunterladen“ heißt künftig **„Antwort der KI herunterladen“** (Wörterliste) und steht in der Gruppe „Mehr“ unten.
- **E2 – Vorschau im Regal:** Jede Karte bekommt **„Ansehen“**. Der Knopf öffnet das Material so, wie Azubis es sehen, im großen Fenster (am Handy Vollbild). Dafür wird nichts heruntergeladen und nichts kopiert.
- **E3 – Titel:** Ist der Titel beim Teilen ins Regal nur der Name des Werkzeugs (z. B. „Kahoot-Quiz“), verlangt der Dialog einen sprechenden Titel. Vorschlag: „<Werkzeug>: <Skriptname>“. Bestehende Einträge bleiben, wie sie sind, bis jemand sie umbenennt oder neu teilt.

## Dependencies
- Requires: PROJ-52 (Meine Materialien), PROJ-53 (Regal des Kollegiums), PROJ-67 (Für Azubis (Link)), PROJ-136 (Lösungen ansehen)
- Folgt den Regeln aus PROJ-83 (`AdminRowActions`: Löschen unten, rot, mit Rückfrage), PROJ-130 (Wörterliste), PROJ-135 (eine grüne Aktion, Zeilenaktionen als Umriss) und PROJ-139 (Listen- und Filter-Muster)

## User Stories
- Als **Lehrkraft** möchte ich im ⋯-Menü eines Materials schnell finden, was ich suche, ohne acht Einträge durchzulesen.
- Als **Lehrkraft** möchte ich ein Material an **einer** Stelle teilen, egal ob mit dem Kollegium oder per Link mit Azubis, damit ich nicht zwei ähnliche Menüpunkte unterscheiden muss.
- Als **Lehrkraft im Regal** möchte ich ein Material erst ansehen, bevor ich es herunterlade oder eine Kopie anlege, damit ich weiß, ob es zu meinem Unterricht passt.
- Als **Lehrkraft im Regal** möchte ich am Titel erkennen, worum es geht, statt nur „Kahoot-Quiz“ zu lesen.
- Als **Lehrkraft, die ins Regal teilt**, möchte ich beim Teilen merken, wenn mein Titel nichts aussagt, und einen besseren Vorschlag bekommen.
- Als **Lehrkraft am Handy** möchte ich die Ansicht im Vollbild lesen und mit einem Tipp wieder schließen.

## Acceptance Criteria

### A. ⋯-Menü in „Meine Materialien“ (B59)
- [ ] Das Menü eines fertigen Materials hat diese Gruppen in dieser Reihenfolge, getrennt durch Trennlinien. Was für ein Material nicht geht, fehlt oder ist wie heute mit Grund ausgegraut:
  1. **Ansehen:** „Lösungen ansehen“ *oder* „Vorschau ansehen“ (Regel wie heute), „Umbenennen“
  2. **Teilen:** „Teilen …“
  3. **Mehr:** „Mit KI neu erzeugen …“ bzw. „Überarbeiten“, „Gleiches Skript, anderes Werkzeug“, „Antwort der KI herunterladen“
  4. **Löschen** (rot, ganz unten, Rückfrage per `AlertDialog` wie heute)
- [ ] Ein Material zeigt höchstens **7** Einträge, eine Eigene Seite höchstens 4 (Lösungen ansehen, Umbenennen, Teilen …, Löschen). Ein Entwurf zeigt nur „Löschen“ (wie heute).
- [ ] Leere Gruppen erzeugen keine doppelten oder überzähligen Trennlinien.
- [ ] „Teilen …“ öffnet den bestehenden Dialog mit beiden Abschnitten „Fürs Kollegium (Regal)“ und „Für Azubis (Link)“. Der Link-Abschnitt erscheint nur, wenn ein Link möglich ist (`kannLinkHaben`, Regel wie heute). Der eigene Menüpunkt „Für Azubis (Link) …“ entfällt.
- [ ] Der Dialogtitel heißt „Teilen“. Die beiden Abschnitte tragen die Überschriften „Fürs Kollegium (Regal)“ und „Für Azubis (Link)“, so bleiben die Begriffe der Wörterliste sichtbar.
- [ ] Hat ein Material noch nicht übernommene Änderungen (`nochNichtVeroeffentlicht`), ist „Teilen …“ ausgegraut mit dem Grund „Erst Änderungen übernehmen“. Heute stehen dafür zwei ausgegraute Einträge.
- [ ] „KI-Antwort herunterladen“ heißt überall „Antwort der KI herunterladen“. Der Wächter-Test der Wörterliste (`begriffe.test.ts`) meldet „KI-Antwort“ im Lehrkräfte-Bereich künftig als alten Begriff.
- [ ] Hilfe-Texte (`hilfe-texte.ts`, `werkzeugkiste-hilfe-texte.ts`), die „Fürs Kollegium (Regal) …“ oder „Für Azubis (Link) …“ als **Menüpunkt** nennen, sagen jetzt „Teilen …“. `hilfe-texte.test.ts` bleibt grün.
- [ ] Andere Stellen, die heute den Link-Dialog direkt öffnen (z. B. Pille „Für Azubis (Link): an“, Baukasten), funktionieren unverändert weiter.

### B. „Ansehen“ im Regal (B61, Teil 1)
- [ ] Jede Regal-Karte hat einen Umriss-Knopf **„Ansehen“** mit Symbol (Auge) und Vorlesetext „Ansehen: <Titel>“. Er steht als erster Knopf in der Knopfreihe der Karte.
- [ ] **Interaktive Seite:** „Ansehen“ öffnet einen großen Dialog (ab Tablet fast bildschirmfüllend, am Handy Vollbild) mit der Seite, wie Azubis sie sehen. Aufgaben lassen sich darin ausprobieren, es wird nichts gespeichert. Lösungen erscheinen nur über „Lösungen ansehen“ (PROJ-136), nicht in dieser Ansicht.
- [ ] **Datei mit Vorschau** (z. B. Kahoot-Tabelle, Arbeitsblatt, wenn `hatVorschau`): „Ansehen“ zeigt dieselbe Vorschau wie „Vorschau ansehen“ in „Meine Materialien“.
- [ ] **Datei ohne Vorschau:** „Ansehen“ fehlt. An seiner Stelle steht der Satz „Für dieses Format gibt es keine Vorschau. Lade es herunter, um es anzusehen.“
- [ ] Das Fenster hat oben den Titel und „von <Name>“ und unten bzw. oben rechts **„Schließen“**. Esc und Tippen auf „Schließen“ schließen es. Danach bekommt der Knopf „Ansehen“ den Fokus zurück.
- [ ] Im Fenster stehen die Aktionen der Karte noch einmal: „Kopie bearbeiten“ (wenn erlaubt) und „Herunterladen“ (wenn es eine Datei gibt), beide als Umriss. Es gibt keine grüne Aktion.
- [ ] Ansehen zählt **nicht** als „geladen“ (Zähler „N× geladen“ bleibt gleich).
- [ ] Ansehen darf nur, wer das Material im Regal sieht (gleiche Prüfung wie beim Herunterladen). Skript und Antwort der KI liefert der Server weiterhin nie aus.
- [ ] Während des Ladens zeigt das Fenster einen Platzhalter („Wird geladen …“). Bei einem Fehler steht ein verständlicher Satz und „Erneut versuchen“.
- [ ] Der Hilfe-Text „Werkzeugkiste: Regal“ nennt **„Ansehen“** als ersten Schritt vor „Kopie bearbeiten“.

### C. Sprechende Titel beim Teilen (B61, Teil 2)
- [ ] Wer ein Material ins Regal teilt (Stufe nicht „Nur ich“) und dessen Titel nur der Name des Werkzeugs ist (Vergleich ohne Groß-/Kleinschreibung und Leerzeichen am Rand, z. B. „Kahoot-Quiz“, „Arbeitsblatt“, „Ganzes Skript“), sieht im Dialog ein Feld **„Titel fürs Regal“** mit dem Hinweis „Gib dem Material einen Titel, an dem das Kollegium erkennt, worum es geht.“
- [ ] Das Feld ist vorausgefüllt mit „<Werkzeugname>: <Skriptname ohne Dateiendung>“. Fehlt der Skriptname, bleibt das Feld leer.
- [ ] „Speichern“ geht erst, wenn der Titel nicht mehr nur der Werkzeugname ist und 3 bis 120 Zeichen hat. Die Regel gilt auch auf dem Server: Ein Teilen mit solchem Titel wird mit verständlicher Meldung abgelehnt.
- [ ] Der neue Titel wird gespeichert wie bei „Umbenennen“. Er gilt danach auch in „Meine Materialien“, und die Liste zeigt ihn sofort.
- [ ] Hat das Material schon einen sprechenden Titel, erscheint das Feld nicht (der Dialog bleibt wie heute).
- [ ] „Nur ich“ (Teilen beenden) fragt nie nach einem Titel.
- [ ] Bestehende Regal-Einträge werden nicht automatisch umbenannt.

### D. Prüfung von B56 und B57
- [ ] Bei 1280 × 800 px im Reiter „Meine Materialien“ sind „Bearbeiten“ bzw. „Fortsetzen“ und ⋯ jeder Zeile ohne Seitwärtsscrollen sichtbar, auch bei langen Titeln. Gilt nicht als erfüllt ohne Bildschirmfoto bzw. Browser-Prüfung.
- [ ] Das Suchfeld ist bei 1280 px mindestens so breit wie bei den anderen Listen mit `AdminFilterBar` und zeigt den Platzhalter vollständig.
- [ ] Ist eines davon nicht erfüllt, wird es in diesem Feature behoben. Sonst werden B56 und B57 im Plan mit dem Vermerk „PROJ-139“ abgehakt.

### E. Allgemein
- [ ] Hell und Dunkel, 375 / 768 / 1440 px: kein Seitwärtsscrollen, Bedienelemente mindestens 44 px.
- [ ] Nur `ws-*`-Farben. Keine neue Pille. Zeilen- und Kartenaktionen sind Umriss.
- [ ] Am Ende werden B56, B57, B59 und B61 im Plan abgehakt, mit Verweis auf dieses Feature.

## Edge Cases
- **Material wird aus dem Regal genommen, während jemand es ansieht** (Entnahme durch Moderation, Besitzerin stellt auf „Nur ich“, Material gelöscht): Das nächste Laden scheitert mit „Dieses Material gibt es im Regal nicht mehr.“ Das Fenster lässt sich schließen. Die Karte verschwindet beim nächsten Laden der Liste.
- **Sehr große Interaktive Seite** (viele Bilder): Das Fenster scrollt in sich, die Seite dahinter nicht. Bilder laden erst beim Öffnen.
- **Eigenes Material im Regal** („von dir“): „Ansehen“ funktioniert genauso. „Kopie bearbeiten“ fehlt wie heute.
- **Interaktive Seite mit nicht übernommenen Änderungen:** Das Regal zeigt die zuletzt übernommene Fassung, nicht den Entwurf im Baukasten.
- **H5P-Datei im Regal:** keine Vorschau, also gilt der Satz aus B („Für dieses Format gibt es keine Vorschau …“).
- **Titel enthält den Werkzeugnamen plus Text** (z. B. „Kahoot-Quiz Incoterms“): gilt als sprechend, keine Nachfrage.
- **Werkzeugname geändert oder Werkzeug ausgeblendet** (z. B. Podcast): Verglichen wird mit dem Namen aus der Werkzeugliste, auch bei ausgeblendeten Werkzeugen.
- **Gleichzeitig umbenannt** (zweiter Tab): Es gilt der zuletzt gespeicherte Titel, wie heute bei „Umbenennen“.
- **Teilen-Dialog am Handy:** Mit Titel-Feld, Regal- und Link-Abschnitt wird er länger. Er scrollt in sich (wie heute, `max-h-[90dvh]`), „Speichern“ bleibt erreichbar.
- **Keine Berechtigung** (Material nur für einen anderen Bereich oder andere Personen geteilt): „Ansehen“ über eine erratene Adresse liefert 404 und keinen Hinweis auf den Inhalt.

## Nicht in diesem Feature
- Automatisch bessere Titel beim Erstellen neuer Materialien (verworfen zugunsten von E3)
- Vorschaubilder auf den Regal-Karten
- Regal als Liste statt Karten
- Baukasten-Befunde B63 und B64 (eigener Teil von Phase 6)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Kurz:** Das meiste ist Oberfläche. Neu auf dem Server sind eine Leseadresse „Ansehen“ fürs Regal und zwei Erweiterungen am bestehenden Teilen. **Keine Datenbank-Änderung, keine Migration.**

### Was es heute schon gibt (wird wiederverwendet)
| Baustein | Heute | In PROJ-143 |
|---|---|---|
| Teilen-Dialog (`teilen-dialog.tsx`) | enthält schon „Fürs Kollegium (Regal)“ **und** „Für Azubis (Link)“ | wird zum einzigen Ziel von „Teilen …“, Titel „Teilen“, bekommt das Titel-Feld |
| Vorschau-Fenster (`vorschau-dialog.tsx`) | holt das HTML und zeigt es abgeschottet (Sandbox, ohne eigene Herkunft) | Vorbild für das neue Ansehen-Fenster |
| Sichtbarkeits-Prüfung fürs Regal (Datenbankfunktion `regal_anpassen_quelle`) | prüft bei jedem Abruf, ob die Person das Material sehen darf; zählt **nicht** als Download (so nutzt sie schon „Lösungen ansehen“, PROJ-136) | gleiche Prüfung für „Ansehen“ |
| Abschottung der Interaktiven Seite (`OEFFENTLICH_CSP`, PROJ-67) | Regeln, mit denen der Azubi-Link eine Seite mit Skripten sicher zeigt | gleiche Regeln für „Ansehen“ |
| Umbenennen (`PATCH /ablaeufe/:id` mit `titel`) | speichert den Titel eines fertigen Materials | gleiche Regel für den Titel beim Teilen |

### A) Aufbau der Oberfläche

```
Werkzeugkiste
+-- Reiter „Meine Materialien“
|   +-- Liste (AdminList, unverändert)
|       +-- Zeile: [Bearbeiten/Fortsetzen] [⋯]
|           +-- ⋯-Menü (neu geordnet)
|               +-- Gruppe Ansehen: Lösungen ansehen | Vorschau ansehen · Umbenennen
|               +-- Gruppe Teilen:  Teilen …   (ausgegraut mit Grund, solange Änderungen offen)
|               +-- Gruppe Mehr:    Mit KI neu erzeugen … / Überarbeiten · Gleiches Skript, anderes Werkzeug
|               |                   · Antwort der KI herunterladen
|               +-- Löschen (rot)
|
+-- Teilen-Dialog (bestehend, Titel jetzt „Teilen“)
|   +-- NEU: Feld „Titel fürs Regal“ (nur bei Titel = Werkzeugname und Stufe ≠ „Nur ich“)
|   +-- Abschnitt „Fürs Kollegium (Regal)“ (bestehend)
|   +-- Abschnitt „Für Azubis (Link)“ (bestehend, nur wenn ein Link möglich ist)
|
+-- Reiter „Regal“
    +-- Karte (bestehend)
    |   +-- NEU: [Ansehen] als erster Knopf (fehlt bei H5P; dort der Satz „keine Vorschau“)
    |   +-- [Lösungen ansehen] [Herunterladen] [Kopie bearbeiten] (unverändert)
    +-- NEU: Ansehen-Fenster (großer Dialog, am Handy Vollbild)
        +-- Kopf: Titel · „von <Name>“ · Schließen
        +-- abgeschottete Ansicht der Seite bzw. der Vorschau
        +-- Fuß: [Kopie bearbeiten] [Herunterladen] (Umriss, nur wenn erlaubt)
        +-- Laden: „Wird geladen …“ · Fehler: Satz + „Erneut versuchen“
```

Die Logik für das Menü (welche Gruppe welche Einträge hat, wann Trennlinien stehen) kommt in eine **kleine, eigene Funktion**. So lässt sie sich ohne Oberfläche testen (höchstens 7 Einträge, keine doppelten Trennlinien, Entwurf nur „Löschen“).

### B) Daten

**Keine neuen Tabellen oder Felder.** Es wird nur gelesen bzw. vorhandene Felder werden genutzt:
- **Titel** steht schon am Material. Beim Teilen kann er jetzt mitgeändert werden.
- **Skriptname** (für den Vorschlag „Kahoot-Quiz: Incoterms“) steht schon am Material (Dateiname des hochgeladenen Skripts).
- **Ob „Ansehen“ angeboten wird**, entscheidet das Format, das die Regal-Liste schon liefert: Interaktive Seite und Dateien mit Vorschau ja, H5P nein. Ein eigenes Feld „hat Vorschau“ bräuchte eine Änderung an der Datenbankfunktion der Regal-Liste. Das lohnt nicht: Live hat **kein** fertiges Material die Kennung „keine Vorschau“. Fehlt die Vorschau-Datei doch einmal, zeigt das Fenster den Satz „Für dieses Format gibt es keine Vorschau …“ mit „Herunterladen“.

### C) Server

| Was | Art | Verhalten |
|---|---|---|
| **Ansehen** (`/api/admin/werkzeugkiste/regal/:id/ansehen`) | neu, nur lesen | Prüft die Sichtbarkeit wie „Lösungen ansehen“ (zählt nicht als Download, sonst 404 für alle Fälle gleich). Interaktive Seite: liefert die fertige Seite (die zuletzt übernommene Fassung, nie den Entwurf). Andere Formate: liefert die Vorschau. Skript und Antwort der KI verlassen den Server nie. Die Seite wird aus dem Speicher durchgereicht, damit auch große Seiten gehen. |
| **Teilen lesen** (`GET …/ablaeufe/:id/freigabe`) | erweitert | liefert zusätzlich „Titel nötig: ja/nein“ und den Titel-Vorschlag |
| **Teilen speichern** (`PUT …/ablaeufe/:id/freigabe`) | erweitert | nimmt optional einen neuen Titel an. Ist der aktuelle Titel nur der Werkzeugname und kommt kein brauchbarer neuer Titel (3–120 Zeichen, nicht wieder der Werkzeugname), lehnt der Server mit einer verständlichen Meldung ab. Gilt nicht für „Nur ich“. Erst wird der Titel gespeichert, dann die Freigabe. |
| **Gemeinsame Regel** „Titel ist nur Werkzeugname“ | neu, eine Stelle | wird von Dialog **und** Server benutzt, damit beide gleich entscheiden (auch für ausgeblendete Werkzeuge wie Podcast) |

Die Adresse liegt unter `/api/admin/werkzeugkiste`. Diese Freigabe für Lehrkräfte steht schon in `roles.ts`, es ist also keine neue Proxy-Freigabe nötig. Das prüft der Wächter-Test.

### D) Entscheidungen und warum

1. **Ansehen holt den Inhalt und zeigt ihn abgeschottet, statt ihn direkt einzubetten.** Die App verbietet für alle eigenen Seiten das Einbetten (Schutz vor Klick-Fallen). Ein Fenster, das die Adresse direkt lädt, bliebe deshalb leer. Wie die bestehende Vorschau holt das Fenster den Inhalt und zeigt ihn in einem abgeschotteten Rahmen **ohne eigene Herkunft**. So kommt eine Seite mit Skripten nicht an Anmeldung, Cookies oder die App heran. Aufgaben lassen sich trotzdem ausprobieren. Wie beim Azubi-Link wird dabei nichts gespeichert.
2. **Gleiche Prüfung wie „Lösungen ansehen“.** Nimmt die Moderation ein Material aus dem Regal oder stellt die Besitzerin auf „Nur ich“, wirkt das sofort, weil jeder Abruf neu prüft und nichts zwischengespeichert wird. Ansehen zählt nicht als „geladen“, damit der Zähler weiter echte Downloads zeigt.
3. **„Teilen …“ statt zwei Menüpunkten.** Der Dialog kann beides schon. Es fällt nur ein doppelter Eingang weg, nichts muss neu gebaut werden.
4. **Titel-Prüfung auch auf dem Server.** Sonst könnte ein alter Browser-Tab mit dem bisherigen Dialog weiter „Kahoot-Quiz“ ins Regal stellen.
5. **Keine Migration.** Das macht den Deploy einfach: Es ist kein SQL-Skript einzuspielen, und ein Rückbau ist ein normaler Rollback.

### E) Tests (Vorgabe für Bau und QA)
- Menü-Funktion: Einträge und Trennlinien für Material, Eigene Seite, Material mit offenen Änderungen, Entwurf, H5P.
- Titel-Regel: Werkzeugname in anderer Schreibweise und mit Leerzeichen gilt als nichtssagend, „Kahoot-Quiz Incoterms“ nicht, auch bei ausgeblendetem Werkzeug.
- Ansehen-Adresse: ohne Anmeldung 401. Nicht sichtbar, entnommen oder unbekannt jeweils dasselbe 404. Zählt keinen Download. Liefert nie Skript oder Antwort. Interaktive Seite mit Abschottungs-Kopfzeilen.
- Teilen speichern: mit nichtssagendem Titel ohne neuen Titel 400, mit neuem Titel ok und Titel gespeichert, „Nur ich“ ohne Titel ok.
- Wörterliste: `begriffe.test.ts` kennt „KI-Antwort“ als alten Begriff. `hilfe-texte.test.ts` bleibt grün.

### F) Pakete
Keine neuen Pakete.

### G) Bauschritte (Vorschlag)
1. **Server:** Ansehen-Adresse, Titel-Regel, Teilen lesen/speichern erweitern, Tests (Sonnet)
2. **Meine Materialien:** Menü neu ordnen, „Teilen …“, Teilen-Dialog mit Titel-Feld, Wörter und Hilfe-Texte (Sonnet)
3. **Regal:** Knopf „Ansehen“ und Ansehen-Fenster (Sonnet)
4. **Abschluss:** B56/B57 im Browser prüfen (ich kann Chrome steuern, kein Dev-Server: gegen eine Vorschau-Bereitstellung oder live), Befunde im Plan abhaken

## Umsetzungsnotizen

### Schritt 1 – Server (02.12.2026)
- **Neu:** `GET /api/admin/werkzeugkiste/regal/:id/ansehen`. 404 „Dieses Material gibt es im Regal nicht mehr.“ (nicht sichtbar, unbekannt, ungültig), **422** mit dem Satz „Für dieses Format gibt es keine Vorschau …“ (H5P, Vorschau oder Datei fehlt).
- **Freigabe lesen** liefert zusätzlich `titelNoetig` und `titelVorschlag`. **Freigabe speichern** nimmt `titel` an und lehnt nichtssagende Titel mit 400 ab. Die Regel steht in `src/lib/werkzeugkiste-regal.ts` (`nurWerkzeugname`, `titelVorschlag`).
- **Abweichung vom Design (strenger):** Die Oberfläche zeigt die Seite über `srcdoc`, dort gelten die Antwort-Kopfzeilen nicht. Deshalb setzt der Server die Sperren (kein Netz, keine Formulare) zusätzlich als `<meta>` in die Seite (`werkzeugkiste-ansehen-server.ts`).
- **Vorgabe für das Frontend:** Rahmen mit `sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"` bei Interaktiven Seiten, bei Vorschauen `sandbox=""`. Nie `allow-same-origin`.
- **Bis zum Frontend nicht deployen:** Der heutige Dialog hat noch kein Titel-Feld.
- Tests: `src/app/api/admin/werkzeugkiste/ansehen.test.ts`. Keine Migration.


### Schritte 2 und 3 – Oberfläche (02.12.2026)
- ⋯-Menü: Regel in `src/lib/werkzeugkiste-materialien-menue.ts`. „Teilen …“ ersetzt Regal- und Link-Eintrag; der Link-Dialog wird aus „Meine Materialien“ nicht mehr direkt geöffnet (Schritt „Fertig“ unverändert).
- **Abweichung:** Bei H5P standen „Lösungen ansehen“ (ausgegraut) **und** „Vorschau ansehen“ im Menü, das wären 8 Einträge. Jetzt steht nur die Vorschau; der ausgegraute Hinweis bleibt, wenn es keine Vorschau gibt.
- Teilen-Dialog: Titel „Teilen“, Titel-Feld nur bei nötigem Titel und Stufe ≠ „Nur ich“.
- Regal: Knopf „Ansehen“ und `ansehen-dialog.tsx`.
- Wörterliste: „Teilen …“ ist nicht mehr verboten, „KI-Antwort“ schon. DESIGN.md nachgezogen.

## QA Test Results
**Datum:** 2026-12-02 · **Art:** Code-Prüfung, Unit-/Schnittstellen-Tests, Build. Kein Dev-Server und kein Playwright (bringt den Mac zum Absturz), daher keine E2E-Tests. Browser-Prüfung nach dem Deploy an der Live-App.

**Ergebnis:** 5659 Tests grün, Build grün. 0 Critical, 0 High. **Freigabe: ja.**

| Kriterium | Stand |
|---|---|
| A. ⋯-Menü | ✅ per Test (Gruppen, höchstens 7, Eigene Seite 4, Entwurf 1). Abweichung H5P siehe Umsetzungsnotizen |
| B. Ansehen im Regal | ✅ Schnittstelle und Fenster per Test; Darstellung nur im Browser prüfbar |
| C. Sprechende Titel | ✅ Dialog und Server per Test |
| D. B56 / B57 | Browser-Prüfung nach dem Deploy |
| E. Hell/Dunkel, 375/768/1440 px | ⚠️ nicht geprüft (nur `ws-*`-Farben, Knöpfe über `NEBENAKTION`) |

**Sicherheit:** „Ansehen“ verlangt eine Lehrkraft-Anmeldung, prüft die Sichtbarkeit über `regal_darf_sehen` (entnommen oder nicht freigegeben → 404), gibt weder Skript noch KI-Antwort heraus, zeigt die Seite ohne `allow-same-origin` und mit gesperrtem Netzzugriff. Titel werden auf dem Server geprüft (Länge, Steuerzeichen, Werkzeugname). Umbenennen und Teilen bleiben auf eigene Materialien beschränkt.

**Befunde**
- BUG-1 (Medium, **behoben**): Nach „Schließen“ ging der Fokus an den Seitenanfang statt zu „Ansehen“.
- Offen (Low): Esc wirkt nicht, solange der Fokus **in** der angezeigten Seite liegt (abgeschotteter Rahmen); „Schließen“ bleibt erreichbar.
- Offen (Low): Wer ein schon geteiltes Material nachträglich in den Werkzeugnamen umbenennt, wird erst beim nächsten Speichern im Teilen-Dialog gebeten, den Titel zu ändern.

## Deployment
- **Live seit 02.12.2026:** https://spedilern.vercel.app (Push `e6ee4a6`, Tag `v1.143.0-PROJ-143`, keine Migration). Rollback: `spedilern-lt5inbhpl`.
- **In Chrome geprüft (Hell, nur gelesen, nichts gespeichert):** B56/B57 bei 1280 px erfüllt (kein Seitwärtsscrollen, Suchfeld 448 px) · ⋯-Menü · Teilen-Dialog · Titel-Feld mit Vorschlag beim Kahoot-Quiz · „Ansehen“ für Interaktive Seite und Kahoot-Vorschau · Fokus zurück auf „Ansehen“ · schmales Fenster (500 px).
- **Noch offen:** Aufgaben in der Ansicht anklicken, Dunkel, iPhone/Safari, Firefox, Lehrkraft-Konto ohne Super-Admin.
- **Beobachtung:** Der Titel-Vorschlag übernimmt den Dateinamen samt Unterstrichen („02_Seefracht_Verkehrsgeo_SJ_2025-26“). Er lässt sich im Feld ändern.
