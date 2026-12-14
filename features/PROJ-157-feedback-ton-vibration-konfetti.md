# PROJ-157: Spürbares Feedback – Ton, Vibration und Konfetti

## Status: Planned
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
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
