# PROJ-146: Baukasten – Leiste verdeckt keine Überschrift, Gliederung zeigt ganze Kapitelnamen (Phase 6, Nachtrag)

## Status: Planned
**Created:** 2026-12-03
**Last Updated:** 2026-12-03

## Worum es geht
Zwei Reste aus Phase 6 ([docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md)), die beim Baukasten-Editor auffallen:
- **B63:** Die Block-Leiste (Name · Bearbeiten · Darunter einfügen · Duplizieren · ⋯ · Löschen) schwebt über dem gewählten Block. Steht darüber die Kapitel-Überschrift, deckt die Leiste sie ab.
- **B64:** Die Gliederung links kürzt Kapitelnamen mit „…“, schon nach wenigen Wörtern („Einstieg und …“). Man erkennt Kapitel mit ähnlichem Anfang nicht mehr auseinander.

## Entscheidungen (Nutzer, 2026-12-03)
- **E1 – B63:** Steht über dem gewählten Block eine Kapitel-Überschrift, schwebt die Leiste **unter** dem Block statt darüber. Die Überschrift bleibt sichtbar.
- **E2 – B64:** Ein Kapitelname darf in der Gliederung bis zu **zwei Zeilen** lang sein. „N Elemente“ rutscht in eine kleine Zeile darunter. Der volle Name steht zusätzlich im `title`.

## Dependencies
- Baut auf: PROJ-101 (Block-Leiste), PROJ-118 (eine Leiste für alles), PROJ-96 (Gliederung als Seitenleiste)
- Quelle der Leiste bleibt `bedien-design.ts` / `bedien-woerter.ts`. Es entstehen keine neuen Farben und keine neuen Wörter.

## User Stories
- Als **Lehrkraft** will ich beim Anklicken eines Blocks die Kapitel-Überschrift weiter lesen können, damit ich weiß, in welchem Kapitel ich bin.
- Als **Lehrkraft mit langen Kapitelnamen** will ich in der Gliederung ganze Namen sehen, damit ich Kapitel mit ähnlichem Anfang unterscheide.
- Als **Lehrkraft am Handy** will ich dasselbe, ohne dass die Gliederung unübersichtlich lang wird.

## Acceptance Criteria

### A. Leiste und Kapitel-Überschrift (B63)
- [ ] Ist der gewählte Block das **erste Element eines Kapitels** (die Kapitel-Überschrift steht direkt darüber), erscheint die Leiste unter dem Block. Die Überschrift ist nicht verdeckt.
- [ ] Bei allen anderen Blöcken bleibt die Leiste, wo sie war (über dem Block).
- [ ] Reicht der Platz unter dem Block nicht (Block ragt unten aus dem Bild), bleibt die Leiste am unteren Rand des Bildes sichtbar und deckt weiter keine Überschrift ab.
- [ ] Wird ein Block gewählt, der selbst die Kapitel-Überschrift ist (Thema), gilt die bestehende Platzierung der Element-Leiste. Es ändert sich dort nichts.
- [ ] Am Handy bleibt die Leiste unten über der Tastatur (unverändert).
- [ ] Beim Scrollen und bei Größenänderung springt die Leiste nicht zwischen oben und unten hin und her.
- [ ] Ziehgriffe, Einfügelinie und „+“ zwischen Blöcken verhalten sich unverändert.
- [ ] Im Plan ist B63 abgehakt.

### B. Gliederung zeigt ganze Namen (B64)
- [ ] Der Kapitelname bricht bei Platzmangel auf bis zu zwei Zeilen um und wird erst danach mit „…“ gekürzt.
- [ ] „N Element(e)“ steht in einer eigenen kleinen Zeile unter dem Namen und wird nie abgeschnitten.
- [ ] Der volle Name steht im `title` des Kapitel-Knopfes und im `aria-label` der Knöpfe („Kapitel „…“ aufklappen“ usw.).
- [ ] Die Menü-Unterliste „In anderes Kapitel …“ zeigt die Namen ebenfalls auf bis zu zwei Zeilen (heute `max-w-64 truncate`).
- [ ] Griff, Aufklappen, Hinweis-Marke und ⋯-Menü bleiben mindestens 44 × 44 px. Die Zeile wächst nur in der Höhe.
- [ ] Ein Name ohne Leerzeichen (z. B. sehr langes Fachwort) bricht an der Zeilenbreite um und schiebt nichts aus der Spalte.
- [ ] Block-Zeilen (Elemente) behalten ihre einzeilige Kurzfassung. Gemeint sind nur Kapitelnamen.
- [ ] Im Plan ist B64 abgehakt.

### C. Absicherung
- [ ] Ein Test für das Vorschau-Skript prüft: erstes Element nach einer Überschrift → Leiste unter dem Block; sonst darüber.
- [ ] Ein Test für die Gliederung prüft: langer Kapitelname erscheint vollständig im `title`, „N Elemente“ bleibt sichtbar.
- [ ] `bedien-design.test.tsx` bleibt grün. Nach Änderungen am Vorschau-Skript laufen `npm run schreibwerk:bauen` und `npm run aufgabenwerk:bauen`, falls die Quellen davon betroffen sind.

## Edge Cases
- Erster Block im ersten Kapitel, Deckblatt darüber: Das Deckblatt ist keine Kapitel-Überschrift, die Leiste bleibt darüber.
- Kapitel ohne Elemente: keine Block-Leiste, nichts zu tun.
- Mehrfachauswahl (PROJ-102): Gehört der erste gewählte Block zu einem Kapitelanfang, gilt dieselbe Regel für die Leiste der Auswahl.
- Kapitelname leer: bleibt „Kapitel N“.
- Sehr kurze Fenster: Die Leiste darf eine Überschrift verdecken, wenn weder oben noch unten Platz ist. Dann gewinnt die Bedienbarkeit.

## Technical Requirements
- Keine Datenbank-Änderung, keine neuen Umgebungsvariablen.
- Betroffen: `vorschau-skript.ts` (`plaziereLeiste`), `editor-gliederung.tsx`.
- Barrierefreiheit: Fokus und Tastatur unverändert, Mindestgröße 44 px auf Touch-Geräten.

## Nicht in diesem Feature
- Umbau der Gliederung (Baum, Reihenfolge, Ziehen)
- Neue Leisten-Knöpfe oder neue Wörter (bleiben in `bedien-woerter.ts`)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
