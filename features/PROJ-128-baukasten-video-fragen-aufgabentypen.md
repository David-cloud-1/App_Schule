# PROJ-128: Baukasten – Video mit Fragen: Aufgabentyp je Frage wählen

## Status: Deployed
**Created:** 2026-11-26
**Last Updated:** 2026-12-07
**Priorität:** P2

## Dependencies
- **Requires:** PROJ-90 (Aufgabentyp-Katalog) – dort steht das heutige Formular „Video mit Fragen“
- **Requires:** PROJ-89 (Baukasten-Editor) – Schublade, Prüfstelle, Vorschau
- **Berührt:** PROJ-118 (Eine Leiste für alles) – neue Bedienstellen übernehmen Leiste und Wörter aus `bedien-design.ts` / `bedien-woerter.ts`
- **Berührt:** Kern der Werkzeugkiste (`seite.py`, `qualitaet.py`, `prompt_seite.py`) – rendert und wertet die Fragen aus
- **Nicht Teil:** eingebettetes Video, das an den Zeitpunkten anhält (eigenes Feature, falls gewünscht)

## Hintergrund
„Video mit Fragen“ (`interactive_video`) kennt heute nur eine Art Frage: die Auswahlfrage mit genau einer richtigen Antwort. Das Video öffnet sich in einem neuen Tab. Unter dem Link stehen die Fragen mit „ab Minute …“. Lehrkräfte wollen zu einer Videostelle auch andere Fragearten stellen, etwa eine Aussage prüfen, einen Begriff einsetzen oder Schritte ordnen.

## Entscheidungen (Nutzer, 2026-11-26)
- **E1 – Wo gewählt wird:** im Editor, **je Frage**. Die KI-Erstellung bekommt keine eigene Vorgabe dafür. Was sie heute erzeugt (Auswahlfragen), bleibt gültig.
- **E2 – Umfang:** alle **kurzen Abfrage-Typen**, die zu einem Zeitpunkt im Video passen:
  1. Auswahlfrage, eine richtig (wie heute)
  2. Auswahlfrage, mehrere richtig (**neu im ganzen Baukasten**)
  3. Richtig oder falsch
  4. Lückentext
  5. Offene Frage (eigene Antwort, danach Musterlösung)
  6. Reihenfolge
  7. Zuordnen
  8. Rechenaufgabe

  Ganze Blöcke wie Lehrtext, Bild, Kreuzworträtsel, Memory, Fallakte oder Kapiteltest gehören **nicht** dazu.
- **E3 – Video bleibt, wie es ist:** Link in neuem Tab, Zeitmarke „ab Minute mm:ss“ über jeder Frage.
- **E4 – Auswertung wie heute:** „X von Y richtig“. Alle bewertbaren Fragen zählen gleich. Offene Fragen zählen nicht mit und bleiben ohne Bewertung. Es gibt keine Bestehensgrenze.

## User Stories
- Als Lehrkraft möchte ich beim Hinzufügen einer Video-Frage den Aufgabentyp wählen, damit die Frage zur Videostelle passt (Aussage prüfen, Begriff einsetzen, Ablauf ordnen …).
- Als Lehrkraft möchte ich den Typ einer schon angelegten Video-Frage ändern können, ohne Zeitpunkt und Fragetext neu einzugeben.
- Als Lehrkraft möchte ich in einem Video mehrere Fragetypen mischen, damit das Anschauen abwechslungsreich bleibt.
- Als Schüler/in möchte ich, dass jede Video-Frage genauso funktioniert wie derselbe Aufgabentyp sonst auf der Seite, damit ich nichts Neues lernen muss.
- Als Schüler/in möchte ich nach „Auswerten“ sehen, wie viele Fragen ich richtig hatte und welche Antwort jeweils stimmt.
- Als Lehrkraft möchte ich, dass meine bestehenden Video-Blöcke unverändert weiter funktionieren.

## Acceptance Criteria

### Editor – Typ wählen
- [ ] Unter „Fragen“ im Formular „Video mit Fragen“ heißt der Knopf weiter „Frage hinzufügen“. Danach wählt die Lehrkraft den Typ aus den 8 Typen aus E2. Die Namen stimmen mit `TYP_NAMEN` überein, es ist kein technischer Typname zu sehen.
- [ ] Jede Frage zeigt oben ihren Typ. Über ein Dropdown (mehr als 4 Werte, PROJ-83) lässt er sich ändern.
- [ ] Beim Typwechsel bleiben **Zeitpunkt** und **Fragetext/Arbeitsauftrag** erhalten. Typeigene Felder (Antworten, Lücken, Paare …) starten mit kurzem Beispielinhalt wie im Katalog (PROJ-90 E2). Gehen dabei Eingaben verloren, fragt der Editor vorher nach.
- [ ] Jede Frage hat das Feld **Zeitpunkt (mm:ss)** wie heute, dazu die Felder ihres Typs. Sie entsprechen dem Formular desselben Typs als eigener Block.
- [ ] „Auswahlfrage, mehrere richtig“: Antworten mit Häkchen statt Radioknopf, mindestens eine muss richtig sein.
- [ ] Die Prüfstelle meldet je Frage fehlende Pflichtangaben mit „Thema N – Video mit Fragen, Frage M: …“.
- [ ] Ein neuer Video-Block startet wie heute mit **einer** Auswahlfrage (eine richtig).

### Schülerseite (Kern)
- [ ] Jeder der 8 Typen erscheint im Video-Block mit Zeitmarke und verhält sich wie derselbe Typ als eigener Block (Bedienung, Rückmeldung richtig/falsch, Feedback).
- [ ] „Auswerten“ zeigt „X von Y richtig“. Y zählt nur die bewertbaren Fragen, offene Fragen sind nicht dabei.
- [ ] Besteht der Block nur aus offenen Fragen, gilt er als erledigt, sobald jede Frage beantwortet und ihre Musterlösung aufgedeckt ist. Eine Zahl „0 von 0“ erscheint nie.
- [ ] Der Block zählt wie heute in den Fortschritt der Seite. Antworten bleiben beim Neuladen erhalten, wie bei den übrigen Aufgaben.
- [ ] Druckansicht: Jede Frage erscheint in der Druckform ihres Typs. Die Lösungen stehen wie bisher im Lösungsteil.
- [ ] „Auswahlfrage, mehrere richtig“ zählt nur als richtig, wenn genau alle richtigen Antworten gewählt sind.

### Bestand & KI
- [ ] Vorhandene Video-Blöcke (Fragen ohne `type` oder mit `multiple_choice`) sehen genauso aus und verhalten sich wie vorher.
- [ ] Der Seiten-Prompt darf die neuen Typen verwenden, muss es aber nicht. Die Regel „2–3 Fragen“ bleibt.
- [ ] Unbekannte Fragetypen in einem Video-Block überspringt der Kern mit Warnung (wie beim Kapiteltest). Der Editor zeigt sie als „Unbekannte Frage“ mit Rohfassung, statt sie zu löschen.

## Edge Cases
- **Typwechsel mit Inhalt:** Von Auswahlfrage zu Richtig/Falsch: Die Frage wird zur Aussage, die Antworten gehen verloren. Davor kommt die Rückfrage „Antworten gehen verloren – trotzdem wechseln?“.
- **Mehrere richtig, aber nur eine markiert:** gültig. Die Frage verhält sich dann für Schüler wie „mehrere richtig“ (Häkchen), damit die Anzahl nicht verraten wird.
- **Keine Antwort als richtig markiert** (Auswahl mehrere): Die Prüfstelle meldet „mittel“. Der Kern rendert die Frage und warnt.
- **Zeitpunkt leer oder ungültig:** Die Frage erscheint ohne Zeitmarke, wie heute. Das ist kein Fehler.
- **Zeitpunkte nicht aufsteigend:** Die Reihenfolge der Liste gilt. Der Editor sortiert nicht selbst um, zeigt aber einen leisen Hinweis „Frage 3 liegt vor Frage 2 im Video“.
- **Nur offene Fragen:** siehe AC. Es gibt keine Prozentzahl.
- **Sehr viele Fragen (> 10):** erlaubt. Die Prüfstelle gibt den Hinweis „viele Fragen – Video ggf. teilen“.
- **Block in Material vom Regal übernommen (PROJ-108):** Die Fragetypen bleiben erhalten.

## Technical Requirements (optional)
- Kern und Editor müssen dieselben Fragetypen kennen (eine Liste, Test prüft Gleichstand, wie beim Kapiteltest `_QS_ERLAUBT`).
- Die Bedienung folgt PROJ-83 und PROJ-118 (Dropdown, Wörter aus `bedien-woerter.ts`, 44 px auf Touch).
- Auswertung nur im Browser der Seite, wie heute. Es kommt keine neue Datenbank und kein neuer Server-Weg hinzu.

## Nicht Teil dieser Spec
- Eingebettetes YouTube mit Anhalten an den Zeitpunkten
- Vorgabe für die KI, welche Typen sie für Video-Fragen nutzt
- Bestehensgrenze für Video-Blöcke
- „Auswahlfrage, mehrere richtig“ als eigener Block außerhalb des Videos (kann später aus diesem Feature übernommen werden)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Entscheidung E5 (Nutzer, 2026-11-26): Jede Video-Frage ist eine echte Aufgabe
Jede Frage im Video ist intern die fertige Aufgabe ihres Typs und prüft sich **sofort selbst**, so wie derselbe Typ sonst auf der Seite. Es gibt **keinen gemeinsamen Knopf „Auswerten“** mehr. Oben im Video-Kasten steht ein mitlaufender Stand „3 von 5 gelöst“. Der Block gilt als erledigt, sobald alle bewertbaren Fragen gelöst sind.
- **Folge für den Bestand:** Bestehende Videos zeigen dieselben Fragen weiter. Jede Frage prüft sich jetzt aber einzeln, statt am Ende gemeinsam ausgewertet zu werden. Diese Änderung ist gewollt.
- **Damit ersetzt:** Die Kriterien „‚Auswerten‘ zeigt X von Y richtig“ werden zu „Der Stand zeigt X von Y gelöst“. „Vorhandene Video-Blöcke verhalten sich wie vorher“ gilt nur noch für den **Inhalt**, nicht für den Prüfablauf.
- **Warum:** Der Kern hat für jeden der 8 Typen schon fertige Bedienung, Rückmeldung, Druckform und Speicherung. Nutzt das Video sie mit, gibt es keine zweite Fassung, die mit der Zeit auseinanderläuft. Neue Typen kommen später fast ohne Mehraufwand hinzu.

### A) Aufbau – was die Lehrkraft im Editor sieht
```
Schublade „Video mit Fragen“
+-- Adresse des Videos (wie heute)
+-- Fragen (Liste, verschiebbar)
|   +-- Frage 1
|   |   +-- Kopfzeile: Typname + Knopf „Aufgabentyp ändern“
|   |   +-- Zeitpunkt (mm:ss)
|   |   +-- Formular des gewählten Typs (dasselbe wie beim eigenen Block)
|   +-- Frage 2 …
|   +-- „Frage hinzufügen“ → Katalog, gefiltert auf die 8 Video-Typen
+-- Hinweise der Prüfstelle je Frage
```
Dafür gibt es ein Vorbild: Der **Kapiteltest** macht das schon genauso (gefilterter Katalog, Typwechsel-Knopf, je Frage das Formular des Typs). Das Video übernimmt diesen Aufbau. Es entsteht keine neue Bedienung.

```
Seite für Schüler (Kern)
Video-Kasten
+-- Link zum Video (neuer Tab) + Hinweiszeile
+-- Stand „X von Y gelöst“
+-- Frage 1: Zeitmarke „ab Minute 1:20“ + Aufgabe ihres Typs (prüft sich selbst)
+-- Frage 2: Zeitmarke + Aufgabe …
```

### B) Daten – was gespeichert wird
Am Speicherort ändert sich nichts. Der Block steht wie heute in der YAML des Materials:
- Video-Block: Adresse + Liste der Fragen
- Jede Frage: **Typ**, **Zeitpunkt** in Sekunden und genau die Felder, die derselbe Typ als eigener Block hat (z. B. Lückentext: Text mit *Sternchen*; Reihenfolge: Schritte)
- Fragen ohne Typ gelten wie bisher als Auswahlfrage. Alte Materialien brauchen keine Umwandlung.
- Neu für „mehrere richtig“: Bei der Auswahlfrage dürfen **mehrere** Antworten als richtig markiert sein. Ein eigener Typname ist dafür nicht nötig.

Es gibt keine Datenbank-Änderung, kein neues API und kein neues Paket.

### C) Technische Entscheidungen
| Entscheidung | Warum |
|---|---|
| **Eine Liste der Video-Typen**, die Kern und Editor beide kennen, und ein Test, der den Gleichstand prüft (wie beim Kapiteltest) | Der Editor bietet nie einen Typ an, den die Seite überspringt. |
| **Kern: Jede Frage wird mit dem vorhandenen Baustein ihres Typs gebaut**, als Unter-Aufgabe im Video-Kasten | Bedienung, Feedback, Druck und Speichern sind schon da und getestet. |
| **Fortschritt:** Unter-Aufgaben zählen nicht einzeln in den Seitenbalken. Das Video zählt weiter als **eine** Aufgabe und ist fertig, wenn alle bewertbaren Unter-Aufgaben gelöst sind. | Der Fortschrittsbalken bestehender Seiten bleibt gleich. |
| **Offene Frage** zählt nicht in „X von Y“. Besteht der Block nur aus offenen Fragen, ist er erledigt, wenn alle Musterlösungen aufgedeckt sind. | Entspricht E4. „0 von 0“ erscheint nie. |
| **„Mehrere richtig“** baut der Kern als Auswahlfrage mit Häkchen und Knopf „Prüfen“, sobald mehr als eine Antwort richtig ist oder die Lehrkraft es so einstellt | So verrät die Bedienung nicht, wie viele Antworten richtig sind. Die bisherige Warnung „genau eine erwartet“ entfällt für diesen Fall. |
| **Typwechsel** nutzt PROJ-95: Innerhalb einer Familie (z. B. Auswahl ↔ Richtig/Falsch) bleibt der Inhalt erhalten. Zwischen Familien bleiben Zeitpunkt und Fragetext, der Rest startet mit Beispielinhalt. Vorher kommt dieselbe Rückfrage wie in PROJ-95. | Die Regeln und Dialoge gibt es schon. |
| **Bearbeiten in der Seite (PROJ-114/118):** Adresse und Auswahlfragen gehen weiter direkt in der Seite. Fragen anderer Typen öffnen die Schublade an genau dieser Frage. | Folgt der Regel „in der Seite, wo das geht, sonst die Schublade“. Damit muss das Aufgabenwerk nicht für jeden Typ als Unter-Aufgabe umgebaut werden. |
| **Klick in der Vorschau** auf eine Frage öffnet genau diese Frage (Marke je Unter-Aufgabe) | Gleiches Verhalten wie bei den übrigen Blöcken |
| **Prüfstelle (Kern + Editor):** Meldungen tragen „Frage M“ und prüfen jede Frage mit den Regeln ihres Typs | Gleiche Wortwahl wie bei der übrigen Prüfstelle; Hinweise „Zeitpunkte nicht aufsteigend“ und „mehr als 10 Fragen“ |
| **Seiten-Prompt:** Er erlaubt die 8 Typen beim Video ausdrücklich, „2–3 Fragen“ bleibt | Kleine Änderung, und Abwechslung wird möglich |
| **H5P-Ausgabe:** bleibt bei Auswahlfragen. Andere Typen überspringt sie mit Warnung. | H5P-Material lässt sich im Baukasten nicht bearbeiten, darum gehört die Ausgabe nicht zum Umfang. |

### D) Betroffene Teile
- **App (Editor):** Video-Formular (Aufbau wie Kapiteltest), Liste der Video-Typen, Auswahlfrage mit Häkchen-Modus, Bauplan „Video“ im Aufgabenwerk (nur Auswahlfragen direkt in der Seite), Prüfstelle des Editors, Lösungs-Kennzeichnung der Vorschau
- **Kern (Werkzeugkiste):** Video-Baustein (Unter-Aufgaben), Seitenskript (Stand „X von Y gelöst“, Fortschritt, eigene Rückmeldezeile des Video-Kastens), Auswahlfrage mit mehreren richtigen Antworten, Prüfstelle (`qualitaet.py`), Seiten-Prompt, Kern-Tests
- **Reihenfolge beim Ausrollen:** zuerst der Kern (er versteht dann alte und neue Videos), danach die App. Andersherum würde die Seite neue Fragetypen überspringen.

### E) Risiken
- **Verschachtelte Aufgaben im Seitenskript:** Manche Bausteine suchen ihre Rückmeldezeile oder ihren Zustand innerhalb „ihrer“ Aufgabe. Im Video-Kasten liegen jetzt Aufgaben in einer Aufgabe. Die Kern-Tests müssen für jeden der 8 Typen zeigen, dass jede Rückmeldung bei der richtigen Frage ankommt und gespeicherte Antworten beim Neuladen zurückkommen.
- **Gespeicherter Stand alter Videos:** Bei Schülern, die ein altes Video schon bearbeitet haben, passt der gemerkte Stand nicht mehr. Er wird verworfen, und die Fragen erscheinen leer. Das ist einmalig und harmlos, steht aber hier, damit es nicht überrascht.

### F) Pakete
Keine neuen.

### Modellwahl
- Kern und Seitenskript (verschachtelte Aufgaben, Fortschritt): **Opus**
- Editor-Formular nach dem Vorbild Kapiteltest, Prompt, Tests: **Sonnet**

## Umsetzung Kern (/backend, 2026-11-26)
Hier gibt es keine Datenbank und kein API. „Backend“ ist bei diesem Feature der Kern der Werkzeugkiste (`../Werkzeugkiste`).
- **`seite.py`**
  - `VIDEO_ERLAUBT` (8 Typen). `baue_interactive_video` baut jede Frage mit dem Baustein ihres Typs als `<section class="aufgabe unteraufgabe quizfrage" data-typ=… data-nr="N.k" data-q="k">`.
  - Schlüssel `N.k` = Nummer des Videos plus Platz in der YAML. Übersprungene Fragen verschieben den Speicherstand der übrigen nicht.
  - Die Lösung des Videos trägt nur `unter` und `bewertet`. Die Unter-Lösungen stehen eigenständig in `LOESUNGEN`, `ANZAHL` zählt nur die oberste Ebene.
- **Seitenskript**
  - `melden` nimmt nur die eigene Rückmeldezeile (`:scope >`).
  - `erledigt` zählt im Balken nur Schlüssel ohne Punkt und meldet sich bei der umgebenden Aufgabe.
  - Neuer Video-Handler mit Stand „X von Y gelöst“ (nur offene Fragen: „X von Y bearbeitet“). Er ist vom Kapiteltest getrennt.
  - Beim Neuladen rechnet das Video seinen Stand aus seinen Fragen aus. Ein alter Speicherstand eines Videos wird so harmlos verworfen.
- **Auswahl „mehrere richtig“**
  - Gilt bei `mehrfach: true` oder mehr als einer richtigen Antwort, aber nur für `multiple_choice`, als eigener Block und im Video.
  - Bedienung: Häkchen-Knöpfe (`aria-pressed`) plus „Prüfen“. Die Rückmeldung sagt, wie viele richtige Antworten noch fehlen.
  - `single_choice` und Kapiteltest bleiben bei genau einer richtigen Antwort.
- **CSS/Druck:** Unter-Aufgaben ohne eigenen Kasten. Ein Video darf beim Druck umbrechen, eine einzelne Frage nicht.
- **`qualitaet.py`**
  - Jede Videofrage wird mit den Regeln ihres Typs geprüft („Videofrage M“). Feedback je Antwort ist dabei freiwillig, wie im Quiz.
  - HOCH bei nicht erlaubtem Typ, TIPP bei falscher Zeitfolge und bei mehr als 10 Fragen.
  - „Mehrere richtige Antworten“ meldet HOCH nur ohne `mehrfach: true`.
- **`h5p_generator.py`:** Nur Auswahlfragen kommen ins H5P-Video, andere Typen werden mit Warnung übersprungen.
- **`prompt_seite.py`:** Die Video-Regel nennt die 8 Typen („gern gemischt“), die Regel „2–3 Fragen“ bleibt.
- **`vorschau.py`:** Die Kurzvorschau zeigt je Frage Typname und Fragetext.
- **Tests**
  - Neu ist `kern_video_test.py` mit 15 Tests, darunter Gleichstand der Typlisten, Unter-Aufgaben, Fortschritt, Bestand, Mehrfachauswahl, Prüfstelle und H5P. Ein jsdom-Durchlauf spielt alle 8 Typen durch, lädt neu und prüft einen alten Speicherstand.
  - Die Prüfsumme in `kern_vorschau_marken_test` wurde absichtlich neu gesetzt.
  - Gesamt 416 Tests. Davon schlagen 2 Schulrecht-Tests (`kern_recht_test.Schnittstelle`) nur im Gesamtlauf fehl. Das war auch vor der Änderung so (Reihenfolge der Tests), einzeln laufen sie grün.
- **Für /frontend:** Der Editor muss `mehrfach: true` setzen. Der Typ steht in `type`, Fragen ohne Typ gelten als Auswahlfrage. `VIDEO_TYPEN` in der App muss `seite.VIDEO_ERLAUBT` entsprechen; ein Gegentest in der App ist sinnvoll. Für den Klick in der Vorschau trägt jede Unter-Aufgabe `data-q` = Platz in der YAML.
- **Noch nicht ausgerollt.** Der Kern muss vor der App live gehen.

## Umsetzung Editor (/frontend, 2026-12-07)
- **`src/lib/werkzeugkiste-video-fragen.ts`** (neu, reine Rechenfunktionen)
  - `VIDEO_TYPEN` (8 Typen wie `seite.VIDEO_ERLAUBT`). Der Test liest `seite.py` und prüft den Gleichstand, wenn der Kern-Ordner daneben liegt.
  - `VIDEO_ARTEN`: die 8 Arten aus E2 für das Dropdown. „Auswahlfrage, eine richtig“ und „… mehrere richtig“ sind beide `multiple_choice`. Die zweite trägt `mehrfach: true`, so wie der Kern es liest.
  - `wechsleVideoFrage`: Zeitpunkt und Fragetext/Arbeitsauftrag bleiben immer erhalten (`question`, `task` oder `description`, je nach Zieltyp). Auswahl ↔ Richtig/Falsch nutzt `planeWechsel` aus PROJ-95. Alle anderen Wechsel starten die typeigenen Felder mit Beispielinhalt und nennen, was verloren geht. Bei „mehrere → eine richtig“ bleibt nur die erste Markierung erhalten.
  - Eigenes Beispiel für „mehrere richtig“ (Säugetiere, zwei richtige Antworten), weil das Katalog-Beispiel genau eine richtige Antwort hat. Die Startfrage eines neuen Video-Blocks gilt ebenfalls als Beispiel, deshalb wechselt sie ohne Rückfrage.
  - `videoHinweise`: „Frage N liegt vor Frage M im Video“ und „Viele Fragen – das Video ggf. teilen“ stehen direkt unter der Liste.
- **`editor-formulare-video.tsx`** (neu, ersetzt das alte Formular in `editor-formulare-katalog.tsx`)
  - Je Frage: Zeitpunkt (mm:ss) und Dropdown „Aufgabentyp von Frage N“ (mehr als 4 Werte, PROJ-83). Darunter steht das Formular desselben Typs als eigener Block.
  - „Frage hinzufügen“ öffnet den Katalog, gefiltert auf die 7 Katalog-Typen (wie der Kapiteltest). Die neue Frage übernimmt den Zeitpunkt der letzten Frage.
  - Typwechsel mit Verlust fragt per `AlertDialog` nach. Das ist eine erlaubte Rückfrage, kein Dialog im Dialog.
  - Unbekannte Typen bleiben stehen. Sie erscheinen als „Unbekannte Frage (typ)“ mit Rohfassung (JSON, nur lesen), lassen sich verschieben und entfernen, und das Dropdown macht sie zu einem gültigen Typ.
- **`AuswahlFormular`** hat den Modus `mehrfach`: Häkchen (shadcn `Checkbox`) statt Radioknopf und den Hinweis „Markiere mindestens eine Antwort als richtig“. Er wird nur im Video genutzt.
- **Bearbeiten in der Seite:** `baukasten-editor.tsx` öffnet ein Video nur dann in der Seite, wenn **alle** Fragen Auswahlfragen mit einer richtigen Antwort sind (`videoInSeite`). Gemischte Videos öffnen die Schublade. Der Bauplan des Aufgabenwerks ist unverändert, deshalb muss kein Bundle neu gebaut werden.
- **Lösungen im Modus „Bearbeiten“ (PROJ-116):** `lkAuswahl` kennzeichnet bei `mehrfach` alle Antworten aus `richtige`. Die übrigen Unter-Aufgaben kennzeichnen sich über ihre eigenen Schlüssel `N.k` selbst.
- **Katalogtext** des Video-Blocks nennt die neuen Fragearten.
- **Tests:** `werkzeugkiste-video-fragen.test.ts` (17 Tests, darunter der Kern-Gleichstand) und `editor-formulare-video.test.tsx` (10 Tests). Gesamt 5810 Tests grün, Build grün.

**Abweichungen vom Tech Design**
- Ein Klick in der Vorschau auf eine Frage eines **gemischten** Videos öffnet die Schublade am Block, nicht an genau dieser Frage. Ein Sprung zur Frage in der Schublade bräuchte eine neue Schnittstelle zwischen Schublade und Formular. Bei Videos aus reinen Auswahlfragen öffnet der Klick wie bisher genau die Frage in der Seite.
- Die Prüfstelle des Editors bekommt keine eigenen Meldungen je Frage. Der Kern meldet sie schon („Videofrage M: …“, Zeitfolge, mehr als 10 Fragen). Das Formular zeigt Zeitfolge und Anzahl zusätzlich direkt an der Liste.

**Kern-Stand:** Der Kern mit PROJ-128 (`a39fe14`) liegt unter den später ausgerollten Kern-Ständen von PROJ-136 und PROJ-99 (Sie-Form). Er ist also schon live. Vor dem App-Deploy kurz mit `vercel ls` im Kern-Projekt bestätigen.

**Noch nicht geprüft:** Ansicht im echten Browser (kein Dev-Server auf diesem Rechner).

## QA Test Results

**Getestet:** 2026-12-07 · **Tester:** QA (Opus) · **Ergebnis:** keine kritischen oder hohen Fehler, 1 mittel, 2 niedrig

**Umgebung und Grenzen**
- Auf diesem Rechner laufen weder der Dev-Server noch Playwright (Absturzgefahr). Geprüft wurde daher mit:
  - Unit- und Oberflächentests (Vitest und jsdom)
  - einem echten Bau durch den Kern: Die 8 Fragearten, so wie der Editor sie erzeugt (neu angelegt und per Typwechsel aus einer eigenen Auswahlfrage), liefen durch `seite.baue_seite` und `qualitaet.pruefen`.
  - Kern-Tests `kern_video_test.py` (15 Tests grün, darunter ein jsdom-Durchlauf aller 8 Typen mit Neuladen)
  - Code-Durchsicht
- **Nicht geprüft:** echter Browser (Chrome, Firefox, Safari) sowie 375, 768 und 1440 px. Es gibt keine neuen E2E-Tests, weil Playwright hier nicht laufen darf. Das muss von Hand nachgeholt werden (siehe unten).

### Akzeptanzkriterien

**Editor – Typ wählen**
- [x] „Frage hinzufügen“ öffnet den Katalog mit den 7 Katalog-Typen. „Mehrere richtig“ wählt man danach im Dropdown. Es sind keine technischen Typnamen zu sehen.
- [x] Jede Frage zeigt ihren Typ im Dropdown „Aufgabentyp von Frage N“ (8 Werte).
- [x] Beim Typwechsel bleiben Zeitpunkt und Fragetext erhalten. Typeigene Felder starten mit Beispielinhalt, und bei Verlust kommt eine Rückfrage. Bei unbekannten Fragen fehlt die Rückfrage (BUG-2).
- [x] Zeitpunkt (mm:ss) und Felder wie beim eigenen Block. Die Anzeige des Zeitpunkts nach dem Verschieben ist falsch (BUG-1).
- [x] „Mehrere richtig“ zeigt Häkchen und den Hinweis, wenn keine Antwort markiert ist.
- [x] Prüfstelle je Frage: Der Kern meldet „Kapitel N: …, Videofrage M“. Der Wortlaut weicht von der Spec ab („Thema N – …, Frage M“), entspricht aber der Wörterliste (Kapitel).
- [x] Ein neuer Video-Block startet mit einer Auswahlfrage. Diese gilt als Beispiel und wechselt deshalb ohne Rückfrage.

**Schülerseite (Kern)**
- [x] Alle 8 Typen erscheinen als Unter-Aufgabe mit Zeitmarke („ab Minute 0:00 … 3:30“).
- [x] Stand „X von Y gelöst“: Die offene Frage zählt nicht (`bewertet` ohne `1.4`).
- [x] Nur offene Fragen: Es erscheint „X von Y bearbeitet“, nie „0 von 0“ (Kern-Test).
- [x] Fortschritt: Das Video zählt als eine Aufgabe. Antworten bleiben beim Neuladen erhalten, und ein alter Speicherstand wird harmlos verworfen (Kern-Test).
- [x] Druckform je Typ (Kern-Test, CSS).
- [x] „Mehrere richtig“ gilt nur als gelöst, wenn genau alle richtigen gewählt sind. Die Lösung erkennt der Kern als `mehrfach`.

**Bestand & KI**
- [x] Fragen ohne `type` gelten als Auswahlfrage. Fragen mit zwei Markierungen gelten in Editor und Kern gleichermaßen als „mehrere richtig“.
- [x] Der Seiten-Prompt erlaubt die 8 Typen, „2–3 Fragen“ bleibt (Kern).
- [x] Unbekannte Typen: Der Kern überspringt sie mit Warnung. Der Editor zeigt „Unbekannte Frage (typ)“ mit Rohfassung, statt sie zu löschen.

### Grenzfälle
- [x] Auswahl → Richtig/Falsch: Rückfrage mit „2 Antworten“. Die Regeln aus PROJ-95 gelten, und der Zeitpunkt bleibt.
- [x] Mehrere richtig mit nur einer Markierung bleibt `mehrfach: true` und erscheint für Schüler mit Häkchen.
- [x] Keine Antwort richtig bei „mehrere“: Hinweis im Formular, der Kern rendert und warnt.
- [x] Leerer oder ungültiger Zeitpunkt: keine Zeitmarke, und der Hinweis zur Zeitfolge überspringt die Frage.
- [x] Zeitpunkte nicht aufsteigend: leiser Hinweis, keine Umsortierung.
- [x] Mehr als 10 Fragen: Hinweis.
- [x] Übernahme aus dem Regal (PROJ-108): Die Fragen sind gewöhnliche YAML, der Typ bleibt erhalten.
- [x] Klick in der Vorschau: Nur der Video-Block trägt `data-wk`. Unter-Aufgaben stören die Zuordnung nicht. Gemischte Videos öffnen die Schublade (dokumentierte Abweichung).
- [x] Lösungen im Modus „Bearbeiten“: Unter-Aufgaben kennzeichnen sich über `N.k`, „mehrere richtig“ über `richtige`.

### Sicherheit
- Es gibt keinen neuen Server-Weg, keine Datenbank und kein API. Die Rechte bleiben wie im Baukasten.
- Unbekannte Fragen erscheinen als Text in `<pre>` (React maskiert sie), nicht als HTML.
- Eingaben laufen wie bisher über YAML in den Kern, der sie maskiert bzw. bereinigt (`_esc` bzw. `_saeubern`). Neue HTML-Wege gibt es nicht.

### Fehler

#### BUG-1: Zeitpunkt zeigt nach Verschieben oder Löschen den Wert der falschen Frage
- **Schwere:** Mittel
- **Schritte:** Video mit Frage 1 (0:10) und Frage 2 (1:10) anlegen, dann Frage 2 „nach oben“ verschieben.
- **Erwartet:** oben 1:10, unten 0:10.
- **Tatsächlich:** oben 0:10, unten 1:10. Die Fragetexte sind richtig getauscht. Dasselbe passiert nach dem Entfernen von Frage 1: Frage 2 zeigt dann 0:10.
- **Ursache:** `VideoFrage` merkt sich den Tippstand des Zeitfelds in eigenem Zustand. `Liste` vergibt Schlüssel nach Position, deshalb bleibt der Zustand an der Stelle stehen. Das war im alten Formular schon so.
- **Folge:** Die gespeicherten Daten stimmen. „Korrigiert“ eine Lehrkraft aber die falsch angezeigte Zeit, speichert sie einen falschen Wert.
- **Priorität:** vor dem Deploy beheben (klein)

#### BUG-2: Typwechsel einer unbekannten Frage verwirft ihren Inhalt ohne Rückfrage
- **Schwere:** Niedrig
- **Schritte:** Eine Videofrage hat einen Typ, den das Video nicht kennt (z. B. `memory_game` aus einer KI-Antwort). Im Dropdown „Reihenfolge“ wählen.
- **Erwartet:** Rückfrage, was verloren geht.
- **Tatsächlich:** Sie wechselt sofort, Karten und Arbeitsauftrag sind weg. Zurück geht es nur über „Rückgängig“ im Editor.
- **Priorität:** nächste Runde

#### BUG-3: Abstand unter dem Typ-Dropdown am Handy
- **Schwere:** Niedrig
- **Beobachtung im Code:** `pb-5` richtet das Dropdown am Laptop neben dem Zeitfeld aus. Am Handy (untereinander) bleibt ein Leerraum von 20 px. Nur optisch, im Browser zu bestätigen.
- **Priorität:** schön zu haben

### Regression
- `npm test`: 426 Dateien und 5810 Tests grün (Stand Frontend-Commit). Kern: `kern_video_test` 15 grün.
- Build grün.
- Kapiteltest, Katalog, Typwechsel (PROJ-95), Lösungskennzeichnung (PROJ-116) und Aufgabenwerk-Tests sind unverändert grün.

### Von Hand nachzuholen (echter Browser, Lehrkraft-Konto)
1. Baukasten → Video-Block → 3 Fragen verschiedener Typen anlegen, Typ wechseln (mit und ohne Rückfrage), dann in der Vorschau beantworten und „X von Y gelöst“ prüfen.
2. Seite neu laden: Antworten und Stand bleiben.
3. Am Handy (375 px): Schublade, Dropdown, Katalog, Rückfrage.
4. Ein bestehendes Video aus Meine Materialien öffnen: Es sieht aus wie vorher, jede Frage prüft sich einzeln.

### Nachprüfung nach den Korrekturen (2026-12-07)
- **BUG-1 behoben:** Der Tippstand des Zeitfelds gilt nur noch, solange er zum gespeicherten Zeitpunkt der Frage an dieser Stelle gehört. Sonst zeigt das Feld den Zeitpunkt der Frage. Test: Verschieben und Löschen, Tippen von „2:“.
- **BUG-2 behoben:** Eine unbekannte Frage nennt beim Typwechsel „Inhalt der unbekannten Frage (typ)“, und es kommt eine Rückfrage. Ihr Fragetext (`question`, `task` oder `description`) wird übernommen.
- **BUG-3 behoben:** Der Ausgleichsabstand gilt nur noch nebeneinander (`sm:pb-5`).
- `npm test`: 5813 grün, Build grün. **Offene Fehler: keine.**

### Zusammenfassung
- **Akzeptanzkriterien:** 17 von 17 erfüllt, zwei mit Anmerkung (BUG-1, BUG-2)
- **Fehler:** 3 (0 kritisch, 0 hoch, 1 mittel, 2 niedrig)
- **Sicherheit:** keine Befunde
- **Produktionsreif:** JA, nach der Regel keine kritischen oder hohen Fehler. **Empfehlung:** BUG-1 vorher beheben, das ist eine kleine Änderung.

## Deployment
**Datum:** 2026-12-07 · **Produktion:** https://spedilern.vercel.app und https://touristiklern.vercel.app (Deployment `dpl_9mUiPxbPA29eTEVmRKb8MhfXK6Vn`)
- **Kern zuerst:** Der Kern mit PROJ-128 (`a39fe14`) ist seit der Kern-Ausspielung vom 2026-11-30 live (PROJ-136-Fix `5fba6ad` setzt darauf auf). Er wurde nicht neu ausgerollt.
- **App:** gepusht und per CLI aus einem sauberen Worktree ausgerollt. Build auf Vercel grün, Status Ready. `/` antwortet mit 307 (Weiterleitung zur Anmeldung), und eine geschützte Schnittstelle ohne Anmeldung antwortet mit 401.
- Es gibt keine Datenbank-Änderung und keine neue Umgebungsvariable.
- **Nicht geprüft:** Bedienung im echten Browser mit Lehrkraft-Konto. Die vier Schritte stehen unter „Von Hand nachzuholen“ in der QA.
