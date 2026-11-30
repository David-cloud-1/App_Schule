# PROJ-136: Werkzeugkiste – „Lösungen ansehen“ und Lösungsdatei

## Status: Deployed
**Created:** 2026-11-29
**Last Updated:** 2026-11-30

## Anlass
Frage aus dem Kollegium: „Wie sehe ich die Musterlösung bei einer interaktiven Lerneinheit?“ Heute geht das nur über den Baukasten (offene Fragen einzeln öffnen) oder indem man die Einheit selbst bearbeitet.

## Idee in einem Satz
Die Lehrkraft sieht alle Aufgaben einer interaktiven Seite samt Lösungen in einer reinen Leseansicht, kann sie drucken und als eigene Lösungsdatei herunterladen, um sie weiterzugeben.

## Dependencies
- Requires: PROJ-52 (Meine Materialien)
- Requires: PROJ-53 (Regal des Kollegiums)

## User Stories
- Als **Lehrkraft** möchte ich mit einem Klick alle Lösungen einer Einheit sehen, ohne den Baukasten zu öffnen.
- Als **Lehrkraft** möchte ich dabei nichts versehentlich ändern können.
- Als **Lehrkraft** möchte ich die Lösungen drucken, um sie beim Unterricht neben mir zu haben.
- Als **Lehrkraft** möchte ich eine Lösungsdatei herunterladen und selbst verteilen (Moodle, USB, E-Mail), wann ich will.
- Als **Lehrkraft** möchte ich auch bei Einheiten aus dem Regal die Lösungen ansehen.

## Acceptance Criteria
- [ ] In „Meine Materialien“ und im Regal gibt es bei jeder interaktiven Seite die Aktion **„Lösungen ansehen“**.
- [ ] Im Regal sieht und lädt die Lösungen, wer die Einheit dort sehen darf, sonst niemand. Ohne Lehrkraft-Anmeldung ist nichts abrufbar.
- [ ] Die Ansicht zeigt alle Aufgaben in der Reihenfolge der Einheit, mit Kapitel, Aufgabennummer (wie in der Einheit), Fragestellung und Lösung. Das gilt für jeden Aufgabentyp, auch für offene Fragen, Rechenaufgaben, Kreuzworträtsel, Memory, Bildaufgaben, Kapitelquiz und Fragen im Video.
- [ ] Feste Reihenfolge statt gemischtem Vorrat: Bei Zuordnen, Reihenfolge und ähnlichen Typen steht die richtige Lösung direkt lesbar da.
- [ ] Die Ansicht ist nur zum Lesen. Nichts darin ändert oder speichert das Material.
- [ ] Mit **„Drucken“** entsteht ein Ausdruck, hell auf weiß, ohne Navigation.
- [ ] Mit **„Lösungsdatei herunterladen“** entsteht eine eigenständige Datei, die ohne Anmeldung und offline per Doppelklick öffnet und denselben Inhalt wie die Ansicht zeigt.
- [ ] Die Lösungsdatei ist deutlich als „Lösungen“ benannt (Dateiname und Überschrift), damit sie nicht mit der Einheit verwechselt wird. Sie enthält keinen Namen und keine E-Mail der Lehrkraft.
- [ ] Texte, die Schülerinnen und Schüler in der Datei lesen, sind in der Sie-Form.
- [ ] Das gilt auch für schon gespeicherte Einheiten, soweit sich die Lösungen daraus ableiten lassen.

## Edge Cases
- **Alte Einheit ohne auswertbare Grundlage:** verständlicher Hinweis, warum es keine Lösungsansicht gibt, und was hilft (z. B. neu bauen). Keine leere oder halbe Liste ohne Hinweis.
- **Aufgabe ohne hinterlegte Lösung:** Sie steht mit „Keine Lösung hinterlegt“ in der Liste und fehlt nicht.
- **Aufgabe ohne richtig/falsch** (z. B. Schätzrunde, Einbettung): wird entsprechend benannt, es wird keine Lösung erfunden.
- **Auswahl mit mehreren als richtig eingetragenen Antworten:** Die Ansicht zeigt das, was die Einheit tatsächlich als richtig prüft.
- **Material wurde geändert:** Die Ansicht zeigt immer den aktuell übernommenen Stand. Früher heruntergeladene Lösungsdateien ändern sich nicht.
- **Regal-Freigabe wird zurückgenommen:** Ab sofort kein Zugriff mehr auf die Lösungen.
- **H5P-Material:** keine Aktion, Hinweis „Nur bei Interaktiver Seite“.

## Nicht Teil dieser Spec
- Freigabe für Schüler in der Einheit selbst → PROJ-137.
- Sperren der Musterlösung bei offenen Fragen → PROJ-138.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Stand:** 2026-11-29 · Modell: Opus · vom Nutzer freigegeben

### Befund: Es gibt schon eine halbe Lösung
In „Meine Materialien“ steht im ⋯-Menü **„Vorschau ansehen“**. Sie zeigt je Aufgabe die hinterlegte Lösung, reicht für diese Spec aber nicht:
- Sie kürzt Texte (Frage ab 220, Lösung ab 300 Zeichen), klappt die Kapitel zu und nennt keine Aufgabennummern.
- Bei einigen Typen fehlt die Lösung: Fragen im Video außer Auswahl, mehrere richtige Antworten, Störer, Bildaufgaben (nur Koordinaten).
- Sie ist beim letzten Bauen entstanden und gibt es nicht im Regal.
- Sie zeigt, was eingetragen ist, nicht, was die Einheit prüft.

### Grundentscheidung: ein Lösungsblatt, frisch vom Kern gebaut
Der Kern bekommt ein neues Modul **Lösungsblatt**. Es geht die Einheit mit denselben Bausteinen durch wie der Seitenbau und macht daraus **eine** fertige, schlichte Seite ohne Skripte. Diese eine Seite ist zugleich Ansicht, Druckvorlage und Lösungsdatei. Damit haben alle drei immer denselben Inhalt.

| Frage | Entscheidung | Warum |
|---|---|---|
| Woher kommen Fragen und Texte? | aus dem zuletzt übernommenen Inhalt des Materials, nie aus dem Entwurf | Musterlösungen offener Fragen stehen nicht im Prüfteil der Seite. Das gilt auch, wenn PROJ-138 sie ganz aus der Schülerfassung nimmt. |
| Woher kommt „richtig“? | aus dem Lösungsblock **der fertigen Datei** (gleiche Quelle wie PROJ-116) | Ältere Dateien prüfen teils anders als heute, z. B. nur eine von mehreren richtigen Antworten. Gezeigt wird, was die Datei prüft. |
| Woher kommt die Nummer? | aus demselben Durchlauf wie beim Bauen | Lehrtexte zählen nicht mit, übersprungene Blöcke auch nicht. Nachbauen in der App ginge mit der Zeit auseinander. |
| Speichern? | **nein**, bei jedem Öffnen frisch | immer aktuell, kein Speicherplatz, nichts zu löschen. Eine zurückgenommene Regal-Freigabe wirkt beim nächsten Abruf. |

**Verworfen:**
- *Nur die fertige Datei auslesen:* Die Seite sah im Lauf der Zeit verschieden aus. Das Auslesen wäre brüchig, und nach PROJ-138 fehlten die Musterlösungen.
- *Vorschau erweitern:* Sie dient auch Kahoot, Word, Moodle und H5P, ist bewusst kurz und wird gespeichert. Alte Einheiten bekämen nichts Neues.
- *Lösungen in der App berechnen:* Die Regeln des Kerns lägen dann doppelt vor (wie schon bei PROJ-116 verworfen).

### Wenn Inhalt und Datei nicht zusammenpassen
Das kommt vor, z. B. wenn mit der KI überarbeitet, aber nicht neu gebaut wurde.
- **Gleiche Aufgaben in gleicher Reihenfolge:** Es zählt der Lösungsblock der Datei.
- **Abweichung:** Das Blatt wird aus dem gespeicherten Inhalt gebaut, und das Fenster zeigt den Hinweis „Die fertige Datei hat einen anderen Stand. Baue die Einheit neu, damit beides übereinstimmt.“ (im Regal bei fremdem Material ohne die Aufforderung). Das Blatt mischt nie beide Stände.
- **Inhalt fehlt oder ist nicht lesbar:** keine Liste, sondern ein Satz mit dem, was hilft.
- **Datei fehlt:** Blatt aus dem Inhalt, mit Hinweis.
- **Unfertige Blöcke**, die auch in der Einheit fehlen: ein Satz mit ihrer Anzahl.
- Diese Hinweise stehen **im Fenster, nie im Blatt**, denn die Lösungsdatei kann an Schüler gehen.

### Aufbau
```
Meine Materialien                        Regal des Kollegiums
+-- ⋯-Menü                               +-- Karte
    +-- NEU „Lösungen ansehen“               +-- NEU „Lösungen ansehen“
        |                                        |
        +-------------------+--------------------+
                            |
              Lösungs-Fenster (großer Dialog, Handy: Vollbild)
              +-- Kopf: Titel der Einheit
              +-- [Drucken]  [Lösungsdatei herunterladen]
              +-- evtl. Hinweis (Datei älter, Entwurf offen)
              +-- abgeschotteter Rahmen mit dem Lösungsblatt
                  +-- „Lösungen: <Titel>“, Stand
                  +-- Kapitel
                  |   +-- Aufgabe 1 · Typ · Frage · Lösung
                  |   +-- Aufgabe 2 …
                  +-- Abschluss (Quiz, Zusammenfassung)
```
- Der Eintrag erscheint nur bei **Interaktiven Seiten**. Bei H5P steht er gesperrt mit „Nur bei Interaktiver Seite“, bei anderen Formaten fehlt er.
- Eine eigene Seite, die noch nie übernommen wurde: gesperrt mit „Erst Änderungen übernehmen“.
- Gibt es einen offenen Entwurf: Hinweis „Im Baukasten gibt es Änderungen, die hier noch nicht enthalten sind.“
- Laden, Fehler und „Erneut versuchen“ wie im bestehenden Vorschau-Fenster.

Bei Interaktiven Seiten **ersetzt** „Lösungen ansehen“ den Eintrag „Vorschau ansehen“. Sonst stünden zwei fast gleiche Einträge untereinander. Bei allen anderen Formaten bleibt die Vorschau, auch im Schritt „Fertig“.

### Was je Aufgabentyp im Blatt steht
| Typ | Darstellung |
|---|---|
| Auswahl (eine/mehrere richtig), Richtig/Falsch, Frageserie, Fallakte | alle Antworten in fester Reihenfolge, richtige mit ✓ und fett; hinterlegte Rückmeldung darunter |
| Lückentext (mit/ohne Tipp), Wörter ziehen | ganzer Text, Lösungswörter fett und unterstrichen an ihrer Stelle; Varianten mit „/“; Zusatzwörter als „passt nirgends“ |
| Wörter markieren | ganzer Text, richtige Wörter fett und unterstrichen |
| Zuordnen | je Kategorie die richtigen Begriffe |
| Reihenfolge, Bilder-Reihenfolge | nummerierte Liste (mit kleinem Bild) |
| Bildzuordnung, Stelle im Bild | Bild mit nummerierten Marken, darunter die Legende; falsche Bereiche als „falsch“ |
| Kreuzworträtsel | Liste waagerecht/senkrecht: Nummer, Hinweis, Wort |
| Wörter suchen | Wortliste mit Anfangsfeld und Richtung |
| Memory, Lernkarten zum Tippen | Paare; alle gültigen Antworten |
| Rechenaufgabe, Rechenquiz, Rechenweg | Ergebnis je Schritt mit Einheit und Hinweis |
| Trainer | je Gruppe die richtige Reihenfolge, Störer getrennt |
| Offene Frage | ganze Musterlösung, sonst „Keine Lösung hinterlegt“ |
| Kapitelquiz, Abschlussquiz, Zusammenfassung mit Fragen | Teilfragen wie oben, dazu die Bestehensgrenze |
| Video mit Fragen | je Frage wie ihr Typ, mit Zeitpunkt |
| Schätzrunde | „Ohne richtig/falsch“, dazu der aufgelöste Wert |
| Selbsteinschätzung | „Ohne richtig/falsch“ |
| Einbettung | ohne Nummer: „Eingebetteter Inhalt, keine Lösung hinterlegt“ |

Lehrtext, Bild, Tabelle, Diagramm, Fachbegriffe, Umdreh-Karten und Musterrechnung sind keine Aufgaben und fehlen im Blatt. Ein unbekannter Typ erscheint mit „Lösung kann hier nicht angezeigt werden“, er fällt nie still weg.

### Daten und Zugriff
- **Keine neue Tabelle, keine Migration.** Gespeichert wird nichts.
- **Eigenes Material:** Abruf nur für die Besitzerin oder den Besitzer.
- **Regal:** Die bestehende Datenbank-Prüfung („darf diese Person das im Regal sehen?“) entscheidet bei jedem Abruf. Sonst „nicht gefunden“, auch bei zurückgenommener oder entnommener Freigabe.
- **Bilder im Regal** nur aus dem Bilder-Auszug, nie aus dem Skript der Urheberin oder des Urhebers (wie PROJ-108).
- **Ohne Lehrkraft-Anmeldung** ist nichts abrufbar. Die Adressen liegen unter dem schon freigegebenen Werkzeugkiste-Bereich; die Lehrkraft-Freigabelisten brauchen keinen neuen Eintrag.
- Ansehen zählt nicht als Regal-Download.

### Sicherheit der Anzeige und der Datei
- Das Blatt enthält **keine Skripte**. Text wird maskiert, formatierter Text läuft durch die bestehende Säuberung des Kerns.
- Eine Sperre im Dokument selbst verbietet Skripte und jedes Nachladen aus dem Internet, auch in der heruntergeladenen Datei. Bilder sind eingebettet, die Datei läuft offline.
- Die Ansicht liegt in einem abgeschotteten Rahmen ohne Skript-Recht. Für „Drucken“ braucht die App Zugriff auf diesen Rahmen; ohne Skripte darin ist das vertretbar.
- Nicht enthalten: Name oder E-Mail der Lehrkraft, Name der Urheberin oder des Urhebers, interne Nummern. Der Einheitstitel wird übernommen, wie er ist.

### Datei, Druck, Größe
- **Name:** „<Titel> – Lösungen.html“, Überschrift „Lösungen: <Titel>“, dazu der Tag der Erstellung.
- **Herunterladen:** Der Browser speichert genau das Blatt, das gerade angezeigt wird. Kein zweiter Abruf.
- **Druck:** hell auf weiß, eine Aufgabe wird möglichst nicht getrennt. Klappt Drucken am Handy nicht, hilft die heruntergeladene Datei.
- **Größe:** Eine Antwort darf auf Vercel höchstens 4,5 MB haben. Bilder werden verkleinert (längste Seite rund 900 Bildpunkte) und nur bei Bildaufgaben eingebettet, zusammen höchstens rund 3 MB. Darüber ersetzt ein Satz das Bild; die Legende bleibt.
- **Sprache:** Alles im Blatt in der Sie-Form, weil Schüler es lesen können. Das Fenster drumherum bleibt beim „du“.

### Tests (Vorschlag)
- **Vollständigkeit:** Jeder Aufgabentyp, den der Kern baut, hat eine Darstellung. Ein neuer Typ ohne Darstellung lässt den Test scheitern.
- **Gleichstand:** Nummern und Reihenfolge im Blatt sind die der gebauten Seite (mit übersprungenen Blöcken, Abschluss und Video).
- **Wahrheit der Datei:** Eine ältere Datei, die nur eine Antwort prüft, zeigt nur diese; abweichender Stand zeigt den Hinweis.
- **Keine Skripte**, kein Nachladen, keine Namen; Sie-Form (bestehender Anrede-Test).
- **Zugriff:** fremdes Material, zurückgenommene Freigabe, Azubi-Konto, nicht angemeldet → nichts.

### Abhängigkeiten
Keine neuen Pakete, weder in der App noch im Kern.

### Umfang, Reihenfolge, Modellwahl
1. **Kern** (`/backend`): Lösungsblatt und ein neuer Abruf; der Seitenbau bleibt unverändert. → **Opus** (viele Typen, Gleichstand mit der Datei)
2. **App-Server** (`/backend`): je ein Abruf für eigenes Material und Regal. → **Sonnet**
3. **Oberfläche** (`/frontend`): Menüeintrag, Regal-Knopf, Fenster. → **Sonnet**
4. **QA**: Schwerpunkt keine falsche Lösung, Zugriff. → **Opus**

**Livegang:** erst Kern, dann App. Der Kern wird aus einer sauberen Kopie ausgeliefert.

### Für die Folge-Specs
- PROJ-137 kann die Darstellung je Typ für „Lösung zeigen“ wiederverwenden.
- PROJ-138: Beim Durchsehen gefunden, dass auch **Lernkarten zum Tippen** („Lösung: …“) und **Memory** (Paarliste) im Ausdruck der Schülerfassung ihre Lösung mitdrucken. In `/architecture` zu PROJ-138 entscheiden.

### Entscheidungen des Nutzers (2026-11-29)
1. Tech Design freigegeben.
2. Bei Interaktiven Seiten **ersetzt** „Lösungen ansehen“ den Eintrag „Vorschau ansehen“; bei anderen Formaten bleibt die Vorschau.
3. Bildaufgaben erscheinen als **Bild mit Marken** und Legende.

---

## Implementation Notes (Backend, 2026-11-29, Opus)

**Stand:** Kern und App-Server fertig gebaut, nicht committet, nicht deployt. Oberfläche (`/frontend`) fehlt noch.

**Kern** (`~/Schule/Werkzeugkiste`, Zweig `vercel-kern`)
- `loesungsblatt.py` (neu): baut das Blatt. `seite.py` ist unverändert.
- `app.py`: neuer Abruf `POST /api/loesungen` `{antwort, werkzeug, einstellungen, datei?: {url}, titel?, datum?}` → `{html, titel, aufgaben, hinweise, unfertig}`.
- `kern_loesungsblatt_test.py` (neu, 32 Tests): alle prüfbaren Typen, Nummern, Stand-Vergleich je Typ, Zugriff, schädlicher Text.
- Das Blatt baut mit einer **eigenen Ausgabe** von `seite.py`. Der Seitenbau merkt sich Bilder in Modul-Variablen; ein gleichzeitig laufender echter Bau darf nie Platzhalterbilder abbekommen.

**App**
- `GET /api/admin/werkzeugkiste/ablaeufe/:id/loesungen` (nur eigenes Material) und `GET /api/admin/werkzeugkiste/regal/:id/loesungen` (Sichtbarkeit über `regal_anpassen_quelle`).
- `src/lib/werkzeugkiste-loesungen.ts` (Typen, Hinweissätze, Dateiname), `-loesungen-server.ts` (Kern-Aufruf), `ladeLoesungen()` in `werkzeugkiste-api.ts` für die Oberfläche.
- `loesungen.test.ts` (18 Tests). Keine Migration, kein neuer Eintrag in den Freigabelisten.

**Abweichungen vom Tech Design**
1. **Bilder stammen aus der fertigen Datei** statt aus Einlesung oder Bilder-Auszug. Das Skript der Urheberin oder des Urhebers wird so gar nicht angefasst. Folge: Fehlt die Datei oder hat sie einen anderen Stand, zeigt das Blatt die Legende ohne Bild (mit Hinweis).
2. **Formatierter Text strenger als geplant:** nur harmlose Elemente ohne Attribute, also ohne Farben. Bilder in Lehrertexten (z. B. in einer Musterlösung) erscheinen als „[Bild: …]“, Zeichnungen (SVG) fallen weg.
3. **Rückmeldungen bei Richtig/Falsch** kommen aus dem Inhalt, nicht aus der Datei (siehe Fund 1).
4. **Auswahl ohne richtige Antwort:** „Keine Lösung hinterlegt“, obwohl die Einheit still die erste Antwort gelten lässt.
5. **Grenze des Stand-Vergleichs:** Er prüft Fragen und Lösungen, nicht jedes Wort (z. B. keine Rückmeldungen). Wird eine Frage nur gekürzt, fällt das nicht auf; die Lösung stimmt dann trotzdem.

**Geprüft:** Kern-Tests grün, App 5144 Tests grün, `tsc` und `build` ohne Fehler. Am echten Heft 2 (56 Aufgaben): gleiche Anzahl und letzte Nummer wie die Einheit, kein Hinweis. **Nicht im Browser geprüft.** Beispielblatt mit allen Katalog-Typen: [proj136-loesungsblatt.html](../docs/vorschau/proj136-loesungsblatt.html).

**Alte Fehler im Seitenbau, dabei gefunden (nicht behoben, betreffen Schüler)**
1. **Richtig/Falsch:** Ist die Aussage falsch, vertauscht die Einheit die Rückmeldungen. Wer „Wahr“ klickt, liest „Noch nicht. Richtig – …“.
2. **Lücken mit `&`, Anführungszeichen, `<` oder `>`** lassen sich nicht lösen: Als Lösung ist die maskierte Form (`Müller &amp; Co`) hinterlegt, verglichen wird mit dem getippten Text. Bei „Wörter ziehen“ steht die maskierte Form sichtbar auf dem Wort.

---

**Nachtrag 2026-11-30: beide Fehler behoben und live (Kern-Commit `5fba6ad`, `dpl_6Ex9mcYC7VwMXHG36zgqCZPcx8nD`; Zurückrollen: `werkzeugkiste-kern-gqoyvhz9u`; Health ok, POST ohne Kennwort 401; kein Browser-Test).** `seite.py`: Lösungen, Wörter und Tipps stehen unmaskiert in den Lösungsdaten; die Rückmeldungen bei Richtig/Falsch sind nach Knopf-Nummer geordnet. Auch Rückmeldungen (Auswahl, Fallakte) und die Einheit der Schätzrunde zeigten bisher `&amp;`/`&quot;` sichtbar an, ebenfalls behoben. `loesungsblatt.py` vergleicht entmaskiert, damit ältere Dateien nicht als „anderer Stand“ gelten. Neu: `kern_maskierung_test.py` (10 Tests). 472 Kern-Tests, davon 2 schon vorher rot (`kern_recht_test.Schnittstelle`). Gebaute Seite vor und nach der Korrektur in jsdom bedient. Bereits erzeugte Dateien ändern sich erst, wenn sie neu gebaut werden.

---

## Implementation Notes (Frontend, 2026-11-29, Sonnet)

**Stand:** Oberfläche gebaut, nicht committet, nicht deployt, **nicht im Browser geprüft**.

- `src/components/werkzeugkiste/loesungen-dialog.tsx` (neu): großer Dialog, am Handy Vollbild. „Lösungsdatei herunterladen“ (Hauptaktion, speichert das angezeigte Blatt ohne zweiten Abruf) und „Drucken“ (aktiv, sobald der Rahmen geladen ist; druckt nur den Rahmen). Hinweise im Fenster, Laden, Fehler mit Tipp und „Erneut versuchen“. Eingehängt nur, solange offen, deshalb bei jedem Öffnen frisch.
- Rahmen: `sandbox="allow-same-origin allow-modals"`, kein Skript-Recht. `allow-modals` braucht der Druckdialog.
- „Meine Materialien“, ⋯-Menü: Bei Interaktiven Seiten ersetzt „Lösungen ansehen“ die Vorschau. H5P: gesperrt „Nur bei Interaktiver Seite“ (Vorschau bleibt). Nie übernommene eigene Seite: gesperrt „Erst Änderungen übernehmen“. Andere Formate: kein Eintrag.
- Regal: eigener Knopf „Lösungen ansehen“ über „Herunterladen“; bei H5P stattdessen der Grund als kleiner Text.
- „Interaktiv“ entscheidet `istEditierbar`, dieselbe Regel wie auf dem Server.
- Schritt „Fertig“ im Ablauf ist unverändert (dort weiter „Vorschau ansehen“); laut Aufbau-Skizze gibt es die neue Aktion nur in „Meine Materialien“ und im Regal.
- Tests: `loesungen-dialog.test.tsx` (neu, 5), dazu 4 in „Meine Materialien“ und 1 im Regal. Gesamt 5154 grün, `tsc` und `build` ohne Fehler, ESLint ohne Fehler.

**Für QA im Browser:** Drucken (Chrome, Safari, Handy), Herunterladen und Datei offline per Doppelklick öffnen, Dialog am Handy, hell und dunkel.

---

## QA Test Results

**Geprüft:** 2026-11-29 · **Modell:** Opus · **Stand:** nicht committet (App `main`, Kern `vercel-kern`)
**Wie:** Code-Durchsicht, automatische Tests, eigene Angriffs-Skripte gegen den Kern, ältere Kern-Fassungen aus der Git-Historie, Lösungsblatt als lokale Datei in Chrome (Breite 820 und 500, Druck als PDF).
**Nicht geprüft:** die App im Browser (kein Dev-Server und kein Playwright auf diesem Rechner), Safari, Firefox, echtes Handy, echte Datenbank. Es gibt deshalb auch keinen E2E-Test.

### Automatische Tests
- App: 5154 Tests grün, `tsc` ohne Fehler, `build` ohne Fehler. `npm run lint` bricht wegen der bekannten ESLint-Einstellung ab; die geänderten Dateien einzeln sind sauber.
- Kern: alle 17 Testdateien grün.
- Neu: `Sonderzeichen` in `kern_loesungsblatt_test.py` (12 Sonderzeichen-Fälle × 30 Aufgaben). Den Fall BUG-2 deckt er bewusst noch nicht ab.

### Acceptance Criteria
| # | Kriterium | Ergebnis |
|---|---|---|
| 1 | Aktion in „Meine Materialien“ und Regal | ✅ Test |
| 2 | Zugriff nur für Berechtigte | ✅ Test und Durchsicht der Datenbankfunktion (Lehrer-Rolle, Stufe, Entnahme, Besitzer noch Lehrkraft); nicht gegen die echte Datenbank |
| 3 | Alle Aufgaben, Reihenfolge, Nummer, Frage, Lösung | ✅ mit Einschränkung BUG-4 |
| 4 | Feste Reihenfolge, Lösung lesbar | ✅ |
| 5 | Nur lesen | ✅ kein Schreibzugriff in beiden Abrufen |
| 6 | Drucken | ✅ Blatt als PDF aus Chrome, hell, Aufgaben nicht zerteilt · ⚠️ Knopf im Fenster nicht im Browser geprüft |
| 7 | Lösungsdatei, offline | ✅ lokal geöffnet, lädt nichts nach · ⚠️ Herunterladen selbst nur per Test |
| 8 | Als „Lösungen“ benannt, ohne Namen | ✅ |
| 9 | Sie-Form | ✅ feste Texte des Blatts (Texte der Einheit stehen, wie sie sind) |
| 10 | Gespeicherte Einheiten | ✅ siehe unten |

**10 von 10 bestanden**, zwei davon mit offener Browserprüfung.

**Bestandseinheiten:** 25 ältere Fassungen des Seitenbaus (21.09.–29.11.) bauten alle Typen, die es damals gab, und dazu Heft 2. Das Blatt zeigte jeweils genau, was die Datei prüft, z. B. bei mehreren richtigen Antworten vor PROJ-128 nur die eine. „Anderer Stand“ erschien nur bei echten Unterschieden: Zusatzwörter vor dem 17.11., neue Fragetypen im Video vor PROJ-128 und Heft 2 in zwei Fassungen vom 21.09. (52 statt 56 Aufgaben). Drei noch ältere Fassungen ließen sich nicht ausführen.

### Edge Cases
- ✅ Ohne Inhalt · ohne Lösung · ohne richtig/falsch · mehrere richtige Antworten · zurückgenommene Freigabe · H5P · Datei fehlt oder kaputt · nie übernommene eigene Seite
- ⚠️ Material geändert, aber nicht neu gebaut: BUG-1, BUG-3

### Sicherheit (Red Team)
- ✅ Fremdes Material, Azubi, nicht angemeldet, ungültige Nummer: 404/403/401, der Kern wird nicht gefragt
- ✅ Schädlicher Text in Titel, Frage, Antwort, Rückmeldung, Musterlösung: kein Skript, kein Ereignis, kein ausgebrochenes Element. CSP im Dokument, Rahmen ohne Skript-Recht
- ✅ Nach außen nur sechs Felder, kein Besitzer, keine Antwort, keine Speicheradresse. `no-store`
- ✅ Größe: 400 offene Fragen 0,9 MB in 1 s, zwölf große Bilder 1,0 MB
- ℹ️ Kein eigenes Abruflimit, wie bei den übrigen Werkzeugkiste-Abrufen
- ℹ️ Absichtlich kaputter Text (20.000 × `<a `) braucht über 8 s, schon im bestehenden Seitenbau (Altlast), ebenso im Blatt. Nur eine Lehrkraft kann das bei eigenem Material auslösen; im Regal trifft es den Abruf der Kollegen

### Bugs

#### BUG-1: Richtig/Falsch mischt zwei Stände
- **Severity:** Medium
- **Schritte:** Die Datei hat „CMR gilt immer.“ mit Lösung Falsch. Per KI ein Kapitel ersetzen, das die Aussage auf Wahr setzt und die Rückmeldung anpasst. Nicht neu bauen (Status bleibt „fertig“). „Lösungen ansehen“.
- **Erwartet:** Hinweis „anderer Stand“ und ein Stand.
- **Tatsächlich:** kein Hinweis, „✓ Falsch – Genau, CMR gilt IMMER.“ Richtig kommt aus der Datei, die Rückmeldung aus dem Inhalt (Abweichung 3). Das verletzt „Das Blatt mischt nie beide Stände“ und kann an Schüler gehen.
- **Priorität:** vor dem Livegang. Genügen würde: bei Richtig/Falsch auch die Lösung vergleichen.

#### BUG-2: „Wörter markieren“ mit einem einzelnen Sternchen meldet fälschlich „anderer Stand“
- **Severity:** Low
- **Schritte:** Text „Die *rote* Ampel, 5 * 3“, frisch bauen, Lösungen ansehen.
- **Tatsächlich:** Hinweis erscheint immer, Neubauen hilft nicht, und **alle** Bilder der Einheit fehlen. Ursache: `_stuecke` entfernt alle Sternchen, die Seite behält das einzelne. Die Lösungen stimmen.
- **Priorität:** vor dem Livegang sinnvoll (kleine Änderung).

#### BUG-3: Geänderte Texte ohne Hinweis
- **Severity:** Low
- **Tatsächlich:** Kein Hinweis, wenn nur die Musterlösung gekürzt oder entfernt wurde (das Blatt sagt dann „Keine Lösung hinterlegt“, die Einheit zeigt sie noch), ebenso bei Fallakten-Urteil und Kapitelname. Bei Auswahl gilt dasselbe für eine korrigierte richtige Antwort; dort zeigt das Blatt bewusst die Datei.
- **Priorität:** später

#### BUG-4: Musterlösung nur aus Zeichnung oder Formel gilt als „Keine Lösung hinterlegt“
- **Severity:** Low
- **Tatsächlich:** SVG und MathML fallen weg (SVG dokumentiert). Besteht die Lösung nur daraus, steht dort fälschlich „Keine Lösung hinterlegt“. Nach einem offenen `<textarea>`, `<style>` oder `<title>` fehlt der Rest der Lösung still.
- **Priorität:** später, z. B. „[Zeichnung: siehe Einheit]“

#### BUG-5: Aufgabenstellung fehlt ohne eigene Beschreibung
- **Severity:** Low
- **Tatsächlich:** Die Einheit zeigt einen Standardsatz („Bringen Sie die Einträge in die richtige Reihenfolge.“), das Blatt nur den Typ. Ebenso fehlen Titel der Fallakte, Hinweis je Trainer-Gruppe und Quelle der Schätzrunde.
- **Priorität:** später

#### BUG-6: Zwei Quizze an derselben Marke
- **Severity:** Low
- **Schritte:** Kapitel 1 mit unbrauchbarem `question_set` auf Kapitelebene, Kapitel 2 ohne eigene Blöcke, aber mit `question_set`.
- **Tatsächlich:** Das Quiz aus Kapitel 2 wird Kapitel 1 zugeordnet und steht leer da, mit Hinweis „anderer Stand“. Laut Vorgabe an die KI kommt `question_set` auf dieser Ebene nur im Abschluss vor.
- **Priorität:** bei Gelegenheit

### Behoben (2026-11-30)
Alle sechs Befunde sind in `loesungsblatt.py` behoben, `seite.py` ist unverändert. Je Befund gibt es einen Test (Klasse `Befunde`).

| Bug | Lösung |
|---|---|
| 1 | Bei Richtig/Falsch (auch in Quiz und Video) zählt eine andere Lösung als anderer Stand. |
| 2 | Der Vergleich entfernt nur die Sternchen um einen Begriff, wie der Seitenbau. |
| 3 | Musterlösung, Fallakten-Urteil, freigegebener Fakt und Kapitelname werden verglichen. Bei Auswahl bleibt es wie im Tech Design: Es zählt die Datei, ohne Hinweis. |
| 4 | „[Zeichnung: siehe Einheit]“ bzw. „[Formel: siehe Einheit]“; nach einem offenen Element steht, dass der Rest fehlt. |
| 5 | Die Aufgabenstellung kommt aus der gebauten Seite, also auch deren Standardsatz. Fallakten-Titel, Trainer-Hinweis und Quelle der Schätzrunde stehen im Blatt. |
| 6 | Ein Quiz oder eine Zusammenfassung, die nicht gebaut wird, bekommt keinen fremden Abschnitt mehr. |

**Geprüft:** alle Kern-Tests grün; Fuzz mit Sonderzeichen ohne Befund; Vergleich mit den 25 ausführbaren alten Fassungen des Seitenbaus liefert vorher und nachher dasselbe Ergebnis.

**Nebenbefund (bestand schon vorher, offen):** Bei „Bilder-Reihenfolge“ mit einem Schritt, der nur aus einem fehlenden Bild besteht, meldet das Blatt „anderer Stand“.

### Ergebnis
- **Bugs:** 6 (0 Critical, 0 High, 1 Medium, 5 Low)
- **Sicherheit:** bestanden
- **Produktionsreif:** JA nach den Regeln (kein Critical/High). Empfehlung: BUG-1 und BUG-2 vorher beheben.
- **Vom Nutzer im Browser zu prüfen:** Drucken und Herunterladen im Fenster (Chrome, Safari, Handy), Vollbild am Handy, hell und dunkel.

---

## Deployment
- **Datum:** 2026-11-30
- **App:** https://spedilern.vercel.app, Commit `56d1742`, keine Migration
- **Kern:** https://werkzeugkiste-kern.vercel.app, Commit `e76ade2` (Zweig `vercel-kern`, per CLI). Zum Zurückrollen: `werkzeugkiste-kern-qluzmvbcy`
- **Geprüft:** Build „Ready“, neue Adressen ohne Anmeldung 401, Testanfrage an den Kern liefert ein Blatt
- **Offen (Browser):** Drucken und Herunterladen im Fenster (Chrome, Safari, Handy), Vollbild am Handy, hell und dunkel
