# PROJ-150: Für Azubis (Link) auch für Materialien aus dem Regal

## Status: Deployed
**Created:** 2026-12-07
**Last Updated:** 2026-12-07 (Umsetzung)

## Idee in einem Satz
Jede Lehrkraft kann zu einem Material, das sie im Regal sieht, einen eigenen Azubi-Link erzeugen, auch wenn eine Kollegin es erstellt hat. Der Link zeigt immer auf das Original und lebt nur so lange, wie das Material im Regal für sie sichtbar ist.

## Ausgangslage
- „Für Azubis (Link)“ (PROJ-67) gibt es nur für **eigene** Materialien. In der Datenbank darf heute nur die Besitzerin bzw. der Besitzer einen Link erzeugen, und je Material gibt es höchstens **einen** aktiven Link.
- Wer ein Kollegiums-Material mit der Klasse teilen will, muss heute erst „Kopie bearbeiten“ wählen und dann aus der Kopie einen Link machen. Das sind viele Schritte, und in „Meine Materialien“ entsteht eine Kopie, die man nie bearbeiten wollte.

## Entscheidungen (mit dem Nutzer geklärt, 2026-12-07)
- **E1 – Link zeigt aufs Original:** Es wird nichts kopiert. Übernimmt die Besitzerin Änderungen, sehen die Azubis die neue Fassung. Nimmt sie das Material aus dem Regal, ist der Link aus.
- **E2 – Immer erlaubt:** Wer ins Regal teilt, erlaubt damit automatisch, dass Lehrkräfte, die das Material sehen, Azubi-Links dazu erzeugen. Es gibt keinen eigenen Schalter und keine Benachrichtigung. Die Azubi-Seite zeigt ohnehin keinen Namen (PROJ-67, E4).
- **E3 – Jede Lehrkraft hat ihren eigenen Link** (abgeleitet aus E1/E2): Erzeugen zwei Lehrkräfte einen Link zum selben Material, bekommt jede einen eigenen Code. Jede schaltet nur ihren eigenen ab und sieht nur ihre eigenen Aufrufe. Die Regel „höchstens ein aktiver Link“ gilt künftig **je Material und Lehrkraft**.
- **E4 – QR-Code für alle Azubi-Links:** Das Link-Feld zeigt bei eigenen und Regal-Links einen QR-Code.

## Dependencies
- Requires: PROJ-67 (Für Azubis (Link), öffentliche Auslieferung)
- Requires: PROJ-53 (Regal, Sichtbarkeitsregel `regal_darf_sehen`)
- Requires: PROJ-149 (Regal als Liste mit ⋯-Menü), die Zeile, in der der Menüpunkt steht
- Berührt: PROJ-60 (Konto löschen), PROJ-143 (Teilen-Dialog), PROJ-136/137 (Lösungen am Link)

## User Stories
- Als **Lehrkraft** möchte ich zu einem Material einer Kollegin direkt aus dem Regal einen Link für meine Azubis erzeugen, ohne erst eine Kopie anzulegen.
- Als **Lehrkraft** möchte ich meinen Link jederzeit wieder abschalten und später erneut kopieren können.
- Als **Lehrkraft** möchte ich im Regal sehen, zu welchen Materialien ich gerade einen Azubi-Link habe.
- Als **Besitzerin eines Materials** möchte ich, dass meine Azubi-Links und die meiner Kollegen die neue Fassung zeigen, wenn ich Änderungen übernehme.
- Als **Besitzerin** möchte ich, dass alle Links auf mein Material ausgehen, wenn ich es aus dem Regal nehme oder lösche, damit ich die Kontrolle behalte.
- Als **Super-Admin** möchte ich auch diese Links in der Link-Übersicht sehen und abschalten können.

## Acceptance Criteria

### A. Link erzeugen im Regal
- [x] Im ⋯-Menü einer Regal-Zeile (PROJ-149) steht **„Für Azubis (Link) …“**, wenn ein Link möglich ist: Interaktive Seite, fertige Datei vorhanden. Bei H5P und Materialien ohne Datei fehlt der Eintrag.
- [x] Der Eintrag steht auch im Ansehen-Fenster als Umriss-Knopf neben „Kopie bearbeiten“ und „Herunterladen“.
- [x] Bei **eigenen** Materialien („von dir“) öffnet der Eintrag denselben Link wie in „Meine Materialien“. Es entsteht kein zweiter Link.
- [x] Der Eintrag öffnet ein Fenster „Für Azubis (Link)“ mit dem Satz: „Jeder, der diesen Link hat, kann das Material öffnen. Der Link zeigt immer die aktuelle Fassung von <Name>. Nimmt <Name> das Material aus dem Regal, ist der Link aus.“ Darunter „Link erzeugen“ (grün) und „Abbrechen“.
- [x] Nach „Link erzeugen“ wird der Link angezeigt, in die Zwischenablage kopiert und „Link kopiert“ gemeldet. Das Fenster zeigt dann „Link kopieren“, QR-Code (wie bei eigenen Links), Aufrufe, letzter Aufruf und „Link abschalten“ (rot, mit `AlertDialog`).
- [x] Hat die Lehrkraft schon einen aktiven Link zu diesem Material, zeigt das Fenster gleich diesen Link. Es entsteht kein zweiter.
- [x] Der Code erfüllt dieselben Regeln wie in PROJ-67: mindestens 128 Bit Zufall, keine Material-ID und kein Name darin.

### B. Was die Azubis sehen
- [x] Der Link liefert die zuletzt übernommene Fassung des **Originals**, genau wie ein Link der Besitzerin: ohne Anmeldung, ohne Namen, `noindex`, Mengenbremse, ohne Skript und Antwort der KI.
- [x] Übernimmt die Besitzerin Änderungen („Änderungen übernehmen“), zeigen alle Links auf das Material beim nächsten Aufruf die neue Fassung.

### C. Wann der Link ausgeht (sofort, ohne Zwischenspeicher)
Ein Link einer Lehrkraft auf ein fremdes Material liefert „Dieser Link ist nicht mehr aktiv.“ (404), sobald einer dieser Fälle eintritt:
- [x] Die Besitzerin stellt das Material auf „Nur ich“ oder löscht es.
- [x] Die Moderation nimmt das Material aus dem Regal.
- [x] Die Lehrkraft sieht das Material nicht mehr, z. B. weil die Stufe von „Alle Lehrkräfte“ auf „Bereich“ oder „Ausgewählte“ geändert wurde und sie nicht mehr dazugehört.
- [x] Die Besitzerin oder die Lehrkraft mit dem Link verliert die Lehrer-Rolle. Ihr Konto wird gelöscht.
- [x] Wird das Material später wieder ins Regal gestellt, bleiben alte Links aus. Die Lehrkraft muss einen neuen erzeugen (wie bei PROJ-67: abgeschaltet heißt abgeschaltet).

### D. Überblick behalten
- [x] Im Regal trägt eine Zeile, zu der die Lehrkraft einen aktiven Azubi-Link hat, in der zweiten Titelzeile den Text „Link für Azubis an“. Das ist keine Pille.
- [x] Neuer Filter im Regal **„Für Azubis (Link)“**: Alle · Nur mit meinem Link (in der Adresse, Vorgabe „Alle“).
- [x] Die Link-Übersicht des Super-Admins (`LinkUebersicht`) zeigt auch diese Links mit Material, Besitzer des Materials, **Link von** (Lehrkraft, die ihn erzeugt hat), erzeugt am und Aufrufe. Jeder Link lässt sich dort abschalten.
- [x] Die Besitzerin sieht in „Meine Materialien“ weiterhin nur ihren eigenen Link (E2: keine Benachrichtigung). Im Teilen-Dialog steht unter „Fürs Kollegium (Regal)“ der Satz: „Wer das Material im Regal sieht, kann dazu einen Link für Azubis erzeugen.“
- [x] Der Lösch-Dialog und das Umstellen auf „Nur ich“ sagen: „Alle Links für Azubis zu diesem Material werden dabei abgeschaltet, auch die von Kolleginnen und Kollegen.“ Der zweite Teil erscheint nur, wenn es solche Links gibt.

### E. Lösungen (Abgrenzung zu PROJ-137)
- [x] Ein Link aus dem Regal gibt **keine** Lösungen frei. Gibt PROJ-137 später Lösungen am Link frei, gilt das nur für Links der Besitzerin, bis es anders entschieden wird.

### F. Hilfe
- [x] Der Hilfetext „Werkzeugkiste: Regal des Kollegiums“ bekommt die Aufgabe „Material aus dem Regal mit Azubis teilen“ (höchstens 5 Schritte, Knopfname **Für Azubis (Link) …** wörtlich). `hilfe-texte.test.ts` bleibt grün.

## Edge Cases
- **Zwei Klicks oder zwei Tabs gleichzeitig:** Es bleibt genau ein aktiver Link je Material und Lehrkraft.
- **Besitzerin hat selbst einen Link, Kollegin erzeugt einen:** zwei unabhängige Links. Schaltet die Besitzerin ihren ab, bleibt der der Kollegin an, solange das Material im Regal sichtbar ist.
- **Kollegin hat eine Kopie bearbeitet und will davon einen Link:** Das geht wie bisher in „Meine Materialien“. Das ist ein eigener Link auf die Kopie und hängt nicht am Original.
- **Original-Datei fehlt im Speicher:** Die Azubi-Seite zeigt „Dieser Link ist nicht mehr aktiv.“, im Regal steht im Fenster „Die Datei fehlt, der Link ist nicht aktiv.“
- **Besitzerin baut das Material im Baukasten um, übernimmt aber nicht:** Die Azubis sehen weiter die zuletzt übernommene Fassung.
- **Besitzerin ändert die Stufe von „Alle Lehrkräfte“ auf „Ausgewählte“ und nimmt die Kollegin mit auf:** Der Link der Kollegin bleibt an, denn sie sieht das Material weiterhin.
- **Lehrkraft verliert die Sichtbarkeit nur kurz** (Stufe hin und zurück): Ihr Link bleibt aus (siehe C).
- **Viele Lehrkräfte erzeugen Links auf ein beliebtes Material:** Die Mengenbremse gilt je Link. „Geladen“ im Regal zählt weiterhin nur Downloads, keine Link-Aufrufe.
- **Material wird umbenannt:** Die Links bleiben gleich, die Vorschau-Karte in Moodle oder WhatsApp zeigt den neuen Titel.

## Nicht in diesem Feature
- Benachrichtigung der Besitzerin über fremde Links oder deren Aufrufe (E2)
- Schalter „Kolleg:innen dürfen keine Links erzeugen“ (E2)
- Links, die eine stabile Kopie festhalten (E1, dafür gibt es „Kopie bearbeiten“)
- Lösungen am Link freigeben (PROJ-137)

## Technische Anforderungen
- Sicherheit: Die Sichtbarkeit wird **bei jedem Aufruf** neu geprüft (`regal_darf_sehen` der Lehrkraft, die den Link erzeugt hat, plus Freigabe nicht entnommen, plus Lehrer-Rolle beider Personen). Es gibt keinen Zwischenspeicher, der einen abgeschalteten Link noch ausliefert.
- Die Regal-Regeln selbst bleiben unverändert. Nur das Erzeugen eines Links wird um „sieht das Material im Regal“ erweitert.
- Die öffentliche Seite läuft weiterhin isoliert vom App-Kontext (wie PROJ-67).

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Überblick
Es entsteht **kein neues System**. Der Azubi-Link aus PROJ-67 (Tabelle der Links, öffentliche Seite `/s/<code>`, Mengenbremse, Link-Übersicht) wird so erweitert, dass ein Link auch von einer Lehrkraft stammen darf, der das Material nicht gehört. Die Regal-Regeln (wer sieht was) bleiben gleich. Sie werden nur zusätzlich **für eine bestimmte Person** abfragbar, nicht bloß für die gerade angemeldete.

Zwei Arten von Links, die sich allein daraus ergeben, wer ihn erzeugt hat:

| | Eigener Link | Regal-Link |
|---|---|---|
| Wer erzeugt | Besitzerin des Materials | jede andere Lehrkraft, die das Material im Regal sieht |
| Hängt am Regal? | nein (wie heute, PROJ-67) | ja, an genau **dieser** Freigabe |
| Geht aus, wenn … | Besitzerin schaltet ab, Material gelöscht, Rolle weg | zusätzlich: Material aus dem Regal, entnommen, Lehrkraft sieht es nicht mehr, Lehrkraft oder Besitzerin verliert die Rolle |

So erfüllt sich A3 („bei eigenen Materialien derselbe Link wie in Meine Materialien“) von selbst: Die Besitzerin bekommt im Regal ihren eigenen Link, weil die Regel „höchstens ein aktiver Link“ künftig je **Material und Ersteller** gilt.

### A) Oberfläche (Bausteine)

```
Regal (PROJ-149, regal-reiter)
+-- Filterleiste
|   +-- Von (Hauptfilter, unverändert)
|   +-- Filter-Fenster: Fach · Werkzeug · NEU „Für Azubis (Link)“: Alle | Nur mit meinem Link
+-- Liste (AdminList)
|   +-- Zeile
|       +-- Titel, 2. Zeile: … · NEU „Link für Azubis an“ (Text, keine Pille)
|       +-- ⋯-Menü: Lösungen ansehen · Herunterladen · Kopie bearbeiten · NEU „Für Azubis (Link) …“
+-- Ansehen-Fenster
|   +-- Kopie bearbeiten · Herunterladen · NEU „Für Azubis (Link) …“ (Umriss)
+-- NEU: Fenster „Für Azubis (Link)“ (bestehender LinkDialog, Quelle „Regal“)
    +-- Erklärsatz mit dem Namen der Besitzerin (nur bei fremdem Material)
    +-- vorher: „Link erzeugen“ (grün) · „Abbrechen“
    +-- nachher: Link-Feld · „Link kopieren“ · QR-Code · Aufrufe · letzter Aufruf · „Link abschalten“ (rot → AlertDialog)
    +-- Datei fehlt: „Die Datei fehlt, der Link ist nicht aktiv.“

Teilen-Dialog (PROJ-143)
+-- Abschnitt „Fürs Kollegium (Regal)“: NEU Satz „Wer das Material im Regal sieht, kann dazu einen Link für Azubis erzeugen.“
+-- Umstellen auf „Nur ich“: Hinweis auf fremde Links (nur, wenn es welche gibt)

Meine Materialien – Lösch-Rückfrage: gleicher Hinweis auf fremde Links

Link-Übersicht des Super-Admins (link-uebersicht)
+-- Spalten: Material (2. Zeile Werkzeug) · Besitzer · NEU „Link von“ · Erzeugt · Aufrufe; Abschalten wie bisher
```

- **Ein Link-Baustein für beide Wege:** Das bestehende Link-Feld (`LinkFeld`/`LinkDialog`) bekommt eine Angabe, woher es kommt (eigenes Material oder Regal-Eintrag). Aussehen, Wörter und Abschalten bleiben gleich. Es wird keine zweite Optik gebaut.
- **Das Regal-Fenster fragt vor dem Erzeugen** („Link erzeugen“ / „Abbrechen“). Bei eigenen Materialien verhält es sich genau wie in Meine Materialien.
- **QR-Code (E4, mit dem Nutzer geklärt 2026-12-07):** Eigene Azubi-Links hatten bisher **keinen** QR-Code. Er kommt jetzt in das gemeinsame Link-Feld, gilt also für eigene und Regal-Links (`qrcode.react` ist schon installiert, siehe Leistungsnachweis).
- Die Zeile und das Menü kennen den Link-Stand aus der Regal-Liste. Nach Erzeugen oder Abschalten wird nur die betroffene Zeile aktualisiert (wie bei Meine Materialien).

### B) Daten (in Worten)

**Link (bestehende Tabelle, erweitert)**
- Code, Material, **Ersteller** (bisher immer die Besitzerin, künftig jede Lehrkraft), erzeugt am, abgeschaltet am/von, Aufrufe, letzter Aufruf: wie bisher
- NEU: **Regal-Freigabe**, an der der Link hängt. Bei eigenen Links leer, bei Regal-Links immer gefüllt.
- Regel neu: höchstens **ein aktiver Link je Material und Ersteller** (bisher: je Material). Auch zwei gleichzeitige Klicks ergeben nur einen Link.
- Bestehende Links sind alle eigene Links und bleiben unverändert gültig.

**Regal-Liste (bestehende Abfrage, erweitert)**
- je Zeile NEU: „ich habe einen aktiven Link“ (ja/nein) und „Link möglich“ (Interaktive Seite mit Datei)
- NEU: optionaler Filter „nur mit meinem Link“. Ohne Angabe verhält sich die Liste wie heute, die ausgerollte App läuft also weiter (wie bei PROJ-149).

**Für die Besitzerin:** Anzahl aktiver fremder Links zu einem eigenen Material (nur eine Zahl, keine Namen, E2). Damit entscheiden Lösch-Rückfrage und „Nur ich“, ob der Zusatzsatz erscheint.

**Link-Übersicht:** liefert zusätzlich den Namen der Person, die den Link erzeugt hat. „Besitzer“ ist künftig ausdrücklich die Besitzerin des Materials.

Alles bleibt in Supabase, es gibt keine neue Tabelle.

### C) Wann ein Regal-Link ausgeht – zwei Sicherungen

1. **Prüfung bei jedem Aufruf** (öffentliche Seite): Der Link liefert nur, wenn die Freigabe, an der er hängt, noch existiert und nicht entnommen ist, die Erstellerin das Material laut Regal-Regel **jetzt** sieht und beide noch eine Lehrer-Rolle haben. Kein Zwischenspeicher, das Ergebnis gilt sofort.
2. **Endgültiges Abschalten** (damit „aus“ auch aus bleibt, C letzter Punkt und Edge Case „Stufe hin und zurück“): Die Datenbank schaltet Regal-Links dauerhaft ab, sobald
   - die Freigabe gelöscht („Nur ich“) oder entnommen wird. Wird sie später wieder zugelassen oder neu geteilt, bleiben die alten Links aus. Ein neues Teilen erzeugt ohnehin eine neue Freigabe.
   - sich Stufe, Bereiche oder ausgewählte Personen der Freigabe ändern und die Erstellerin dadurch nichts mehr sieht.
   - sich die Fächer bzw. der Bereich einer Lehrkraft ändern und sie das Material dadurch nicht mehr sieht.
   - die Besitzerin oder die Erstellerin die Lehrer-Rolle verliert (der Auslöser aus PROJ-67 wird auf „Besitzerin des Materials“ erweitert).
   - Konto gelöscht: Die Links verschwinden mit dem Konto bzw. mit dem Material (wie heute).

Die Aufruf-Prüfung allein würde einen Link wieder aufleben lassen, wenn die Sichtbarkeit zurückkommt. Das endgültige Abschalten allein könnte einen Fall übersehen. Deshalb gibt es beide.

### D) Schnittstellen (neu bzw. erweitert)
- **NEU** Link zu einem Regal-Eintrag: lesen, erzeugen, abschalten. Angesprochen über den Regal-Eintrag, nicht über das Material, weil die Lehrkraft das Material selbst nicht lesen darf. Nur angemeldete Lehrkräfte; jede sieht und schaltet nur ihren eigenen Link.
- **Erweitert** Regal-Liste: neuer Filter, neue Felder (siehe B).
- **Erweitert** Link-Übersicht des Super-Admins: Spalte „Link von“.
- **Erweitert** Teilen- und Lösch-Ablauf in Meine Materialien: Zahl der fremden Links für den Zusatzsatz.
- **Unverändert** die öffentliche Seite `/s/<code>`. Sie holt die Datei schon heute über die Besitzerin des Materials, nicht über den Ersteller des Links. Nur die Nachschlag-Prüfung dahinter wird strenger (C1).

### E) Begründete Entscheidungen
- **Erweitern statt zweite Link-Art bauen:** Eine Tabelle, eine öffentliche Seite, eine Übersicht, eine Mengenbremse. Die Admin-Übersicht und das Abschalten funktionieren damit für beide Arten ohne Doppelarbeit.
- **Regal-Regel einmal, nur „für Person X“ abfragbar:** Die öffentliche Seite hat keine angemeldete Person. Die bestehende Regel wird so umgebaut, dass sie eine Person übergeben bekommt. Das Regal ruft sie wie bisher mit „ich“ auf. So bleibt es bei **einer** Stelle, die über Sichtbarkeit entscheidet (PROJ-53).
- **Link hängt an der Freigabe, nicht nur am Material:** Damit ist ein neu geteiltes Material automatisch ein neuer Fall, und alte Links bleiben aus (C, letzter Punkt).
- **Rechte in der Datenbank, nicht in der Oberfläche:** Erzeugen prüft dort „sieht das Material im Regal“, „Interaktive Seite mit Datei“ und „Lehrer-Rolle“. Die öffentliche Nachschlag-Funktion bleibt nur mit dem Server-Schlüssel aufrufbar.
- **Lösungen (E):** Ein Regal-Link gibt nie Lösungen frei. PROJ-137 muss später „nur eigene Links“ berücksichtigen. Das ist in der Spec von PROJ-137 zu vermerken.
- **Zählen:** Aufrufe zählen je Link. „Geladen“ im Regal zählt weiter nur Downloads.

### F) Abhängigkeiten / Pakete
- Keine neuen Pakete. Für den QR-Code `qrcode.react`, bereits installiert.
- Eine Datenbank-Änderung (mit Rückweg), die die Link-Tabelle, die Regal-Regel „für Person X“, die Regal-Liste, die Link-Übersicht und die Abschalt-Auslöser erweitert.

### G) Tests (Plan)
- Datenbank-Logik: Erzeugen nur bei Sichtbarkeit; je Lehrkraft ein Link; eigener Link = derselbe wie in Meine Materialien; alle Ausgeh-Fälle aus C inklusive „Stufe hin und zurück“ und „neu geteilt“.
- Schnittstellen: ohne Anmeldung 401; fremde Lehrkraft ohne Sichtbarkeit bekommt 404; nur der eigene Link wird abgeschaltet.
- Oberfläche: Menüpunkt nur bei Interaktiver Seite mit Datei; Fenster vorher/nachher; Text „Link für Azubis an“; Filter in der Adresse; Zusatzsatz nur bei fremden Links; Hilfetext-Test.

## Umsetzung (Frontend + Backend)

**Datenbank** (`supabase/migrations/20261207b_proj150_regal_links.sql`, live eingespielt als `proj150_regal_links`, Rückweg `…_down.sql`):
- `werkzeug_links.freigabe_id` (Regal-Link hängt an genau einer Freigabe), Eindeutigkeit jetzt je Material **und** Ersteller.
- `regal_darf_sehen_fuer(freigabe, person)` / `regal_in_bereich_fuer(bereich, person)`: die bestehende Regel für eine bestimmte Person. `regal_darf_sehen` und `regal_in_bereich` rufen sie mit „ich“ auf (Verhalten unverändert). Beide sind nicht direkt aufrufbar.
- `regal_link_lesen / _erzeugen / _abschalten(freigabe)`: bei eigenem Material derselbe Link wie in Meine Materialien (`link_lesen`/`link_erzeugen`/`link_abschalten`).
- `link_nachschlagen` prüft bei jedem Aufruf zusätzlich die Rolle der Besitzerin und bei Regal-Links Freigabe + Sichtbarkeit der Erstellerin.
- Endgültiges Abschalten: `BEFORE DELETE` auf `regal_freigaben` (Nur ich, Löschen, Wieder zulassen) und aufgeschobene Abgleiche (am Ende der Transaktion) auf Freigabe, Bereiche, Personen, `teacher_subject_assignments` und `profiles` (Rolle, Bereich). Rollenentzug schaltet auch fremde Links auf Materialien der Person ab.
- `link_fremde_anzahl(material)`: nur die Zahl für die Besitzerin. `link_admin_liste` liefert `link_von_name` und `aus_regal`. `regal_liste` hat `link_moeglich`, `mein_link` und den Filter `p_nur_mein_link` (Vorgabe aus, ausgerollte App läuft weiter).
- Live geprüft (in zurückgerollten Transaktionen mit echten Konten): Erzeugen, zweimal erzeugen = derselbe Link, Besitzerin sieht nur ihren Link, Stufe hin und zurück → aus, Ausgewählte mit der Kollegin → bleibt an, Entnahme und Zulassen → aus, Abschalten, „Nur ich“ → aus (Besitzerlink bleibt), ohne Sichtbarkeit / Kahoot-Datei → Fehler, Fächer und Bereich ausgetragen → aus, Rollenentzug der Besitzerin → aus.

**Schnittstellen:** neu `GET/POST/DELETE /api/admin/werkzeugkiste/regal/:id/link` (prüft zusätzlich, ob die Datei im Speicher liegt: `dateiFehlt`; ohne Datei kein Erzeugen). `GET /ablaeufe/:id/link` liefert `fremdeLinks`. `GET /regal?link=mein`. Link-Übersicht mit „Link von“.

**Oberfläche:**
- `LinkFeld`/`LinkDialog` haben eine Quelle (eigen | regal). Aus dem Regal: Erklärsatz mit Namen, „Link erzeugen“ (grün) + „Abbrechen“, danach Link, „Link kopieren“, **QR-Code** (E4, jetzt auch bei eigenen Links), Aufrufe, „Link abschalten“. Fehlt die Datei: „Die Datei fehlt, der Link ist nicht aktiv.“
- Regal: ⋯-Menü „Für Azubis (Link) …“ (letzter Punkt, nur bei Interaktiver Seite mit Datei), dieselbe Aktion im Ansehen-Fenster (schließt es vorher), zweite Titelzeile „Link für Azubis an“, Filter „Für Azubis (Link)“ (`regal-link=mein`, Marke „Nur mit meinem Link“). Mit drei Filtern steht am Laptop nur noch „Von“ offen, Fach und Werkzeug im Filter-Fenster (Regel aus PROJ-139).
- Teilen-Dialog: Satz unter „Fürs Kollegium (Regal)“, Warnung bei „Nur ich“, wenn es fremde Links gibt. Lösch-Rückfrage nennt fremde Links. Link-Übersicht: Spalte „Link von“ („… (aus dem Regal)“).
- Hilfe „Regal des Kollegiums“: Aufgabe „Material aus dem Regal mit Azubis teilen“.

**Abweichung:** keine. Hinweis: Eine Stufen-Änderung, die eine Kollegin ausschließt, schaltet deren Link ebenfalls ab (C), der Teilen-Dialog warnt dafür aber nur bei „Nur ich“ (wie in der Spec).

## QA Test Results

**Datum:** 2026-12-07 · **Ergebnis:** bestanden, keine offenen Fehler (kritisch 0 · hoch 0 · mittel 0 · niedrig 0)

**Automatische Tests**
- Vitest: 424 Dateien, 5782 Tests grün. Neu: `regal-link.test.ts` (Schnittstelle: 401 ohne Anmeldung, 404 „nicht mehr im Regal“ auch bei kaputter ID, 409 bei fehlender Datei oder falschem Format, keine Kennung oder Speicherort der Besitzerin in der Antwort, `link=mein` und 400 bei unbekanntem Wert). Erweitert: `links.test.ts` (`fremdeLinks`), `regal.test.ts` (`link=mein`), `link-fuer-alle.test.tsx` (Regal-Fenster, QR, Teilen-Hinweise, Lösch-Hinweis, „Link von“), `regal-reiter.test.tsx` (Menüpunkt nur bei Interaktiver Seite mit Datei, Ansehen-Knopf, Zeilentext, Filter), `werkzeugkiste-regal-liste.test.ts`, `hilfe-texte.test.ts`.
- Playwright `tests/PROJ-150-azubi-link-aus-dem-regal.spec.ts`: 6 Tests grün (Regal-Link GET/POST/DELETE und `regal?link=mein` ohne Anmeldung 401 ohne Datenpreisgabe, Seite leitet zum Login, unbekannter Azubi-Link 404). PROJ-149-Spec weiter grün.
- `tsc` sauber. Lint: nur die 2 bekannten Fehler aus anderen Dateien (Shop-Test, Quizrunde), keiner aus PROJ-150.

**Datenbank (live, in zurückgerollten Transaktionen mit echten Konten)**
Alle Fälle aus C und die Edge Cases geprüft: zweimal erzeugen = derselbe Link (auch Ausgangspunkt für zwei Tabs, eindeutiger Index), Besitzerin- und Kollegen-Link unabhängig, Stufe hin und zurück → aus und bleibt aus, „Ausgewählte“ mit der Kollegin → bleibt an, Entnahme durch Moderation → aus, „Nur ich“ → aus (Besitzerlink bleibt), Bereich/Fächer ausgetragen → aus, Rollenentzug der Besitzerin → aus, ohne Sichtbarkeit oder bei Kahoot-Datei → Fehler.

**Oberfläche (Browser, Schnittstellen nachgestellt, 1440/768/375 px, hell und dunkel)**
- Kein seitliches Scrollen. Menüpunkt „Für Azubis (Link) …“ als letzter Punkt, bei Kahoot nicht vorhanden. Erklärsatz mit Namen wörtlich wie in der Spec.
- Nach „Link erzeugen“: Link in der Zwischenablage, „Link kopiert“, QR-Code auf weißem Grund, „Link abschalten“ 44 px hoch. Zeile zeigt danach „Link für Azubis an“.
- Aus dem Ansehen-Fenster: das Ansehen-Fenster schließt sich, es ist nur ein Dialog offen (kein Dialog im Dialog).
- Filter „Nur mit meinem Link“: Marke sichtbar, Adresse `regal-link=mein`. Link-Übersicht: „Herr Kollege (aus dem Regal)“.

**Sicherheit**
- Neue Schnittstelle prüft Anmeldung und Lehrer-Rolle; alle Regeln stehen zusätzlich in der Datenbank (SECURITY DEFINER, `…_fuer`-Funktionen nicht direkt aufrufbar). Code mit 128 Bit Zufall aus `link_erzeugen` (PROJ-67), keine IDs oder Namen. Regal-Links geben keine Lösungen frei. Die Besitzerin erfährt nur die Zahl fremder Links, keine Namen.

**Gefundene und behobene Fehler während der QA:** keine in der App. Nur Testskripte angepasst.

## Deployment

**Live seit 2026-12-07** auf https://spedilern.vercel.app und https://touristiklern.vercel.app, Deployment `dpl_83CR5SXwPESD4actyH45fmhDq116`, Commit `6dc449f` (zusammen mit dem Stand von PROJ-149 inkl. BUG-1). Die Datenbank-Änderung (`20261207b_proj150_regal_links`, live als `proj150_regal_links`) lief schon vorher und ist abwärtskompatibel: `regal_liste` hat die neue Angabe `p_nur_mein_link` mit Vorgabe „aus“. Keine neuen Umgebungsvariablen und keine neue Abhängigkeit (`qrcode.react` war schon da).

**Geprüft:** Produktions-Build lokal und auf Vercel grün, Aliase `spedilern.vercel.app` und `touristiklern.vercel.app` gesetzt, keine Laufzeitfehler in der ersten Stunde nach dem Ausrollen. Nicht geprüft: echter Aufruf eines Regal-Links mit Azubi-Handy (die Logik ist live in der Datenbank geprüft, siehe QA).

**Rollback:** Vercel → Deployments → `dpl_4SwTPCmZCinLTqb4FaYkuLassMGw` „Promote to Production“ (PROJ-149 ohne PROJ-150). Die Datenbank kann bleiben: Die alte App ruft `regal_liste` ohne die neue Angabe auf, und Regal-Links lassen sich dann nicht mehr erzeugen. Bestehende Regal-Links bleiben aber erreichbar, bis man sie in der Link-Übersicht abschaltet oder `20261207b_proj150_regal_links_down.sql` einspielt (schaltet Regal-Links ab und stellt die alten Funktionen wieder her).
