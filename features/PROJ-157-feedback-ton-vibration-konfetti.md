# PROJ-157: Spürbares Feedback – Ton, Vibration und Konfetti

## Status: Architected
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Dependencies
- Requires: PROJ-3 (Daily Learning Session / Quiz) – Antworten und Rundenende
- Requires: PROJ-4 (XP & Level System) – Level-up-Fenster (`LevelUpDialog`)
- Requires: PROJ-7 (Achievements & Badges) – neue Badges am Rundenende
- Requires: PROJ-19 (Blitzrunde & Frachtmünzen) – Blitzrunde
- Requires: PROJ-129 (Quiz-Varianten) – Rundenzettel, Wette, Joker

## Hintergrund
Die Schüler-App gibt bei einer Antwort heute nur einen grünen bzw. roten Blitz
(`FeedbackFlash`) und zeigt beim Level-up ein Fenster. Ton, Vibration und
Konfetti gibt es nirgends. `docs/DESIGN.md` verlangt Micro-Animationen und
Erfolgs-Feedback „wie Duolingo“. Gerade diese kleinen Momente machen eine
Lern-App spürbar „cool“ und kosten wenig.

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- **Ton startet aus** und lässt sich einschalten. Die App läuft oft im Unterricht.
- **Vibration und Konfetti** sind ohne Einstellung an, weil sie niemanden stören.
- **Konfetti** gibt es bei: neuem Level, neuem Badge, perfekter Runde und gewonnener Wette.

## User Stories
- Als **Azubi** möchte ich bei einer richtigen Antwort einen kurzen, angenehmen Ton hören und eine leichte Vibration spüren, damit sich Erfolg gut anfühlt.
- Als **Azubi** möchte ich bei einer falschen Antwort eine andere, kurze Rückmeldung spüren, damit ich den Unterschied auch ohne Hinsehen merke.
- Als **Azubi** möchte ich bei einem neuen Level, einem neuen Badge, einer perfekten Runde oder einer gewonnenen Wette Konfetti sehen, damit besondere Momente gefeiert werden.
- Als **Azubi im Unterricht** möchte ich, dass die App von sich aus stumm ist, damit ich im Klassenzimmer nicht auffalle.
- Als **Azubi** möchte ich den Ton mit einem Knopf ein- und ausschalten, und die App soll sich das merken.
- Als **Azubi mit Bewegungsempfindlichkeit** möchte ich, dass Konfetti entfällt, wenn ich auf meinem Gerät „Bewegung reduzieren“ eingestellt habe.

## Acceptance Criteria

### Ton
- [ ] Beim ersten Besuch ist der Ton **aus**.
- [ ] Im Quiz und in der Blitzrunde gibt es einen Lautsprecher-Knopf (mindestens 44 × 44 px, mit `aria-label` „Ton an“ bzw. „Ton aus“), der den Ton umschaltet.
- [ ] Die Wahl wird auf dem Gerät gemerkt und gilt beim nächsten Besuch, auf allen Schülerseiten.
- [ ] Ist der Ton an, gibt es je einen eigenen Ton für: richtige Antwort, falsche Antwort, Rundenende und Feier (Konfetti-Moment).
- [ ] Jeder Ton ist kürzer als 1 Sekunde und leise genug für ein Handy (kein Schreck).
- [ ] Töne werden nie gleichzeitig mit sich selbst übereinander abgespielt (schnelles Tippen in der Blitzrunde erzeugt keinen Tonbrei).
- [ ] Ist das Handy auf lautlos geschaltet, spielt die App keinen Ton (so weit der Browser das erlaubt).

### Vibration
- [ ] Auf Geräten, die Vibration unterstützen, gibt es eine kurze Vibration bei einer richtigen Antwort und ein anderes, erkennbares Muster bei einer falschen.
- [ ] Bei einem Konfetti-Moment gibt es ein drittes, etwas längeres Muster.
- [ ] Geräte ohne Vibration (z. B. iPhone-Safari) funktionieren ohne Fehler, es passiert dort einfach nichts.
- [ ] Vibration hängt **nicht** am Ton-Knopf.

### Konfetti
- [ ] Konfetti erscheint bei: neuem Level (zusätzlich zum bestehenden Level-up-Fenster), neuem Badge am Rundenende, perfekter Runde (alle Fragen richtig, mindestens 5 Fragen) und gewonnener Wette.
- [ ] Treffen mehrere Anlässe auf einmal zusammen, gibt es **ein** Konfetti, nicht mehrere hintereinander.
- [ ] Das Konfetti dauert höchstens etwa 2 Sekunden und blockiert keine Knöpfe (man kann währenddessen weitertippen).
- [ ] Die Farben stammen aus der Palette in `docs/DESIGN.md` (Grün, Hellblau, Orange, Gold).
- [ ] Bei „Bewegung reduzieren“ entfällt das Konfetti. Ton und Vibration bleiben.

### Gilt wo
- [ ] Normales Quiz (`/quiz`), „Lücken schließen“ und die Blitzrunde.
- [ ] **Nicht** in Übungsprüfungen und **nicht** in Leistungsnachweisen. Dort bleibt alles ruhig.
- [ ] Auch in der Schüleransicht für Lehrkräfte (PROJ-144), damit Lehrkräfte sehen, was Schüler sehen. Der Ton startet auch dort aus.

## Edge Cases
- **Browser blockiert Ton vor der ersten Berührung:** Der erste Ton darf erst nach einem Tippen kommen. Das Einschalten per Knopf ist selbst eine Berührung, deshalb funktioniert es.
- **Ton-Dateien laden nicht (schlechtes Netz):** Das Quiz läuft ohne Ton weiter, keine Fehlermeldung, kein Warten auf die Datei.
- **Sehr schnelles Antworten in der Blitzrunde:** Ein neuer Ton bricht den laufenden ab, statt sich zu stapeln.
- **Gewonnene Wette in einer perfekten Runde mit neuem Level:** Ein einziges Konfetti und ein einziger Feier-Ton.
- **Gerät im Stromsparmodus:** Konfetti darf ruckeln, aber nie die Antwort verzögern.
- **Speicher auf dem Gerät nicht verfügbar (privater Modus):** Der Ton startet bei jedem Besuch wieder aus. Kein Fehler.

## Technical Requirements
- Keine neue Datenbank-Spalte nötig. Die Ton-Wahl wird auf dem Gerät gespeichert.
- Zusätzliche Ladezeit des Quiz höchstens etwa 30 KB (Töne klein halten oder erst nach dem Einschalten laden).
- Barrierefreiheit: Knopf mit Text für Screenreader; Konfetti ist reine Dekoration (`aria-hidden`).
- Browser: Chrome Android, Safari iOS, aktuelle Desktop-Browser.

## Nicht Teil dieser Spec
- Hintergrundmusik.
- Eigene Töne je Fach oder auswählbare Ton-Pakete.
- Ton-Einstellung im Profil (der Knopf im Quiz reicht).

## Messbarkeit
- Im Fun-Audit beobachten: `voluntary_extra` (Anteil Lerntage mit freiwilliger zweiter Runde) und Runden je Lerntag. Erwartung: leicht steigend, nicht fallend.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Ausgangslage (was heute passiert)
- Drei Spieloberflächen zeigen Antworten an:
  - **Normales Quiz** (`quiz-round-client.tsx`),
  - **„Lücken schließen“** (`quiz-client.tsx`, älterer Weg über `/api/quiz/sessions`),
  - **Blitzrunde** (`blitz-round-client.tsx`).
- Alle drei zeigen bei einer Antwort den grünen bzw. roten Blitz (`FeedbackFlash`).
- Zwei Feier-Fenster gibt es schon: `LevelUpDialog` und `BadgeUnlockModal`.
- Die Abrechnung am Rundenende liefert bereits alles, was für die Konfetti-Anlässe nötig ist:
  - neues Level (`leveled_up`),
  - neue Badges (`new_badges`),
  - Zahl der richtigen Antworten (perfekte Runde),
  - Ausgang der Wette.
- **Ergebnis: reine Oberflächen-Arbeit.** Kein neuer Server-Weg, keine Datenbank-Änderung.

### A) Bausteine

```
Ein gemeinsamer „Feedback“-Baustein (eine Stelle für alles)
+-- Ton: richtig · falsch · Rundenende · Feier
+-- Vibration: richtig · falsch · Feier
+-- Konfetti: Feier
+-- Merkt sich: Ton an/aus (auf dem Gerät)

Ton-Knopf (Lautsprecher-Symbol, 44 × 44 px)
+-- sitzt in der Kopfzeile von Quiz, „Lücken schließen“ und Blitzrunde
+-- zeigt „Ton aus“ (durchgestrichen) oder „Ton an“

Normales Quiz / Lücken schließen / Blitzrunde
+-- bei jeder Antwort: neben dem Blitz auch Ton + Vibration
+-- am Rundenende: Ton „Runde fertig“
+-- Ergebnis-Bildschirm: prüft einmal, ob es etwas zu feiern gibt
    +-- ja → ein Konfetti + ein Feier-Ton + Feier-Vibration
    +-- danach wie heute: Level-up-Fenster, Badge-Fenster
```

Übungsprüfung und Leistungsnachweise binden den Baustein **nicht** ein. So bleiben sie ruhig, ohne dass es dort einen eigenen Schalter braucht.

### B) Daten
- **Ton an/aus:** eine Einstellung im Speicher des Geräts (Browser), Standard „aus“. Sie gilt für alle Schülerseiten auf diesem Gerät.
- Kein Konto-Feld, keine Datenbank. Wer das Gerät wechselt, startet wieder stumm. Das ist gewollt, denn ein neues Gerät steht vielleicht im Klassenzimmer.
- Ist der Speicher gesperrt (privater Modus), gilt einfach „aus“.

### C) Wann wird gefeiert (eine Regel, an einer Stelle)
Am Rundenende gibt es **genau ein** Konfetti, wenn mindestens eines davon zutrifft:
1. neues Level,
2. mindestens ein neues Badge,
3. perfekte Runde: alle Fragen richtig, mindestens 5 Fragen,
4. Wette gewonnen.

Diese Regel ist eine kleine reine Funktion mit eigenen Tests. Alle drei Oberflächen benutzen sie, damit sie sich gleich verhalten.

### D) Tech-Entscheidungen (warum so)

| Entscheidung | Warum |
|---|---|
| **Töne werden im Browser erzeugt**, nicht als Audio-Dateien geladen | Kostet 0 KB Download, braucht keine Lizenz und klingt auf allen Geräten gleich. Für vier kurze Klänge (kleine Tonfolgen, „Pling“) reicht das völlig. |
| Töne werden **erst nach dem Einschalten** vorbereitet | Browser erlauben Ton erst nach einer Berührung. Das Einschalten ist diese Berührung, deshalb klappt es ohne Tricks. |
| Neuer Ton **ersetzt** den laufenden | Kein Tonbrei bei schnellem Tippen in der Blitzrunde. |
| Auf iPhones wird der Ton als „Umgebungston“ angemeldet, wo der Browser das kann | Dann respektiert Safari den Lautlos-Schalter. Wo es nicht geht, bleibt es beim Knopf in der App. |
| **Vibration über die eingebaute Browser-Funktion** | Läuft auf Android ohne Zusatz. iPhones können das im Browser nicht, dort passiert einfach nichts und es gibt keinen Fehler. |
| **Konfetti mit einer kleinen, verbreiteten Bibliothek** (`canvas-confetti`, ca. 6 KB) | Sie zeichnet auf einer Fläche über der Seite, die keine Klicks abfängt. Bei „Bewegung reduzieren“ schaltet sie sich selbst ab, und sie räumt nach dem Ende selbst auf. Selbst bauen wäre mehr Code bei schlechterer Leistung auf schwachen Handys. |
| Konfetti wird **erst geladen, wenn gefeiert wird** | Der Start des Quiz wird nicht langsamer. |
| Farben fest aus `docs/DESIGN.md` | Grün #58CC02, Hellblau #1CB0F6, Orange #FF9600, Gold #FFD700. |
| Ein Baustein statt Code in drei Oberflächen | Gleiche Regeln überall, ein Ort für Tests, und später (PROJ-158 „Serie gerettet“) einfach wiederverwendbar. |

### E) Abhängigkeiten (Pakete)
- `canvas-confetti`: Konfetti-Effekt.
- `@types/canvas-confetti`: Typen für die Entwicklung.

### F) Tests
- **Feier-Regel:** alle vier Anlässe, Kombinationen (ein Konfetti), 4 Fragen alle richtig (keine Feier).
- **Ton-Einstellung:** Standard aus, merkt sich die Wahl, gesperrter Speicher.
- **Baustein:** spielt keinen Ton, wenn aus; ruft keine Vibration auf Geräten ohne Unterstützung auf; kein Konfetti bei „Bewegung reduzieren“.
- **Oberflächen:** Ton-Knopf vorhanden und mit Screenreader-Text in allen drei; Übungsprüfung ohne Knopf.
- **Handy-Test von Hand:** Android (Vibration, Ton), iPhone (Ton mit Lautlos-Schalter, kein Fehler ohne Vibration).

### G) Bau-Reihenfolge
1. Baustein und Feier-Regel mit Tests.
2. Einbau ins normale Quiz (meiste Nutzung), dann „Lücken schließen“, dann Blitzrunde.
3. Ton-Knopf in allen drei Kopfzeilen.

Alles ist Frontend. `/backend` entfällt für dieses Feature.

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
