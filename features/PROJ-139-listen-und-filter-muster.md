# PROJ-139: Ein Listen-Muster und ein Filter-Muster (Phase 6, Teil 2)

## Status: Planned
**Created:** 2026-11-30
**Last Updated:** 2026-11-30

## Worum es geht
Phase 6 aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md), Teil 2 von 6. Listen sehen im Lehrkräfte-Bereich überall anders aus: 13 Tabellen, 6 davon mit mehr als 5 Inhaltsspalten. Am Handy scrollt man fast überall seitlich, nur „Meine Materialien“ hat Karten. Vor den Einträgen stehen bis zu 6 Filter, beim Nachweis am Handy ein ganzer Bildschirm. Ob ein Filter gesetzt ist, merkt man oft erst an fehlenden Einträgen.

Dieses Feature legt **ein** Listen-Muster und **ein** Filter-Muster fest und setzt beide auf allen Listen um. Inhalte, Rechte und Daten ändern sich nicht.

**Befunde (aus dem Plan):** B18, B19, B20, B37, B38, B74 (Filter), B79, B84, B88 und der Rest von B87 („Filter groß“).

## Entscheidungen (Nutzer, 2026-11-30)
- **E1 – Umfang:** alle Listen im Bereich, auch die Verwaltung. Abwesenheiten bleiben zurückgestellt. Auswahllisten in Dialogen und Assistenten bleiben.
- **E2 – Filter öffnen:** Laptop = kleines Fenster am Knopf „Filter (n)“. Handy = Schublade von unten. Die Liste verschiebt sich dabei nie.
- **E3 – Merken:** Filter stehen überall in der Adresszeile. Zurück-Taste und Neuladen behalten sie, über das Menü beginnt die Seite ohne Filter. **Der Suchtext steht nie in der Adresse** (Namen, E-Mails).
- **E4 – Ergebnistabelle eines Nachweises:** 5 Spalten, der Rest klappt je Zeile auf. Handy: Karten.

## Dependencies
- PROJ-135 (Farbregel, höchstens zwei Pillen, Auswahl-Optik): Voraussetzung, live
- PROJ-83 (`AdminRowActions`, `AdminSegmented`), PROJ-130 (Bereichs-Umschalter, Wörterliste), PROJ-131 (Lerninhalte)
- Berührt: PROJ-39/86/134 (Nachweis-Liste), PROJ-57/61 (Nutzerliste), PROJ-63 (Lehrerzimmer), PROJ-100 (Materialien), PROJ-30 (Fokus-Protokoll)

## User Stories
- Als **Lehrkraft** will ich auf jeder Seite zuerst die Einträge sehen und nicht eine Wand aus Filtern, damit ich sofort finde, was ich suche.
- Als **Lehrkraft** will ich sehen, dass ein Filter gesetzt ist, und ihn mit einem Tipp aufheben, damit ich nicht glaube, Einträge seien weg.
- Als **Lehrkraft am Handy** will ich Karten statt einer Tabelle, damit ich Code, Status und Aktionen ohne Seitwärtsscrollen erreiche.
- Als **Lehrkraft am Laptop** will ich „Bearbeiten“ und „⋯“ immer am rechten Rand sehen.
- Als **Lehrkraft** will ich nach dem Öffnen eines Eintrags in dieselbe gefilterte Liste zurückkommen.
- Als **Lehrkraft, die Noten durchgeht**, will ich Name, Punkte und Note auf einen Blick und Details nur bei Bedarf.
- Als **Super-Admin** will ich im Änderungsprotokoll deutsche Wörter statt Rohcodes lesen.

## Acceptance Criteria

### A. Regeln in DESIGN.md
- [ ] Abschnitt **„Listen“:** Tabelle ab 1024 px (dort beginnt die Seitenleiste), darunter Karten. Höchstens 5 Inhaltsspalten; Häkchen- und Aktionsspalte zählen nicht mit. Aktionsspalte bleibt rechts stehen. Reihenfolge: was es ist, Status, Wichtigstes, Datum.
- [ ] Abschnitt **„Filter“:** Suche + höchstens **ein** Hauptfilter sichtbar, der Rest hinter „Filter (n)“. Regeln aus C und D.
- [ ] Der alte Satz zu `ws-table-sticky` ist angepasst und widerspricht der neuen Regel nicht.

### B. Listen-Muster
- [ ] Ab 1024 px: Tabelle mit höchstens 5 Inhaltsspalten (Liste unten). Bei 1280 px Fensterbreite mit offener Seitenleiste gibt es kein seitliches Scrollen.
- [ ] Bei 1024 bis 1279 px darf die Tabelle in sich scrollen. Die Aktionsspalte bleibt dabei rechts sichtbar und deckend, auch beim Überfahren und in gewählten Zeilen. Die Seite selbst scrollt nie seitlich.
- [ ] Unter 1024 px: Karten. Jede Karte zeigt Titel, Status, dieselben wichtigen Angaben mit Beschriftung und die Aktionen (44 px). Kein seitliches Scrollen bei 375 px.
- [ ] Tabelle und Karte zeigen dieselben Angaben. Nichts ist nur in einer der beiden Formen erreichbar.
- [ ] Alles, was heute in einer Spalte steht und wegfällt, ist in der Detailansicht, in der zweiten Zeile des Titels oder beim Aufklappen zu finden. Keine Angabe geht verloren.
- [ ] Sortieren und Mehrfachauswahl (Nutzer, Meldungen, Fragen) gehen auch in den Karten.
- [ ] Laden, leer und Fehler sehen in beiden Formen gleich aus (bestehende Zustände).
- [ ] Leer **wegen Filter** ist überall gleich: „Keine Einträge zu diesen Filtern“ und „Filter zurücksetzen“. Leer ohne Filter zeigt weiter die Hauptaktion.

### C. Filter-Muster
- [ ] Sichtbar: Suche (falls vorhanden), höchstens ein Hauptfilter, Knopf „Filter“. Ist mindestens einer der verdeckten Filter gesetzt, steht die Anzahl dabei: „Filter (2)“.
- [ ] Hat eine Seite insgesamt nur einen oder zwei Filter, stehen sie offen da, ohne Knopf.
- [ ] Laptop: Fenster am Knopf, Änderungen wirken sofort. Schließt mit Esc oder Klick daneben, der Fokus kehrt zum Knopf zurück.
- [ ] Handy: Schublade von unten, Änderungen wirken sofort, unten ein Knopf „n anzeigen“ (schließt) und „Zurücksetzen“.
- [ ] Unter der Leiste steht bei gesetzten Filtern: „Filter aktiv:“, je Filter eine Marke mit × und „Zurücksetzen“. Jede Marke nennt den Wert („Klasse SP10C“), das × ist 44 px groß und für Screenreader beschriftet.
- [ ] Die Marken nennen auch den Hauptfilter. Der Suchtext ist keine Marke, „Zurücksetzen“ leert ihn aber mit.
- [ ] Sortierung ist kein Filter: Sie zählt nicht mit und wird nicht zurückgesetzt. Sie steht in der Tabelle in den Überschriften, sonst im Filter-Fenster unter „Sortieren“.
- [ ] Der Bereich wird nur noch über den Umschalter oben gewählt. Eigene Bereichs-Filter auf Seiten entfallen, wenn der Umschalter vorhanden ist (**Ausnahme Lehrerzimmer**, siehe F).
- [ ] Bei 375 px Breite ist der erste Eintrag der Nachweis-Liste und des Lehrerzimmers ohne Scrollen zu sehen (667 px Höhe, kein Filter gesetzt).
- [ ] Filter stehen nie vor einer leeren Liste ohne Einträge.

### D. Merken
- [ ] Filter und Sortierung stehen auf allen Listen in der Adresszeile (nur gesetzte Werte). Zurück-Taste nach dem Öffnen eines Eintrags und Neuladen stellen sie wieder her.
- [ ] Der Suchtext steht in keiner Adresse.
- [ ] Einen Filter zu ändern legt keinen Eintrag im Browser-Verlauf an: Einmal „Zurück“ verlässt die Liste.
- [ ] Unbekannte oder veraltete Werte in der Adresse führen nicht zum Fehler: Der Filter wird ignoriert, außer der Wert war gültig und ist nur weg (z. B. alte Klasse), dann bleibt er als Marke sichtbar und aufhebbar.
- [ ] Bestehende Links mit Filtern (z. B. „Nachweis beendet, nicht freigegeben“ in „Zu erledigen“, Person im Protokoll) funktionieren weiter und zeigen ihre Filter als Marke.

### E. Spalten je Liste
Aktionen und Häkchen kommen jeweils dazu. „+“ heißt: steht als zweite Zeile in derselben Spalte.

| Liste | Heute | Neu (höchstens 5) | Verbleib des Rests |
|---|---|---|---|
| Leistungsnachweise | 7 | Titel + Klasse · Fach (bei „Alle Bereiche“ auch Bereich) · Status + Freigabe · Code · Abgaben („1 von 1 abgegeben“) · Erstellt + von wem | „Kopie von“ bleibt unter dem Titel |
| Nachweis: Ergebnisse | bis 9 | Name · Punkte + Prozent · Note · Abgegeben · Fokus (nur falls an) | aufklappen: Gruppe, Dauer, Fokus-Einzelheiten. „Zählt“ und Drucken sind Aktionen. Gruppe wechseln (nur „schreibt noch“) im Aufklappen |
| Meldungen | 1 | unverändert (Text mit ruhiger Zeile) | – |
| Meine Materialien | 5 | Titel · Werkzeug · Von · Regal · Erstellt | – |
| Regal: Moderation | 5 | unverändert | – |
| Regal: Links | 4 | unverändert | – |
| Nutzer | 7 bis 8 | Name + E-Mail und Rolle · Bereich (nur „Alle Bereiche“) · Zuletzt gelernt + Login · XP + Streak · Status | – |
| Änderungsprotokoll | 6 | Zeit · Wer · Aktion · Objekt + Art · Änderung | „Vorgang“ ist die Aktion |
| Änderungen an Inhalten: je Person | 5 | unverändert | – |
| Shop-Gegenstände | 6 | Gegenstand + Kategorie · Seltenheit · Preis · Käufe · Status | – |
| Bereiche | 3 | unverändert | – |

- [ ] Die Liste ist beim Bau Zeile für Zeile bestätigt. Abweichungen stehen mit Grund in der Spec.
- [ ] „Teilnehmer 1/1“ heißt überall „x von y abgegeben“ (B20).
- [ ] Listen ohne Tabelle (Fragen, Übungsprüfungen, Schwierig, Lehrerzimmer, Regal, Papierkorb, Notenschlüssel) behalten ihre Zeilen oder Karten. Sie übernehmen Zustände, Filter-Muster und Lage der Aktionen: **rechts**, am Handy unten in der Karte. Der Fragetext steht in voller Breite (B38).
- [ ] Tabelle „Sammel-Anlage aus CSV“ ist eine Vorschau und bleibt, scrollt aber mit stehender Namensspalte.

### F. Filter je Seite
| Seite | Suche | Hauptfilter | Hinter „Filter“ |
|---|---|---|---|
| Leistungsnachweise | Titel oder Code | Status | Schuljahr, Klasse, Fach, Nur meine |
| Lerninhalte: Fragen | Frage oder Antwort | Sichtbarkeit | – (Stufe steht am Baum, bleibt) |
| Lerninhalte: Gemeldet | – | Reiter (bleiben) | Grund steht offen |
| Lerninhalte: Schwierig | – | Ansicht (bleibt) | Zeitraum steht offen |
| Meine Materialien | Titel oder Skript | Werkzeug | Nur mit Azubi-Link, Herkunft |
| Regal | Titel oder Notiz | Fach | Werkzeug, Sortieren |
| Lehrerzimmer | Beiträge | Kategorie | Bereich, Fach, Nur offene Fragen, Meine Beiträge, Sortieren |
| Nutzer | Name oder E-Mail | Rolle | Aktivität, am Handy auch Sortieren |
| Änderungsprotokoll | – | Zeitraum | Aktion, Person (nur als Marke) |
| Änderungen an Inhalten | – | Zeitraum | Inhaltstyp, Art, Fach |
| Aufgabenanalyse | – | – | „Nur auffällige“ und Sortierung stehen offen |
| Schulrecht, Checklisten, Abwesenheiten | – | – | nicht Teil dieses Features |

- [ ] **Lehrerzimmer (Ausnahme):** Der Bereich bleibt als Filter hinter „Filter“, weil das Lehrerzimmer nicht am Umschalter hängt.
- [ ] **Vorgabe Schuljahr:** Das laufende Schuljahr bleibt voreingestellt. Es erscheint als Marke ohne mitzuzählen. × zeigt alle Schuljahre, „Zurücksetzen“ stellt die Vorgabe wieder her.

### G. Änderungsprotokoll verständlich (B79)
- [ ] „Aktion“ und „Objekt-Art“ zeigen deutsche Wörter. Der technische Name steht nur im `title`.
- [ ] Ein Test schlägt fehl, wenn die App eine Aktion schreibt, für die es keine deutsche Bezeichnung gibt. Unbekannte alte Werte zeigen „Sonstige Änderung“.

### H. Absicherung
- [ ] Gemeinsame Bausteine für Liste (Tabelle und Karte) und Filterleiste. Keine Seite baut eine eigene Filterleiste nach.
- [ ] Ein Wächter-Test schlägt fehl, wenn eine Tabelle im Bereich mehr als 5 Inhaltsspalten hat oder keine Karten-Form anbietet. Begründete Ausnahmen stehen im Test (CSV-Vorschau, Druckansichten).
- [ ] Tests für: Zählung „Filter (n)“, Marken und Zurücksetzen, Vorgabe Schuljahr, Adresse lesen und schreiben, Suchtext nie in der Adresse.
- [ ] Tastatur: Filter-Fenster, Marken, Aufklappen und Aktionen sind mit Tab erreichbar, Reihenfolge wie sichtbar. Aufklappen hat `aria-expanded`.
- [ ] Im Plan sind B18, B19, B20, B37, B38, B79, B84, B87 und B88 abgehakt, B74 im Teil „Filter“.

## Edge Cases
- **Filter blendet gewählte Zeilen aus:** Mehrfachauswahl (Nutzer, Meldungen) enthält nur sichtbare Einträge; ausgeblendete fallen aus der Auswahl, die Anzahl wird sofort angepasst.
- **Bereich oben gewechselt, Filter passt nicht mehr** (Fach des anderen Bereichs): Der Filter wird aufgehoben, ein kurzer Hinweis sagt es.
- **Fenster wird schmaler gezogen** (Tabelle → Karten): Auswahl, aufgeklappte Zeile, Filter und Seite bleiben erhalten.
- **Filter-Schublade offen, Handy wird gedreht:** Sie bleibt benutzbar, nichts geht verloren.
- **Sehr lange Titel, Namen, Klassen:** „…“ mit vollem Text im `title`; in Karten höchstens zwei Zeilen.
- **Aktionsspalte über breitem Inhalt:** nie durchsichtig, kein Text scheint durch, in Hell, Dunkel und bei gewählter Zeile.
- **Kein Recht auf irgendeine Aktion:** Die Aktionsspalte entfällt ganz (auch in der Überschrift), statt leer stehenzubleiben.
- **Ladefehler bei Filterwerten** (z. B. Fächerliste): Der Filter fehlt, die Liste lädt trotzdem.
- **Zwei Tabs mit verschiedenen Filtern:** stören sich nicht.
- **Blättern und Filter:** Jede Filteränderung springt auf Seite 1. Die Seitenzahl steht nur dort in der Adresse, wo sie es heute tut.
- **Link mit Filter, der nichts findet:** Leer wegen Filter, mit Marken und „Zurücksetzen“.
- **Ergebnisliste während des Schreibens:** Das automatische Nachladen klappt offene Zeilen nicht zu und setzt keinen Fokus zurück.
- **Ergebnisliste ausgeschlossener Teilnehmer („Zählt“ aus):** bleibt blass und ist am Handy genauso schaltbar.
- **Druck:** Druckansichten und gedruckte Seiten zeigen immer die Tabelle, ohne Filter und Aktionen.
- **Lange Auswahl im Filter** (viele Klassen oder Fächer): Das Fenster scrollt in sich und ragt nie aus dem Bildschirm.

## Technical Requirements
- Keine Datenbank-Änderung, keine neuen Rechte. Filter wirken wie heute (Server oder Browser, je Seite unverändert).
- Nur `ws-*`-Farben und `auswahl-optik.ts`; höchstens zwei Pillen je Zeile oder Karte. Marken sind keine Pillen im Sinn dieser Regel.
- `src/components/ui` und die Schülerseite bleiben unberührt.
- WCAG AA, Bedienflächen 44 px, Animationen höchstens 200 ms.
- Karten und Tabelle dürfen Screenreadern nicht doppelt vorgelesen werden.

## Nicht in diesem Feature
- Neue Filter oder Sortierungen, Klasse in der Nutzerliste (B78, Phase 5)
- Abwesenheiten (zurückgestellt), Schulrecht-Suche, Auswahllisten in Dialogen und Assistenten
- Zweiter Papierkorb im Lehrerzimmer (Rest von B74, Phase 3)
- Tempo beim Laden (Teil 6), Vorschau im Regal (Teil 4), Schnellsuche über Inhalte (Teil 3)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
