# PROJ-145: Tempo – Start und Lerninhalte schneller (Phase 6, Teil 6)

## Status: In Progress
**Created:** 2026-12-02
**Last Updated:** 2026-12-02

## Ausgangslage
Beim Anfänger-Durchlauf (26.11.2026, [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md)) fielen zwei Tempo-Befunde auf:
- **B8:** Auf dem Start im Lehrkräfte-Bereich wirken Klicks in den ersten 3–5 s nicht, und es gibt keine Rückmeldung.
- **B46:** „Lerninhalte“ mit Baum und Fragen braucht ≈ 4 s, bis etwas zu sehen ist.

Dazu kommt **BUG-5** aus der QA von PROJ-131: Die Fächerliste zählt bei jedem Abruf alle Fragen des Bereichs (rund 3.800 bzw. 4.500 Zeilen), obwohl fast alle Aufrufer nur die Liste brauchen.

Dieses Feature schließt den letzten Teil von Phase 6.

## Dependencies
- Requires: PROJ-131 (Lerninhalte an einem Ort), PROJ-140 (Start mit Erste Schritte und Karten), PROJ-45 (Rahmen des Lehrkräfte-Bereichs)

## Entscheidungen (2026-12-02)
- **E1 – Umfang:** nur Start und Lerninhalte (B8, B46) plus BUG-5. Andere Seiten (Nachweise, Werkzeugkiste …) sind nicht Teil dieses Features.
- **E2 – Ziel:** unter **1,5 s bis bedienbar**. Gemessen ab Klick im Menü (oder Aufruf der Adresse) bis die Seite echten Inhalt zeigt und Klicks wirken.
- **E3 – Frühe Klicks wirken sofort:** Menü, Links und Knöpfe funktionieren von Anfang an. Was noch lädt, zeigt Skeleton-Zeilen; der Klick wird nicht verschluckt.
- **E4 – Messung:** vorher und nachher auf der Live-Seite im Browser (Claude in Chrome, eigenes Konto), ergänzt um Server-Zeiten aus den Vercel-Logs. Kein lokaler Dev-Server.
- **E5 – Frische:** Eigene Änderungen sieht man sofort. Änderungen anderer Lehrkräfte dürfen bis zu 1 Minute später erscheinen.
- **E6 – Grenzfälle:** Das Ziel gilt auch am Handy mit gutem Netz. Für den Super-Admin mit „Alle Bereiche“ gilt bis 2,5 s.

## User Stories
- Als Lehrkraft möchte ich nach dem Anmelden auf dem Start sofort klicken können, damit ich nicht glaube, die App sei kaputt.
- Als Lehrkraft möchte ich „Lerninhalte“ öffnen und in unter 1,5 s den Baum und die ersten Fragen sehen, damit ich zügig arbeiten kann.
- Als Lehrkraft möchte ich zwischen Fächern und Themen im Baum wechseln, ohne jedes Mal Sekunden zu warten.
- Als Lehrkraft möchte ich eine Frage ausblenden oder bearbeiten und die Zahlen sofort richtig sehen, damit ich dem Baum vertrauen kann.
- Als Super-Admin mit „Alle Bereiche“ möchte ich, dass auch die größere Datenmenge in vertretbarer Zeit erscheint.
- Als Lehrkraft am Handy möchte ich dasselbe Tempo wie am Laptop.

## Acceptance Criteria

### Messung (vorher/nachher)
- [ ] Vor dem Umbau wird gemessen und in dieser Spec festgehalten: Start und Lerninhalte, je Laptop und Handy-Breite, je Bereich (SPED, TOUR) und „Alle Bereiche“; jeweils Zeit bis erster Inhalt, Zeit bis bedienbar und die langsamsten Abrufe samt Server-Zeit.
- [ ] Nach dem Umbau wird genauso gemessen; beide Werte stehen nebeneinander in der Spec.
- [ ] Gemessen wird mindestens dreimal je Fall; es zählt der mittlere Wert. Erster Aufruf nach dem Anmelden und wiederholter Aufruf werden getrennt notiert.

### Start (B8)
- [ ] Menü, Kopfzeile, Schnellsuche und Konto-Menü reagieren auf Klicks, sobald sie sichtbar sind – auch wenn Karten noch laden.
- [ ] Jede Karte auf dem Start lädt für sich; eine langsame Karte hält die anderen nicht auf.
- [ ] Karten, die noch laden, zeigen bis dahin nichts (Regel aus PROJ-140) oder eine Skeleton-Fläche in ihrer späteren Größe; die Seite springt beim Nachladen nicht sichtbar.
- [ ] Bedienbar in unter 1,5 s (Laptop und Handy mit gutem Netz), „Alle Bereiche“ unter 2,5 s.
- [ ] Ein Klick in den ersten Sekunden führt sichtbar zum Ziel (Seitenwechsel beginnt sofort, Ladeanzeige der Zielseite erscheint).

### Lerninhalte (B46)
- [ ] Baum und die ersten 25 Fragen der Auswahl sind in unter 1,5 s zu sehen und bedienbar; „Alle Bereiche“ unter 2,5 s.
- [ ] Bis dahin zeigt die Seite Skeleton-Zeilen (`AdminLoadingState`), keinen Drehkreis über die ganze Seite.
- [ ] Ein Wechsel von Fach oder Thema im Baum zeigt die neuen Fragen in unter 1 s.
- [ ] Die Reiter Gemeldet, Schwierig und Papierkorb laden erst, wenn man sie öffnet, und verzögern den Reiter „Fragen“ nicht.
- [ ] Neu laden, Zurück und geteilte Links öffnen weiterhin denselben Reiter mit derselben Auswahl (PROJ-131 bleibt erfüllt).
- [ ] Die Zahlen in Baum, Kopf und Rückfrage „Fach ausblenden“ stimmen nach dem Umbau weiterhin mit der Fragenliste überein.

### Fächerliste (BUG-5)
*Laut Architektur schon mit `8a8da36` behoben; hier nur noch gegenprüfen.*
- [ ] Die Fächerliste zählt Fragen nur noch dort, wo Zahlen angezeigt werden (Start „Meine Fächer“, Lerninhalte). Alle anderen Stellen (Meldung prüfen, Nachweis-Kategorien, Änderungen, Fragen aus Material, Fach-Kürzel) bekommen die Liste ohne Zählung.
- [ ] Alle bisherigen Aufrufer funktionieren unverändert.

### Frische (E5)
- [ ] Nach eigenem Ausblenden, Einblenden, Anlegen, Verschieben oder Löschen einer Frage, eines Themas oder eines Fachs zeigen Baum, Liste und Start sofort die neuen Zahlen.
- [ ] Änderungen anderer Lehrkräfte erscheinen spätestens nach 1 Minute beim nächsten Laden.
- [ ] Wechsel des Bereichs im Umschalter zeigt sofort die Daten des neuen Bereichs, nie kurz die des alten.

### Nichts geht verloren
- [ ] Rechte bleiben gleich: Lehrkraft, Bereichs-Admin und Super-Admin sehen genau dieselben Inhalte wie vorher.
- [ ] Sichtbarer Inhalt, Texte und Bedienung bleiben gleich; dieses Feature ändert nur das Tempo.
- [ ] Bestehende Tests laufen weiter.

## Edge Cases
- **Langsames Netz am Handy:** Ziel gilt nicht, aber Skeleton erscheint sofort und frühe Klicks wirken trotzdem.
- **Ein Abruf schlägt fehl:** Nur der betroffene Teil (Karte, Baum oder Liste) zeigt `AdminErrorState` mit „Erneut versuchen“; der Rest der Seite bleibt bedienbar.
- **Bereich ohne Fragen / neues Fach ohne Themen:** Leerzustand erscheint ebenso schnell, kein endloses Laden.
- **Zwei Lehrkräfte gleichzeitig:** A blendet eine Frage aus. A sieht es sofort, B spätestens nach 1 Minute beim nächsten Laden. Klickt B vorher auf die schon geänderte Frage, gilt weiter die Regel aus PROJ-131 (Hinweis bei Versionskonflikt).
- **Bereichswechsel während des Ladens:** Antworten zum alten Bereich, die spät eintreffen, werden verworfen und nie angezeigt.
- **Erster Aufruf nach längerer Pause (kalter Server):** wird getrennt gemessen und dokumentiert; Ziel gilt für den normalen Aufruf, der kalte Start darf nicht schlechter als heute sein.
- **Lehrkraft ohne Fach-Zuständigkeit:** Start und Lerninhalte laden genauso schnell, auch wenn Karten leer bleiben.
- **Sehr großes Fach (> 1.000 Fragen):** Die Liste lädt weiter in 25er-Schritten; „Weitere 25 anzeigen“ antwortet in unter 1 s.

## Technical Requirements (optional)
- Performance: siehe E2/E6; Fach-/Themenwechsel unter 1 s.
- Security: keine Änderung an Rechten oder RLS; Zwischenspeicher darf nie Daten eines anderen Bereichs oder einer anderen Rolle zeigen.
- Browser: Chrome, Safari (auch iPhone), Firefox.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Was der Code heute zeigt (2026-12-02)
- **BUG-5 ist schon erledigt** (Commit `8a8da36`, QA-Nachtrag PROJ-131): Die Fächerliste zählt nur noch mit `?counts=1`, und das ruft nur der Start („Meine Fächer“). Hier bleibt nur die Gegenprüfung, dass alle anderen Aufrufer ohne Zählung laufen.
- **Lerninhalte warten dreimal hintereinander:**
  1. Der Baum holt **jede einzelne Frage** des Bereichs (≈ 3.800 bzw. 4.500 Zeilen, dazu bei „Alle Bereiche“ ≈ 8.300) in 1000er-Paketen auf den Server, nur um sie dort zu zählen. Dazu kommen die Themen und ein Zähl-Abruf vorab.
  2. Erst wenn der Baum da ist, fragt die Seite die ersten 25 Fragen ab. Zwei Wartezeiten liegen also hintereinander statt nebeneinander.
  3. Jeder Abruf prüft die Anmeldung erneut beim Anmeldedienst (eine weitere Rundreise je Abruf).
- **Start und Seitenwechsel (B8):**
  - Im ganzen Lehrkräfte-Bereich gibt es **keine Ladeanzeige für Seitenwechsel**. Ein Klick im Menü ändert deshalb nichts Sichtbares, bis der Server die neue Seite fertig hat. Das wirkt wie „Klick geht nicht“.
  - Der Rahmen holt bei **jedem** Seitenaufruf Profil, Fachzahl, Bereiche und den gewählten Bereich, einzeln nacheinander (bis zu 5 Abrufe in Reihe), bevor überhaupt etwas erscheint.
  - Davor prüft schon die Zugangskontrolle (Proxy) die Anmeldung, im Rahmen geschieht das ein zweites Mal.

### Vorgehen: erst messen, dann in Stufen
Jede Stufe wird live gemessen. Ist das Ziel erreicht, entfallen die weiteren Stufen.

```
Stufe 0  Messen (vorher)            → Werte in die Spec
Stufe 1  Sofort sichtbare Reaktion  → Ladeanzeige je Seite, Rahmen parallel
Stufe 2  Baum zählt in der Datenbank → statt 4.500 Zeilen nur ~200 Summen
Stufe 3  Baum und Fragen gleichzeitig
Stufe 4  (nur falls nötig) kurzer Zwischenspeicher / leichtere Anmeldeprüfung
Stufe 5  Messen (nachher)           → Werte daneben, Plan abhaken
```

### Aufbau der Seiten (was der Nutzer sieht)
```
Lehrkräfte-Bereich (Rahmen)
+-- Seitenleiste, Kopfzeile, Suche, Konto  ← sofort bedienbar, auch während Seiten laden
+-- Inhaltsfläche
    +-- Ladeanzeige je Seite (NEU)          ← erscheint sofort nach Klick im Menü
    |     Start: Kopf + leere Kartenflächen
    |     Lerninhalte: Kopf + Baum-Skeleton + Zeilen-Skeleton
    +-- Start
    |   +-- Kopf mit „Neuer Leistungsnachweis“   ← sofort da
    |   +-- Karten (Zu erledigen, Erste Schritte, Läuft gerade, Meine Fächer …)
    |         jede lädt für sich, unverändert
    +-- Lerninhalte
        +-- Baum (Fach › Thema mit Zahlen)       ← lädt parallel zu den Fragen
        +-- Reiter Fragen | Gemeldet | Schwierig | Papierkorb
            +-- Fragen: erste 25 der Auswahl aus der Adresse ← startet sofort
            +-- Gemeldet/Schwierig/Papierkorb: erst beim Öffnen (wie heute)
```
Sichtbar ändert sich nichts außer den Ladeanzeigen.

### Stufe 1 – Sofort sichtbare Reaktion (B8)
- **Ladeanzeige je Seite:** Next.js zeigt eine vorbereitete Skeleton-Ansicht, sobald man klickt, und tauscht sie aus, wenn die Seite da ist. Rahmen, Menü und Suche bleiben dabei stehen und bedienbar. Das ist der eingebaute Weg von Next.js und braucht kein Zusatzpaket. Eine allgemeine Ladeanzeige gilt für alle Seiten des Bereichs; Start und Lerninhalte bekommen eine eigene in ihrer echten Form, damit nichts springt.
- **Rahmen holt seine Daten gleichzeitig:** Profil, Fachzahl, Bereiche und gewählter Bereich hängen kaum voneinander ab. Sie werden nebeneinander statt nacheinander geholt. Die doppelte Anmeldeprüfung wird je Aufruf nur einmal gemacht.
- Die Seiten selbst bleiben, wie sie sind (Karten laden einzeln, PROJ-140).

### Stufe 2 – Der Baum zählt in der Datenbank (B46, größter Hebel)
- **Neu:** eine **Zählfunktion in der Datenbank**. Sie liefert je Fach, Thema, Stufe und „aktiv/ausgeblendet“ nur die **Anzahl**: ein paar hundert Summen statt tausender Zeilen, in einem einzigen Abruf.
- Sie wendet genau die bisherige Zählregel an (PROJ-131): nicht im Papierkorb, nur im gewählten Bereich, private Fragen nur für den Super-Admin.
- **Rechte:** Die Funktion läuft mit den Rechten der aufrufenden Person (nicht als Administrator). Damit gelten dieselben Zugriffsregeln wie heute; niemand sieht Zahlen aus einem fremden Bereich.
- Der Baum wird aus diesen Summen genauso gebaut wie heute aus den Einzelzeilen. Die Zahlen bleiben also identisch. Ein Test vergleicht alte und neue Zählung an denselben Daten.
- Dieselbe Funktion kann auch „Meine Fächer“ auf dem Start versorgen. Dann zählen beide Stellen nachweislich gleich.

### Stufe 3 – Baum und Fragen gleichzeitig
- Die Fragenliste liest Fach, Thema, Stufe und Filter direkt aus der Adresse und startet sofort, nicht erst nach dem Baum.
- Zeigt die Adresse auf etwas, das es nicht mehr gibt, korrigiert die Seite wie heute, sobald der Baum da ist. Die schon geladene Liste wird dann verworfen.
- Die Zahlen an den Reitern (Gemeldet, Papierkorb) laden weiter nebenher und halten nichts auf.
- Bei einem Wechsel des Bereichs werden spät eintreffende Antworten für den alten Bereich verworfen (Edge Case aus der Spec).

### Stufe 4 – nur wenn Stufe 1–3 das Ziel verfehlen
- **Kurzer Zwischenspeicher für den Baum:** höchstens 60 Sekunden, getrennt je Person und Bereich. Nach einer eigenen Änderung wird er übergangen, so sieht man sie sofort (E5). Wird nur gebaut, wenn die Messung es verlangt, weil jeder Zwischenspeicher ein Risiko für falsche Zahlen ist.
- **Leichtere Anmeldeprüfung:** Statt bei jedem Abruf den Anmeldedienst zu fragen, das Anmelde-Zeichen direkt prüfen. Geht nur, wenn das Supabase-Projekt dafür eingerichtet ist; wird vorher geprüft.

### Daten
- **Keine neue Tabelle,** keine neuen gespeicherten Daten.
- **Eine neue Datenbankfunktion** (Zählung, nur lesend) per Migration. Laut Deploy-Ablauf spielst du die Migration vor dem Push selbst im SQL-Editor ein; ich lege sie dafür als Link bereit, dazu die Rücknahme-Datei.

### Messung (Stufe 0 und 5)
- Live im Browser mit deinem Konto: Start und Lerninhalte, Laptop-Breite und Handy-Breite, SPED, TOUR und „Alle Bereiche“, je dreimal; erster Aufruf nach dem Anmelden getrennt.
- Gemessen wird „erster Inhalt“, „bedienbar“ (Klick im Menü wirkt) und die Dauer der einzelnen Abrufe; dazu die Server-Zeiten aus den Vercel-Logs.
- Die Tabelle „vorher / nachher“ steht am Ende in dieser Spec.

### Warum so
- **Datenbank zählt statt Server:** 4.500 Zeilen übers Netz holen, um sie zu zählen, ist der teuerste Teil. Die Datenbank zählt das in Millisekunden. Das ist der größte Gewinn bei kleinstem Risiko, weil sich am Ergebnis nichts ändert.
- **Ladeanzeige statt Warten:** Das Gefühl „Klick geht nicht“ (B8) entsteht vor allem, weil nichts reagiert. Mit der Ladeanzeige reagiert jeder Klick sofort, auch wenn die Daten noch kommen.
- **Zwischenspeicher zuletzt:** Er verkürzt zwar, kann aber veraltete Zahlen zeigen. Deshalb nur, wenn messbar nötig.
- **Messen zuerst:** Ohne Vorher-Wert lässt sich das Ziel nicht belegen, und man baut leicht an der falschen Stelle.

### Abhängigkeiten
- Keine neuen Pakete.
- Bauen: `/backend` (Zählfunktion, Baum-Abruf, Rahmen-Abfragen) und `/frontend` (Ladeanzeigen, Fragenliste startet ohne Baum). Reihenfolge: Messen → Frontend Stufe 1 → Backend Stufe 2 → Frontend Stufe 3.

## Messung

### Vorher (2026-12-02, Live-Seite, Super-Admin, Chrome am Laptop 1280 px)
Mittlerer Wert, Zeiten ab Seitenaufruf. „Fertig“ = letzter Abruf beendet (Lerninhalte: erste 25 Fragen da; Start: alle Karten da). „Baum“ und „Fragen“ = Dauer des Abrufs im Browser.

| Fall | Läufe | Erster Inhalt | Baum | Fragen | Fertig |
|---|---|---|---|---|---|
| Lerninhalte SPED | 3 | 0,6 s | 1,5 s | 1,8 s | **4,2 s** |
| Lerninhalte TOUR | 3 | 0,6 s | 1,7 s | 2,1 s | **4,5 s** |
| Lerninhalte Alle | 3 | 0,6 s | 2,8 s | 3,1 s | **6,6 s** |
| Lerninhalte Alle, erster Aufruf (kalt) | 1 | 3,9 s | 4,2 s | 3,9 s | **12,2 s** |
| Lerninhalte Alle, schmales Fenster (500 px) | 1 | 0,4 s | 2,4 s | 3,0 s | 5,8 s |
| Start Alle | 3 | 0,7 s | – | – | **1,6 s** |
| Start SPED | 1 | 0,4 s | – | – | 1,3 s |
| Start TOUR | 1 | 0,5 s | – | – | 1,3 s |

Lücken: kein echtes Handy (Chrome lässt höchstens 500 px zu), kein Aufruf direkt nach dem Anmelden, Server-Zeiten aus den Vercel-Logs noch nicht erhoben.

**Befund für `/backend`:** Der Abruf der ersten 25 Fragen dauert allein 1,8–3,1 s. Stufe 2 und 3 reichen für das Ziel (1,5 s / 2,5 s) deshalb voraussichtlich nicht; auch der Fragen-Abruf muss schneller werden.

### Nachher
2026-12-02 nach Stufe 1–3, gleiche Bedingungen (Super-Admin, Chrome, 1280 px), mittlerer Wert.

| Fall | Läufe | Erster Inhalt | Baum | Fragen | Fertig | vorher | Ziel |
|---|---|---|---|---|---|---|---|
| Lerninhalte SPED | 3 | 0,6 s | 0,7 s | 1,3 s | **1,8 s** | 4,2 s | 1,5 s – verfehlt |
| Lerninhalte TOUR | 3 | 0,9 s | 0,9 s | 2,0 s | **2,9 s** | 4,5 s | 1,5 s – verfehlt |
| Lerninhalte Alle | 3 | 0,7 s | 0,8 s | 1,9 s | **2,8 s** | 6,6 s | 2,5 s – knapp verfehlt |
| Lerninhalte Alle, schmales Fenster (500 px) | 1 | 0,5 s | 0,7 s | 2,3 s | 2,8 s | 5,8 s | |
| Start Alle | 5 | 0,5 s | – | – | **1,5 s** | 1,6 s | 2,5 s – erreicht |
| Wechsel Thema/Fach im Baum | 3 | – | – | – | **0,6 s** | – | 1 s – erreicht |

Lücken: Start SPED und TOUR nicht nachgemessen, kein echtes Handy, kein kalter Erstaufruf, keine Vercel-Logs.

**Befund:** Der Baum ist kein Engpass mehr. „Fertig“ hängt allein am Abruf der ersten 25 Fragen (1,3–2,0 s) → Stufe 4 bzw. Fragen-Abruf beschleunigen.

## Implementation Notes (Frontend)

### Stufe 1 (2026-12-02)
- Ladeanzeige beim Seitenwechsel: `src/app/admin/loading.tsx` (`SeitenLadeansicht`, Start schmal, sonst volle Breite), eigene für Lerninhalte (`InhalteLadeansicht`, echter Kopf plus Skeleton). Die Bereiche mit Unterseiten haben je eine `loading.tsx`, damit auch Liste → Detail sofort reagiert.
- Lerninhalte nutzen dasselbe Skeleton beim Wechsel, in der Suspense-Grenze und während der Baum lädt.
- Rahmen (`src/app/admin/layout.tsx`): Profil, Fachzahl, Bereiche und Cookies gleichzeitig. Die Fachzahl wird dafür immer abgefragt und nur bei Lehrkräften verwendet. Der Bereich wird weiter danach aufgelöst; im Rahmen gibt es nur eine Anmeldeprüfung.
- Karten auf dem Start unverändert.
- Test `seiten-ladeansicht.test.tsx`; alle Tests und Build grün.

### Stufe 3 (2026-12-02)
- Die Fragenliste liest Fach und Thema vorab aus der Adresse und lädt gleichzeitig mit dem Baum. Bestätigt der Baum die Auswahl, gibt es keinen zweiten Abruf; sonst wird die Liste verworfen (anderer Schlüssel).
- Bis der Baum da ist: Skeleton im Baum, Überschrift „Fragen“ bzw. „Alle Fächer“, Zahlen „Wird geladen …“. Gemeldet und Schwierig zeigen so lange Skeleton-Zeilen.
- Ausnahme: Beim alten Lesezeichen `?subject=<Kürzel>` wartet die Liste weiter auf den Baum.
- Scheitert nur der Baum, steht der Fehler mit „Erneut versuchen“ an seiner Stelle; die Fragen bleiben bedienbar.
- Die Liste hängt nur noch an der Fach-ID, nicht am Fach-Objekt: Ein neu geladener Baum setzt sie nicht mehr auf die ersten 25 zurück. Nach Änderungen an Fach oder Thema lädt die Seite die Zeilen ausdrücklich neu.
- Bereichswechsel: Der Umschalter lädt die ganze Seite neu, alte Antworten können nicht erscheinen.
- Alle 5.696 Tests und der Build grün.

## Implementation Notes (Backend)

### Stufe 2 und schnellere Lese-Regeln (2026-12-02)
- **Messung in der Datenbank (Super-Admin, alle Bereiche):** Die reine Zählung braucht 31 ms, mit den Lese-Regeln 437 ms. Grund: `auth.role()` wird in den Lese-Regeln von `questions`, `question_subjects`, `subjects` und `answer_options` für jede Zeile neu ausgewertet. In `(select auth.role())` gefasst sinkt das auf 136 ms (Rest: Prüfungen für ausgeblendete und private Fragen).
- **Migration** `20261204_proj145_tempo_zaehlung.sql` (Rückweg `_down.sql`, Probe `supabase/tests/proj145_zaehlung_probe.sql`):
  1. `content_question_counts(p_subject_ids uuid[])`, nur lesend, SECURITY INVOKER (es gelten die Lese-Regeln der Person). Liefert Summen je Thema, Stufe, sichtbar/ausgeblendet und Fächer-Menge (≈ 271 statt 8.341 Zeilen, ≈ 0,23 s mit den alten Regeln). Private Fragen nur bei `is_admin()`.
  2. Die vier Lese-Regeln mit `(select auth.role())`. Gleiche Bedeutung; davon profitieren auch die Azubis im Quiz.
- **Zahlen gleich:** Gegen die Live-Daten als Lehrkraft geprüft: 9 von 9 Fächern stimmen bei Gesamt- und Ausgeblendet-Zahl überein (8.341 Fragen).
- `loadCountableQuestions` fragt zuerst die Funktion und rechnet mit `n` (Gewicht) weiter. `buildContentTree` und `countBySubject` zählen mit `n`, daher arbeiten Baum und „Meine Fächer“ ohne weitere Änderung. Fehlt die Funktion (PGRST202/42883), wird wie bisher seitenweise geladen; andere Fehler werfen.
- **Fragen-Abruf** (`GET /api/admin/questions`): Lösungsschlüssel, „Zuletzt geändert“ und „Ausgeblendet von“ laufen gleichzeitig statt nacheinander.
- Tests: `question-count-server.test.ts` (Summen ergeben denselben Baum wie Einzelzeilen, Rückweg, Fehler). Alle Tests grün (ein bekannt wackliger Baukasten-Test lief einzeln durch), Build grün.

- Migration eingespielt, Probe ok (2026-12-02).

### Offen
- Ziel bei „Lerninhalte“ noch verfehlt (siehe Messung „Nachher“): Fragen-Abruf beschleunigen.

## QA Test Results
_To be added by /qa_

## Deployment
- 2026-12-02: Stufe 1–3 live auf https://spedilern.vercel.app (Commit `e15af83`), Migration `20261204_proj145_tempo_zaehlung.sql` eingespielt, Probe ok.
- Vor `/qa` deployt, um messen zu können. Status bleibt „In Progress“, noch kein Versions-Tag.
