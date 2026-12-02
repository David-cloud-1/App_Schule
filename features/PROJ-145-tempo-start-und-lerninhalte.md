# PROJ-145: Tempo – Start und Lerninhalte schneller (Phase 6, Teil 6)

## Status: Planned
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
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
