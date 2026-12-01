# PROJ-139: Ein Listen-Muster und ein Filter-Muster (Phase 6, Teil 2)

## Status: Deployed
**Created:** 2026-11-30
**Last Updated:** 2026-12-01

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
- [ ] Am Laptop stehen bis zu zwei Filter offen da, ohne Knopf. Am Handy steht immer nur der Hauptfilter offen (A2).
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
- [ ] Der Suchtext steht in keiner Adresse. „Zurück“ und Neuladen stellen ihn trotzdem wieder her (A3). Alte Links mit `?q=` gelten weiter, der Text verschwindet danach aus der Adresse.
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
| Regal | Titel oder Notiz | Fach | Laptop: Sortieren (Werkzeug steht offen). Handy: Werkzeug, Sortieren |
| Lehrerzimmer | Beiträge | Kategorie | Bereich, Fach, Nur offene Fragen, Meine Beiträge, Sortieren |
| Nutzer | Name oder E-Mail | Rolle | Laptop: – (Aktivität steht offen). Handy: Aktivität, Sortieren |
| Änderungsprotokoll | – | Zeitraum | Laptop: – (Aktion steht offen). Handy: Aktion. Person nur als Marke |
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
**Stand:** 2026-11-30, freigegeben mit dem Start von `/frontend`. Fast reine Oberfläche: keine Datenbank, keine neuen Schnittstellen, keine neuen Pakete. Die einzige Berührung der Server-Seite ist die Wörterliste des Protokolls (A6).

### Befunde aus dem Code, die die Spec berühren
| Befund | Folge |
|---|---|
| Lerninhalte und Lehrerzimmer schreiben den Suchtext heute in die Adresse (`?q=`) | widerspricht E3, wird umgebaut (A3) |
| Nutzer hat nur 2 Filter: Abschnitt C sagt „offen“, Tabelle F „hinter Filter“ | Widerspruch, entschieden in A2 |
| Der Merker „zurück zur Liste“ bei den Nachweisen verliert „Nur meine“ und Bereich | wird mit behoben (A4) |
| Nachweise und Lehrerzimmer fragen bei jeder Filteränderung den Server neu an, Nutzer nicht | alle nehmen den Weg der Nutzerliste |
| „Meine Materialien“ baut Tabelle **und** Karten gleichzeitig und blendet eine aus | wird auf „nur eine Form“ umgestellt (A1) |
| Der Bereichs-Umschalter lädt die Seite neu und räumt nur bei Lerninhalten die alten Filter weg | Regel für alle Seiten (A5) |
| Im Protokoll fehlen viele Wörter, und einige Aktionsnamen entstehen erst zur Laufzeit (Papierkorb, Wiederherstellen) | eine Suche im Quelltext fände sie nicht (A6) |

### Entscheidungen
- **A1 – Nur eine Form wird gebaut.** Die Seite entscheidet anhand der Fensterbreite (1024 px), ob sie Tabelle oder Karten zeigt. *Warum:* Nichts wird doppelt vorgelesen, Häkchen gibt es nur einmal, große Listen bleiben flott. Auswahl, Aufgeklapptes und Filter gehören der Seite, nicht der Form, und bleiben deshalb beim Schmalerziehen erhalten. Beim Drucken wird immer die Tabelle gezeigt.
- **A2 – Wie viele Filter sichtbar sind** (ersetzt Punkt 2 in Abschnitt C): Am Laptop stehen **bis zu zwei** Filter offen, ab drei nur der Hauptfilter und „Filter (n)“. Am Handy steht immer nur der Hauptfilter offen, der Rest liegt in der Schublade. Damit hat die Nutzerliste am Laptop keinen Filter-Knopf.
- **A3 – Suchtext im Verlaufseintrag statt in der Adresse.** Der Browser hebt zu jedem Verlaufseintrag eine unsichtbare Notiz auf. Dort liegt der Suchtext. *Wirkung:* „Zurück“ und Neuladen bringen ihn wieder, über das Menü ist er weg, in Link, Lesezeichen und Server-Protokoll taucht er nicht auf. Alte Links mit `?q=` (z. B. aus „Mein Konto“) gelten weiter: Der Text wird übernommen und aus der Adresse entfernt.
- **A4 – Ein Merker für „Zurück zur Liste“.** Der heutige Merker der Nachweise wird allgemein (nur im Browser-Tab, nur bekannte Filter, nie der Suchtext). Er gilt für Listen mit Detailseite: Nachweise, Nutzer, Lehrerzimmer.
- **A5 – Bereich gewechselt:** Der Umschalter entfernt Fach, Thema und Klasse aus der Adresse jeder Seite, bevor neu geladen wird. Waren welche gesetzt, sagt danach ein kurzer Hinweis „Filter für Fach und Klasse aufgehoben“. Filter, die in jedem Bereich gelten (Status, Schuljahr), bleiben.
- **A6 – Protokoll-Wörter an einer Stelle.** Eine gemeinsame Wörterliste für Aktionen und Objekt-Arten. Der Schreibweg des Protokolls nimmt nur noch Aktionen an, die darin stehen: Fehlt eine, schlägt schon der Build fehl. Zusammengesetzte Namen werden vorher als feste Paare aufgeschrieben. Aktionen, die die Datenbank selbst schreibt, prüft ein Test gegen die Migrationen. Am Inhalt des Protokolls ändert sich nichts.

### Aufbau
```
Listen-Seite
+-- Seitenkopf (unverändert)
+-- Filterleiste (NEU, gemeinsam)
|   +-- Suche
|   +-- Hauptfilter (Segment bis 4 Werte, sonst Dropdown)
|   +-- 2. Filter (nur Laptop, nur wenn es genau zwei gibt)
|   +-- „Filter (n)“
|   |   +-- Laptop: Fenster am Knopf
|   |   +-- Handy: Schublade von unten („n anzeigen“, „Zurücksetzen“)
|   +-- Zeile „Filter aktiv:“ mit Marken × und „Zurücksetzen“
+-- Auswahl-Leiste (nur bei Mehrfachauswahl, unverändert)
+-- Liste (NEU, gemeinsam)
    +-- Tabelle (ab 1024 px): Häkchen · bis 5 Spalten · Aktionen (rechts fest)
    |   +-- aufgeklappte Zeile (nur Ergebnisse)
    +-- Karten (darunter): Titel · Status · Angaben mit Beschriftung · Aktionen
    +-- Laden · Leer · Leer wegen Filter · Fehler
```
**Wie eine Seite die Liste benutzt:** Sie beschreibt ihre Spalten **einmal** (Überschrift, Inhalt, Rolle: Titel, Status, Angabe). Tabelle und Karte entstehen aus derselben Beschreibung. So kann nichts nur in einer Form fehlen, und der Wächter-Test zählt die Spalten an der Beschreibung.

**Wie eine Seite die Filter benutzt:** Sie beschreibt je Filter Name, Werte, Vorgabe und Kürzel in der Adresse. Zählung, Marken, Zurücksetzen und Adresse entstehen daraus. Was gefiltert wird, bleibt bei der Seite.

### Daten
Nichts Neues in der Datenbank. Im Browser:
- **Adresse:** gesetzte Filter und Sortierung. Bestehende Kürzel (`sj`, `klasse`, `status` …) bleiben, alte Links gelten weiter.
- **Verlaufseintrag:** Suchtext
- **Tab-Speicher:** Merker „zurück zur Liste“ und der einmalige Hinweis nach einem Bereichswechsel

### Vorgabe und Marken
| Fall | Zählt in „Filter (n)“ | Marke | Zurücksetzen |
|---|---|---|---|
| Vorgabe (laufendes Schuljahr) | nein | ja | bleibt |
| Schuljahr anders oder „alle“ | ja | ja („Alle Schuljahre“) | zurück auf Vorgabe |
| Hauptfilter gesetzt | nein (er ist ja sichtbar) | ja | aufgehoben |
| Verdeckter Filter gesetzt | ja | ja | aufgehoben |
| Person im Protokoll (aus Link) | ja | ja | aufgehoben |
| Sortierung, Suche | nein | nein | Suche wird geleert |

### Was je Seite gemacht wird
| Seite | Liste | Filter |
|---|---|---|
| Leistungsnachweise, Nutzer, Protokoll | neue Liste | neue Leiste |
| Nachweis-Ergebnisse, Shop, Bereiche, Regal-Moderation, Links | neue Liste | – |
| Meldungen, Änderungen an Inhalten | neue Liste | neue Leiste |
| Meine Materialien | neue Liste (Doppelbau fällt weg) | neue Leiste |
| Regal, Lehrerzimmer, Fragen | Zeilen und Karten bleiben | neue Leiste |
| Übungsprüfungen, Schwierig, Papierkorb, Notenschlüssel | nur Lage der Aktionen und Zustände | – |
| CSV-Vorschau, Druckansichten | Ausnahme | – |

- **Regal:** Die Reihe der Fach-Knöpfe wird ein Dropdown (mehr als 4 Werte), Werkzeug steht am Laptop daneben.
- **Lehrerzimmer:** Kategorie wird ein Segment (4 Werte).
- **Nachweis-Ergebnisse:** Die Tabelle zieht aus der 914 Zeilen langen Seite in einen eigenen Baustein um. Aufgeklappt wird je Person; das automatische Nachladen ändert daran nichts.

### Absicherung
- **Wächter-Test:** Tabellen im Bereich gibt es nur noch über die gemeinsame Liste (Ausnahmen mit Grund), höchstens 5 Inhaltsspalten, und keine Datei baut eine eigene Filterleiste aus Suche und Dropdowns nach.
- **Verhaltenstests** für beide Bausteine (Zählung, Marken, Vorgabe, Adresse, Verlauf, Tastatur, Wechsel der Form).
- **Bestehende Tests** laufen weiter; die Testumgebung kennt die Breite „Laptop“ und „Handy“ schon.
- **Vorschaubild** nach Schritt 1 (Nachweis-Liste, Laptop und Handy, Hell und Dunkel) zur Freigabe.

### Bauschritte (je ein Commit)
1. Regeln in DESIGN.md, beide Bausteine, **Nachweis-Liste** als Muster. Vorschaubild zur Freigabe.
2. Nachweis-Ergebnisse, Nutzer, Protokoll mit Wörterliste, Bereichswechsel (A5), Merker (A4)
3. Meldungen, Änderungen, Materialien, Moderation, Links, Shop, Bereiche, CSV-Vorschau
4. Filterleiste bei Lerninhalten, Regal und Lehrerzimmer (A3), Zeilenlisten angleichen, Wächter-Test, Plan abhaken

### Risiken
- **Breite:** rund 16 Seiten. Gegenmittel: Muster erst an einer Seite freigeben lassen, dann übertragen.
- **Verlaufseintrag (A3):** Next.js verwaltet ihn selbst. Wird in Schritt 1 an der Nachweis-Liste bewiesen. Klappt es nicht zuverlässig, bleibt der Suchtext nur auf der Seite (wie heute bei den Nachweisen) und geht beim Zurückkommen verloren.
- **Feste Aktionsspalte** über dem Scroll-Schatten: nur im Browser endgültig zu beurteilen.
- **Nutzerliste:** Sammelaktionen und Sortieren hängen an der Tabelle. Sie kommt erst nach der Freigabe des Musters dran.

### Warum so
- **Eigene kleine Bausteine statt Tabellen-Paket:** Sortieren und Blättern gibt es schon je Seite, ein Paket brächte viel Größe und ein zweites Muster.
- **Beschreibung statt Nachbau:** Regeln stehen an einer Stelle, spätere Seiten bekommen sie geschenkt.
- **Keine Änderung an `src/components/ui`:** Fenster, Schublade, Tabelle, Segment und Dropdown sind vorhanden. Die Schülerseite bleibt unberührt.

### Pakete
Keine.

## Umsetzung (Frontend)

### Schritt 1 – gebaut am 2026-11-30, Vorschaubild zur Freigabe
- **Bausteine** in `src/components/admin/liste`: `AdminList` (Tabelle oder Karten aus einer Spalten-Beschreibung, feste Aktionsspalte, Häkchenspalte und Aufklappen für die Schritte 2 und 3 schon enthalten), `AdminFilterEmpty`, `AdminFilterBar`. Dazu `use-list-filters.ts` (Adresse, Suchtext), `use-list-form.ts` (Laptop oder schmal, Druck) und die reine Logik `list-filters.ts`.
- **Nachweis-Liste** als Muster: Titel (Klasse · Fach, bei „Alle Bereiche“ auch Bereich), Status, Code, „x von y abgegeben“, Erstellt mit Name. Ohne Teilnehmer: „noch niemand dabei“. `assessment-filter-bar.tsx` entfällt, die Filter stehen als Beschreibung in `assessment-filter.ts`. Alte Links gelten weiter, auch die Klasse ohne Präfix.
- **Filteränderungen fragen den Server nicht mehr an** (vorher je Änderung eine Navigation).
- **Merker „zurück zur Liste“** kennt jetzt „Nur meine“ und Bereich (Teil von A4).
- **Segment oder Dropdown:** Bis 4 Werte ein Segment, wenn alle zusammen höchstens 24 Zeichen haben, sonst Dropdown. Grund: Im 320 px breiten Fenster wäre das Segment abgeschnitten.
- **A3 (Suchtext im Verlaufseintrag):** Im Quelltext der eingesetzten Next-Version nachgelesen (eigene Felder bleiben bei Laden und Zurück erhalten, bei einer neuen Seite nicht) und in Tests mit nachgebautem Next-Verhalten geprüft. **Nicht** in der echten App gesehen (kein Server auf diesem Rechner): nach dem Deploy als Erstes prüfen. Bekannte Lücke: Klickt man im Menü auf dieselbe, ungefilterte Seite, bleibt der Suchtext stehen.
- **Fund am Vorschaubild, behoben:** „Kopie von …“ drückte die Tabelle bei 1280 px über den Rand. Lange Zusätze in Zellen deshalb nie mit `truncate` (das hält die volle Breite), sondern mit `line-clamp`.
- **DESIGN.md:** Abschnitte „Listen“ und „Filter“, Satz zu `ws-table-sticky` angepasst.
- **Vorschau:** `docs/vorschau/proj139-listen.png` (echte Bausteine, Beispieldaten; Kopfzeile und Menü fehlen, das Fenster ist von Hand platziert). Bei 375 × 667 sind Titel, Status und Code der ersten Karte ohne Scrollen zu sehen.
- **Geprüft:** 390 Testdateien, 5248 Tests grün, Build erfolgreich, ESLint 0 Fehler.

### Schritt 2 – gebaut am 2026-11-30
- **Nachweis-Ergebnisse** (`assessment-results-list.tsx`): Name, Punkte + Prozent, Note, Abgegeben, Fokus (nur falls an). In der Aktionsspalte stehen „Zählt“, „Details“ und Drucken. „Details“ klappt je Person Gruppe, Dauer und Fokus-Einzelheiten auf, mehrere Personen gleichzeitig. Der eigene Knopf in der Fokus-Zelle entfällt. „Automatisch abgegeben (Fokus-Grenze)“ ist jetzt Text, damit es höchstens zwei Pillen sind.
- **Nutzerliste:** neue Liste und Filterleiste, Rolle jetzt auch in der Adresse (`rolle`). Die Rolle steht als Textzeile unter dem Namen, nicht mehr als Pille. Am Handy gibt es „Alle auswählen“ über den Karten. **Geändert gegenüber PROJ-61:** Was ein Filter ausblendet, fällt aus der Auswahl und kommt nicht zurück (Edge Case der Spec).
- **Änderungsprotokoll:** neue Liste und Filterleiste (`zeitraum`, `aktion`, `person`, `wer`). „Letzte 30 Tage“ ist als Marke sichtbar. Der Klick auf einen Namen setzt eine Marke „Nur von …“, in der Adresse steht nur die Kennung. „Zurücknehmen“ steht in der Aktionsspalte. Automatische Einträge zeigen jetzt „System“ statt „Gelöschtes Konto“.
- **Wörterliste (A6):** `src/lib/audit-words.ts`. Der Typ von `AuditEntry` lässt nur Wörter aus der Liste zu, `audit-words.test.ts` prüft die Migrationen. Die Codes in der Produktion wurden lesend abgeglichen; nur `user.promote` gibt es dort noch ohne Schreibstelle und ist als Altwort aufgenommen. Die Nutzer-Detailseite behält ihre kurzen Wörter und zeigt Unbekanntes nicht mehr als Rohcode.
- **Bereich gewechselt (A5):** Der Umschalter entfernt `fach`, `thema` und `klasse` aus Adresse und Merker, das Lehrerzimmer ist ausgenommen. Der Hinweis kommt aus dem Rahmen (am Handy ist der Umschalter nicht eingebaut). Er erscheint auch, wenn bei „Lerninhalte“ nur im Baum ein Fach gewählt war.
- **Merker (A4):** `src/lib/list-memory.ts` für Nachweise und Nutzer, ersetzt `assessment-list-memory`. Das Lehrerzimmer folgt in Schritt 4 zusammen mit seiner Filterleiste.
- **Bausteine ergänzt:** Filter, die nur als Marke erscheinen (`markOnly`); Sortierung schreibt über denselben Weg in die Adresse wie die Filter; eine Spaltenüberschrift kann mehrere Sortierungen tragen.
- **Gemessen** (statisch gerendert, Beispieldaten): Alle drei Tabellen bei 928 px Inhaltsbreite (1280 px mit Seitenleiste) ohne seitliches Scrollen, Karten bei 375 px ohne Überlauf. Bilder: `docs/vorschau/proj139-schritt2-laptop.png` und `…-handy.png` (ohne Menü und Kopfzeile).
- **Geprüft:** 393 Testdateien, 5296 Tests grün, Build erfolgreich. ESLint: 1 Fehler in `shop-items/[id]/route.test.ts`, einer von diesem Schritt nicht geänderten Datei. **Nicht** in der echten App gesehen.

### Schritt 3 – gebaut am 2026-12-01
- **Neue Liste:** Meldungen, Änderungen je Person, Meine Materialien, Regal-Moderation, Links für Azubis, Shop-Gegenstände, Bereiche. Damit baut „Meine Materialien“ nicht mehr Tabelle und Karten gleichzeitig; Karten gibt es jetzt unter 1024 px (vorher unter 768 px). Spalten wie in Abschnitt E.
- **Meldungen:** Der Grund steht offen und in der Adresse (`grund`). Am Handy gibt es „Alle auswählen“ über den Karten. Leer wegen Filter: „Filter zurücksetzen“ hebt den Grund auf; ist nur im Baum etwas gewählt, zeigt der Knopf alle Meldungen. Beides läuft nie in einem Klick, weil sich die zwei Adress-Änderungen sonst überschreiben.
- **Änderungen an Inhalten:** eine Filterleiste (`tage`, `inhalt`, `art`, `fach`). Ohne geöffnete Person steht nur der Zeitraum da, weil die drei anderen nur auf die Änderungen einer Person wirken. „Filter zurücksetzen“ in der leeren Personenliste lässt Zeitraum und Person stehen. Ein anderer Zeitraum schließt die Person wie bisher.
- **Meine Materialien:** `werkzeug`, `link=an`, `herkunft` in der Adresse. Der Reiterwechsel behält sie. **Für Schritt 4:** Das Regal liegt auf derselben Seite und braucht eigene Kürzel. Kommt man mit Suchtext zurück, steht rund 0,3 s lang die ungesuchte Liste da.
- **Shop:** Die Kategorie steht unter dem Namen, neben dem Schalter steht „Aktiv“ oder „Inaktiv“. Die Bearbeiten-Knöpfe in Shop und Bereichen sind 44 px groß und beschriftet.
- **Sammel-Anlage:** Die Vorschau bleibt eine Tabelle. Die Zeilennummer steht jetzt unter dem Namen, damit die Namensspalte vorn steht und beim Scrollen stehen bleibt. Die Ergebnisliste „Angelegte Konten“ nutzt die neue Liste.
- **Baustein ergänzt:** `useListFilters(defs, { search: false })` für Listen ohne Suchfeld. Sonst hätte „Gemeldet“ dem Reiter „Fragen“ das `?q=` aus der Adresse genommen.
- **Gemessen** (statisch gerendert, Beispieldaten): alle 7 Tabellen bei 928 px ohne seitliches Scrollen, Karten bei Handybreite ohne Überlauf. Die CSV-Tabellen wurden nicht gemessen. Bilder: `docs/vorschau/proj139-schritt3-laptop.png` und `…-handy.png` (ohne Menü und Kopfzeile; das Handybild endet vor Shop und Bereichen).
- **Geprüft:** 394 Testdateien, 5305 Tests grün (nach der letzten Spaltenbreite die 104 Dateien des Bereichs erneut), Build erfolgreich. ESLint: nur der alte Fehler in `shop-items/[id]/route.test.ts`. **Nicht** in der echten App gesehen.

### Schritt 4 – gebaut am 2026-12-01 (letzter Bauschritt)
- **Lerninhalte, Fragen:** Filterleiste mit Sichtbarkeit (`sichtbarkeit`). Suche und Filter gehören jetzt der Seite und bleiben bei einer Auswahl im Baum erhalten; der Suchtext zieht in den neuen Verlaufseintrag mit um. „Im Thema zeigen“ und „Fragen hinzufügen“ springen ohne Suche und Filter ins Thema, sonst wären die Fragen dort nicht zu sehen. Vor einer leeren Auswahl steht nur die Suche (sie geht über alle Fächer).
- **Regal:** Fach und Werkzeug als Auswahl, Sortieren im Fenster. Eigene Kürzel (`regal-fach`, `regal-werkzeug`, `regal-sort`), weil „Meine Materialien“ auf derselben Seite liegt und das Regal nicht am Bereichs-Umschalter hängt.
- **Lehrerzimmer:** Kategorie als Segment, der Rest hinter „Filter (n)“. Die alten Kürzel gelten weiter, `?q=` wird übernommen und entfernt. Ein anderer Bereich hebt ein fremdes Fach auf. Merker „Zurück“ (A4) für die Zurück-Links, „Abbrechen“ beim neuen Beitrag und nach dem Löschen.
- **Schwierig und Aufgabenanalyse:** bleiben offen wie bisher, stehen jetzt in der Adresse (`ansicht`, `zeitraum`, `auffaellig`, `analyse`) und zeigen „leer wegen Filter“ einheitlich. Markierte Fragen, die Baum oder Zeitraum ausblendet, fallen aus der Auswahl. Vorher zählten sie weiter mit, und „In neuen Nachweis“ konnte dann abstürzen.
- **Zeilenlisten:** Fragetext in voller Breite (B38), Aktionen darunter rechts (B37). Ebenso rechts: Schwierig, Papierkorb, Forum-Meldungen, Aufgabenanalyse, Notenschlüssel, Übungsprüfungen (dort jetzt 44 px, Aufklappen mit `aria-expanded`).
- **Bausteine ergänzt:** `searchTerm` (Suchtext nach der Tipp-Pause, `null` = noch nicht bekannt). Damit lädt eine Liste beim Zurückkommen sofort gesucht; das Flackern in „Meine Materialien“ aus Schritt 3 ist weg. Eine Liste ohne Suchfeld (`search: false`) löscht einen gemerkten Suchtext nicht mehr. Die Filterleiste bricht um, statt das Suchfeld zu zerdrücken.
- **Wächter-Test** `liste-waechter.test.ts`: Tabellen nur über `AdminList`, höchstens 5 Spalten, keine nachgebaute Filterleiste, kein Suchtext in der Adresse; Ausnahmen mit Grund, veraltete Ausnahmen schlagen fehl. Am alten Stand von Regal, Lehrerzimmer und Fragen schlägt die Filterleisten-Regel an. `AdminList` bricht außerhalb der Produktion bei mehr als 5 Spalten ab.
- **Fund am Messbild, behoben:** Im Regal ragten die zwei Knöpfe je Karte bei drei Spalten über den Rand (gab es schon vorher).
- **Abweichung:** „Sichtbarkeit“ ist jetzt ein Dropdown statt eines Segments (zu lange Wörter, Regel aus Schritt 1). Die Ansicht „Regal / Moderation“ bleibt, wie sie ist.
- **Gemessen** (statisch gerendert, Beispieldaten): Lehrerzimmer, Fragen, Schwierig und Regal ohne seitlichen Überlauf bei 375 px sowie am Laptop mit 928 px (Fragen und Schwierig mit 560 px neben dem Baum). Lehrerzimmer bei 375 px ohne Filter: erster Beitrag endet bei 574 px, mit 56 px Kopfzeile also rund 630 px von 667. Bilder: `docs/vorschau/proj139-schritt4-laptop.png` und `…-handy.png`. Nicht gemessen: Papierkorb, Forum-Meldungen, Aufgabenanalyse, Notenschlüssel, Übungsprüfungen, 1024 bis 1279 px.
- **Geprüft:** 395 Testdateien, 5327 Tests grün, Build erfolgreich. ESLint: nur der alte Fehler in `shop-items/[id]/route.test.ts`. **Nicht** in der echten App gesehen; nach dem Deploy zuerst Suchtext und „Zurück“ prüfen (A3).
- **Plan:** B18, B19, B20, B37, B38, B79, B84, B87, B88 abgehakt, B74 im Teil „Filter“.

## QA Test Results

**Tested:** 2026-12-01
**Tester:** QA Engineer (AI)
**Geprüfter Stand:** df989cc (Schritte 1 bis 4, noch nicht live)
**Weg:** Code-Prüfung der Bausteine und jeder umgestellten Seite gegen den alten Stand (Testdateien nur in Stichproben), Tests, Build, gezielte Wegwerf-Tests für Verdachtsfälle, statische Messung der echten Bausteine in Chromium (Beispieldaten mit sehr langen Namen, 1280/1024/1000/375 px). **Kein Dev-Server und keine E2E-Tests** (der Rechner stürzt dabei ab). Firefox, Safari und die echte App mit Anmeldung sind **nicht** geprüft.

### Automatische Prüfungen
- [x] Vitest: 395 Dateien, 5327 Tests grün
- [x] TypeScript: keine Fehler. ESLint (geänderte Ordner): 0 Fehler, 32 Warnungen
- [x] `npm run build` erfolgreich
- Keine neuen Dauer-Tests: Die Verhaltenstests decken die Bausteine ab. Tests zu den Fehlern unten gehören zur Behebung, sonst wäre die Suite rot. Keine neuen E2E-Tests, weil sie hier nicht laufen können.

### Acceptance Criteria Status: 35 von 39 erfüllt, 4 teilweise oder nicht

#### A. Regeln in DESIGN.md
- [x] Alle 3 erfüllt („Listen“, „Filter“, Satz zu `ws-table-sticky`)

#### B. Listen-Muster (7 von 8)
- [x] Höchstens 5 Spalten; bei 928 px Inhaltsbreite (1280 px mit Seitenleiste) ohne seitliches Scrollen. Nachgemessen: Nutzer, Protokoll, Nachweise, Ergebnisse
- [x] 1024 px mit Seitenleiste (672 px Inhalt): Tabelle scrollt in sich (31 bis 215 px). Aktionsspalte steht bündig rechts, Deckkraft 1, deckend in Hell und Dunkel, gewählt und überfahren
- [x] Karten bei 375 und 1000 px ohne Überlauf; gleiche Angaben wie die Tabelle
- [x] Keine Angabe verloren (jede Seite gegen den alten Stand verglichen)
- [x] Sortieren und Mehrfachauswahl auch in Karten
- [x] Laden, leer, Fehler
- [ ] **Leer wegen Filter überall gleich:** nicht bei „Änderungen je Person“ (BUG-6)

#### C. Filter-Muster (9 von 10)
- [x] Hauptfilter, „Filter (n)“, zwei offene Filter am Laptop, Fenster mit Esc und Fokus, Marken, Sortierung, Bereich nur oben, nie vor leerer Liste
- [ ] **„n anzeigen“:** falsche Zahl bei „Änderungen an Inhalten“ mit geöffneter Person (BUG-5)
- [x] Erster Eintrag bei 375 × 667: Die erste Nachweis-Karte beginnt bei rund 490 px. Titel und Status sind zu sehen, der Code bei kurzem Titel. Bei zweizeiligem Titel plus „Kopie von“ liegt er knapp darunter (685 px)

#### D. Merken (3 von 5)
- [ ] **Neuladen stellt alles wieder her:** nicht, wenn die Filter in einem Reiter liegen, der nicht in der Adresse steht (BUG-4)
- [x] Suchtext in keiner Adresse; „Zurück“ und `?q=` im Code und gegen Next 16.4.6 nachvollzogen. Laut Quelltext bleibt das eigene Feld beim Laden und bei „Zurück“ erhalten. **Im Browser noch nicht gesehen**
- [x] Kein Eintrag im Verlauf
- [ ] **Unbekannte Werte führen nicht zum Fehler:** verletzt (BUG-2)
- [x] Bestehende Links („Nicht freigegeben“, Person im Protokoll, „Mein Konto“) gelten weiter

#### E, F, G: Spalten, Filter je Seite, Protokoll
- [x] Alle erfüllt (4 + 2 + 2). Die Wörterliste ist vollständig, Schreibweg per Typ und Migrationstest gesichert

#### H. Absicherung
- [x] Alle 5 erfüllt. Randfall: Fokus nach der letzten Marke (BUG-7)

### Edge Cases
- [ ] Filter blendet gewählte Zeilen aus: Nutzer ja, Meldungen und Fragen nicht immer (BUG-1)
- [x] Bereich gewechselt: Filter weg, Hinweis einmal (aber BUG-8)
- [x] (Code, Tests, Messung; Drehen nur im Code) Schmaler ziehen, Drehen, lange Texte, kein Recht auf Aktionen, zwei Tabs, Seite 1 nach Filter, Link ohne Treffer, „Zählt“ aus, Druck (Tabelle, Aktionsspalte entfällt), lange Auswahl
- [x] Nachladen während des Schreibens klappt nichts zu
- [x] Ladefehler bei Filterwerten: Liste lädt. Ausnahme: Scheitert die Fächerliste bei „Änderungen an Inhalten“, wirkt ein `fach` aus der Adresse ohne Marke (in BUG-2)

### Security Audit Results
- [x] Keine neue Schnittstelle, kein neues Recht. Rechteprüfung in Protokoll, Meldungen, Materialien unverändert auf dem Server
- [x] Namen und Suchtext nicht in Adresse oder Merker; der Merker lässt beim Schreiben und Lesen nur bekannte Kürzel zu
- [x] Werte aus der Adresse landen nur als Text im Bild (React maskiert) und werden vom Server geprüft (400 statt Datenleck). Kein XSS-Weg gefunden
- [x] Personen-Filter im Protokoll: nur Kennung in der Adresse, Bereichsgrenze gilt weiter
- Hinweis, kein Fehler: Bei Fragen, Materialien, Regal und Lehrerzimmer steht der Suchtext weiter in der internen Anfrage (`/api/…?q=`) und damit im Server-Protokoll, wie vorher. A3 sagt „im Server-Protokoll nicht“; das stimmt für die Seitenadresse. Die Nutzerliste (Namen, E-Mails) sucht nur im Browser

### Bugs Found

#### BUG-1: Auswahl enthält Zeilen, die nicht mehr zu sehen sind (Fragen, Meldungen)
- **Severity:** Medium (bestand schon vorher, widerspricht aber dem Edge Case; per Test bestätigt)
- **Steps:** Lerninhalte › Fragen, Sichtbarkeit „Für Azubis sichtbar“, „Alle angezeigten auswählen“, bei einer Frage den Schalter ausschalten. Die Frage verschwindet, oben steht weiter „2 ausgewählt“. „Löschen“ legt auch die unsichtbare Frage in den Papierkorb.
- **Ebenso:** Gemeldet › zwei Zeilen wählen, eine über „Prüfen“ abschließen: weiter „2 ausgewählt“. Folgenlos, weil der Server nur offene Meldungen schließt; nur die Zahl ist falsch.
- **Expected:** Nach jedem Nachladen bleibt nur ausgewählt, was zu sehen ist (wie bei Nutzer und Schwierig)
- **Ort:** `content-question-panel.tsx` (`loadFirst`), `question-reports-inbox.tsx` (`load`)
- **Priority:** Vor dem Deploy empfohlen

#### BUG-2: Ungültiger Filterwert in der Adresse führt zu einem Fehler
- **Severity:** Medium (Sackgasse, aber nur bei geänderten oder veralteten Links)
- **Steps:** `/admin/werkzeugkiste?tab=materialien&werkzeug=quatsch` öffnen. Der Server antwortet 400. Die Seite zeigt nur „Erneut versuchen“, ohne Filterleiste: Der Filter lässt sich nicht aufheben.
- **Ebenso (Low):** Protokoll › Inhalte: `?inhalt=toString` und `?art=constructor` gelten als bekannt (`in` statt eigener Schlüssel), `?fach=quatsch` wird ungeprüft gesendet, jeweils Fehlermeldung. Beim `fach` ohne geladene Fächerliste fehlt auch die Marke. `?wer=` und `?person=` nehmen 36 Striche an.
- **Expected:** Unbekanntes wird ignoriert (Kriterium D4)
- **Ort:** `meine-materialien.tsx` (`FILTER.werkzeug` ohne `parse`), `content-changes-panel.tsx`, `audit-log/page.tsx` (`asId`)
- **Priority:** Vor dem Deploy empfohlen

#### BUG-3: „Zurück zur Liste“ greift am Laptop kaum
- **Severity:** Medium (Umweg: Zurück-Taste des Browsers)
- **Steps:** Laptop, Nachweise filtern, Nachweis öffnen, oben in den Brotkrumen „Leistungsnachweise“ anklicken. Die Liste ist ungefiltert, und der Merker ist gelöscht. Der Zurück-Link mit Merker ist nur unter 1024 px sichtbar. Im Lehrerzimmer hat ein geöffneter Beitrag gar keinen Zurück-Link mit Merker; er steht nur bei „Beitrag nicht gefunden“, „Abbrechen“ und nach dem Löschen.
- **Expected:** A4 gilt für Nachweise, Nutzer und Lehrerzimmer. Vorschlag: Das Brotkrumen-Glied der Liste nutzt auf Detailseiten den Merker. Bei Nutzern gibt es den Link auch am Laptop.
- **Priority:** Nächster Schritt oder bewusst so lassen (Entscheidung)

#### BUG-4: Reiter ohne Adresse verlieren beim Neuladen ihre Filteransicht
- **Severity:** Low (Reiter bestanden schon vorher so)
- **Steps:** Protokoll › „Inhalte & Personen“ › Letzte 7 Tage › neu laden. Es öffnet sich „Verwaltung“, `?tage=7` steht noch in der Adresse. Ebenso Nachweis › „Fragenanalyse“ (`auffaellig`, `analyse`).
- **Priority:** Nächster Schritt

#### BUG-5: Schublade bei „Änderungen an Inhalten“ zählt Personen statt Änderungen
- **Severity:** Low
- **Steps:** Handy, Person öffnen, „Filter“, Inhaltstyp wählen. Der Knopf „n anzeigen“ und die Ansage nennen die Zahl der Personen, obwohl die Filter auf die Änderungen einer Person wirken.
- **Priority:** Nächster Schritt

#### BUG-6: „Änderungen je Person“ zeigt bei gesetztem Zeitraum nicht den einheitlichen Leerzustand
- **Severity:** Low
- **Steps:** Protokoll › Inhalte, „Letzte 7 Tage“ ohne Treffer: „Keine Änderungen“ statt „Keine Einträge zu diesen Filtern“ mit „Filter zurücksetzen“
- **Priority:** Nächster Schritt

#### BUG-7: Nach dem × der letzten Marke geht der Tastatur-Fokus verloren
- **Severity:** Low (per Test bestätigt: Fokus auf `BODY`)
- **Steps:** Nur ein Filter gesetzt, per Tastatur × oder „Zurücksetzen“. Die Zeile mit den Marken verschwindet samt Fokus.
- **Expected:** Fokus z. B. auf dem Hauptfilter oder dem Knopf „Filter“
- **Priority:** Nächster Schritt

#### BUG-8: Bereichswechsel löscht den Suchtext nur, wenn auch Fach oder Klasse gesetzt war
- **Severity:** Low
- **Steps:** Nachweise: Suche „Lager“ und Klasse wählen, Bereich wechseln: Suche weg, der Hinweis nennt nur Fach und Klasse. Ohne Klasse bleibt die Suche. Grund: `replaceState(null, …)` im Umschalter.
- **Priority:** Nice to have

#### BUG-9: Doppelte Spaltenüberschriften sagen Screenreadern nicht, welche Sortierung gilt
- **Severity:** Low
- **Steps:** Nutzer: „XP“ und „Streak“ teilen eine Spalte mit einem `aria-sort`. Welcher Knopf aktiv ist, zeigt nur das Pfeilsymbol (für Screenreader verborgen).
- **Priority:** Nice to have

### Regression
- [x] `src/components/ui` und Schülerseite unberührt
- [x] Meldungen, Nutzer-Sammelaktionen, Ergebnis-Schalter, Regal, Papierkorb, Lehrerzimmer: Wege gegen den alten Stand verglichen, keine Verschlechterung gefunden

### Nach dem Deploy als Erstes im Browser prüfen
1. Suchtext eingeben, Eintrag öffnen, „Zurück“: Text wieder da, Adresse ohne Text (A3)
2. Dasselbe in Safari am iPhone, dazu Filter-Schublade öffnen und Auswahl treffen
3. Nutzerliste bei 1024 px: Aktionsspalte beim Seitwärtsscrollen

### Summary
- **Acceptance Criteria:** 35/39 erfüllt
- **Bugs Found:** 9 (0 critical, 0 high, 3 medium, 6 low)
- **Security:** Pass
- **Production Ready:** YES (keine kritischen oder hohen Fehler)
- **Recommendation:** BUG-1 und BUG-2 vorher beheben (kleiner Aufwand), dann deployen und die drei Browser-Prüfungen machen

### Behebung der Fehler (2026-12-01)
Alle 9 Fehler sind behoben, je mit Regressionstest (außer dem Zurück-Link im Beitrag am Handy).

| Fehler | Behebung |
|---|---|
| BUG-1 | Nach jedem Nachladen bleibt bei Fragen und Meldungen nur ausgewählt, was zu sehen ist (`keepVisible`) |
| BUG-2 | Unbekannte Werte bei `werkzeug`, `inhalt`, `art`, `fach`, `person`, `wer` fallen weg; ein Fach ohne Fächerliste steht als Marke „Nur ein Fach“ da |
| BUG-3 | Das Brotkrumen-Glied der Liste nutzt den Merker (Nachweise, Nutzer, Lehrerzimmer); der Beitrag im Lehrerzimmer hat am Handy einen Zurück-Link |
| BUG-4 | Der Reiter steht in der Adresse (`reiter`) bei Protokoll und Nachweis |
| BUG-5 | Bei geöffneter Person zählt die Schublade die Änderungen |
| BUG-6 | Zeitraum ohne Treffer: „Keine Einträge zu diesen Filtern“ |
| BUG-7 | Verschwindet die Marken-Zeile, geht der Fokus zum Hauptfilter bzw. Knopf |
| BUG-8 | Der Suchtext bleibt beim Bereichswechsel immer erhalten (er hängt nicht am Bereich) |
| BUG-9 | Der aktive Sortier-Knopf in geteilten Spalten nennt die Richtung für Screenreader |

**Geprüft:** 395 Testdateien, 5339 Tests grün, TypeScript ohne Fehler, Build erfolgreich. ESLint: nur der alte Fehler in `shop-items/[id]/route.test.ts`.

## Deployment
- **Datum:** 2026-12-01
- **App:** https://spedilern.vercel.app, Commit `77b16d3`, Deployment `spedilern-1jcfricfz`. Keine Migration, keine neuen Umgebungsvariablen, keine neuen Pakete.
- **Zum Zurückrollen:** `spedilern-8d80w3xy5`
- **Ohne Anmeldung geprüft:** Nachweis-Seite leitet zum Login; Protokoll-, Meldungs-, Material- und Nutzer-Schnittstelle antworten 401.
- **Im Browser geprüft (Chrome, Laptop 1440 px, Hell, Super-Admin, nichts gespeichert):** Suchtext nach „Zurück“ (Nachweise) und Neuladen (Nutzer) wieder da, nie in der Adresse (A3) · Brotkrume führt in die gefilterte Liste (BUG-3) · Reiter steht in der Adresse und öffnet sich beim Aufruf (BUG-4) · `werkzeug=quatsch` zeigt die Liste statt eines Fehlers (BUG-2) · Nutzerliste ohne seitliches Scrollen. Keine Konsolenfehler nach Start der Aufzeichnung.
- **Noch offen:** Safari am iPhone mit Filter-Schublade, Nutzerliste bei 1024 px (Aktionsspalte beim Seitwärtsscrollen; das Fenster ließ sich nicht verkleinern), Dunkel, Firefox. Vercel-Laufzeitfehler nicht abgefragt.
