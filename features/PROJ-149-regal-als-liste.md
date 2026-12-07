# PROJ-149: Regal des Kollegiums als Liste – leichter finden

## Status: Deployed
**Created:** 2026-12-07
**Last Updated:** 2026-12-07 (Tech Design)

## Idee in einem Satz
Das Regal zeigt seine Materialien als ruhige Liste im Muster von „Meine Materialien“ (Tabelle am Laptop, Karten am Handy). Jede Zeile hat nur noch einen sichtbaren Knopf. Ein neuer Filter „Von“ trennt die eigenen geteilten Materialien von denen des Kollegiums.

## Ausgangslage (07.12.2026)
- Jedes Material ist eine große Karte (3 Spalten am Laptop) mit bis zu vier Umriss-Knöpfen untereinander: Ansehen, Lösungen ansehen, Herunterladen, Kopie bearbeiten. Dazu kommen Notiz, Werkzeug, Format, Fach, Besitzer, Datum und „x-mal geladen“.
- Wenige Einträge füllen schon den ganzen Bildschirm, Titel lassen sich schlecht vergleichen.
- Eigene geteilte Materialien („von dir“) stehen gemischt zwischen denen der anderen.
- PROJ-143 hatte „Regal als Liste statt Karten“ noch ausgeschlossen. Dieses Feature holt das nach.

## Entscheidungen (mit dem Nutzer geklärt, 2026-12-07)
- **E1 – Liste statt Karten:** Das Regal nutzt `AdminList` wie „Meine Materialien“ (ab 1024 px Tabelle, darunter Karten).
- **E2 – Leichter finden:** neuer Hauptfilter **„Von“**, sortierbare Spalten, Fach-Filter bleibt.

## Dependencies
- Requires: PROJ-53 (Regal des Kollegiums)
- Requires: PROJ-139 (Listen- und Filter-Muster `AdminList`, `AdminFilterBar`)
- Requires: PROJ-143 (Ansehen-Fenster im Regal)
- Requires: PROJ-136 (Lösungen ansehen)
- Wird ergänzt von: PROJ-150 (Für Azubis (Link) aus dem Regal), dessen Menüpunkt in dieselbe Zeile kommt

## User Stories
- Als **Lehrkraft** möchte ich viele Regal-Materialien auf einen Blick überfliegen, damit ich schnell sehe, ob etwas Passendes dabei ist.
- Als **Lehrkraft** möchte ich nur die Materialien der Kolleginnen und Kollegen sehen, ohne meine eigenen dazwischen.
- Als **Lehrkraft** möchte ich schnell sehen, was ich selbst ins Regal gestellt habe.
- Als **Lehrkraft** möchte ich nach Fach, Titel, Datum oder Beliebtheit sortieren, damit ich Neues und Bewährtes finde.
- Als **Lehrkraft am Handy** möchte ich das Regal ohne seitliches Scrollen und mit großen Tippflächen nutzen.

## Acceptance Criteria

### A. Liste
- [ ] Das Regal nutzt `AdminList`. Ab 1024 px ist es eine Tabelle, darunter sind es Karten. Gedruckt wird die Tabelle.
- [ ] Höchstens 5 Spalten in dieser Reihenfolge: **Material** (Titel, zweite Zeile: Werkzeug · Format), **Fach** (`FachKuerzel`, voller Name im `title`), **Von** („dir“ oder Name), **Geteilt** (relatives Datum, genaues Datum im `title`), **Geladen** („3-mal geladen“, „Noch nicht geladen“).
- [ ] Die Notiz steht nicht mehr in der Liste, sondern im Ansehen-Fenster unter dem Titel. Lange Titel werden mit `line-clamp` gekürzt, der volle Titel steht im `title`.
- [ ] „mit dir geteilt“ (namentlich freigegeben) erscheint als Text in der zweiten Titelzeile, nicht als Pille.
- [ ] Ein Klick auf den Titel öffnet das Ansehen-Fenster (wie der Knopf „Ansehen“). Bei H5P öffnet er nichts, der Titel ist dann kein Link.

### B. Aktionen je Zeile
- [ ] Sichtbar ist rechts nur der Umriss-Knopf **„Ansehen“** (Auge, Vorlesetext „Ansehen: <Titel>“). Bei H5P steht dort **„Herunterladen“**.
- [ ] Alles Weitere steht im **⋯-Menü** (`AdminRowActions`): „Lösungen ansehen“ (nur Interaktive Seite), „Herunterladen“ (nur mit Datei), „Kopie bearbeiten“ (nur fremde, anpassbare Materialien). PROJ-150 ergänzt hier „Für Azubis (Link) …“.
- [ ] Was bei einem Material nicht geht, fehlt im Menü. Es gibt keinen ausgegrauten Eintrag und keinen Erklärsatz in der Zeile. Ein Material ohne Datei zeigt im Ansehen-Fenster weiterhin „… keine Datei zum Herunterladen.“
- [ ] Die Aktionsspalte bleibt beim Scrollen stehen (`ws-table-actions`). In Karten stehen die Aktionen unten rechts.
- [ ] Das Ansehen-Fenster behält seine Knöpfe „Kopie bearbeiten“ und „Herunterladen“ unverändert.

### C. Finden
- [ ] Neuer Hauptfilter **„Von“** (`AdminSegmented`-Werte im Filter): **Alle** · **Kollegium** (alles außer den eigenen) · **Von mir**. Vorgabe: „Alle“. Er steht in der Adresse (`regal-von`).
- [ ] Die Filter „Fach“ und „Werkzeug“ bleiben. Am Laptop sind damit Hauptfilter plus „Filter (2)“ zu sehen, am Handy nur der Hauptfilter (Regel aus PROJ-139).
- [ ] Sortieren über die Spaltenüberschriften: Material (A–Z), Fach (A–Z, danach neueste), Geteilt (Vorgabe: neueste zuerst), Geladen (häufigste zuerst). Am Handy steht die Sortierung im Filter-Fenster. Die Sortierung steht in der Adresse, der bisherige Wert `regal-sort=geladen` gilt weiter.
- [ ] Die Suche (Titel oder Notiz) bleibt und steht nicht in der Adresse.
- [ ] Die Ergebniszahl lautet „N Materialien im Regal“ und erscheint erst nach dem Laden.
- [ ] „Mehr laden“ ab 30 Einträgen bleibt.

### D. Zustände
- [ ] Laden: `AdminLoadingState variant="table"` am Laptop, Karten-Skelett am Handy. Kein Drehkreis über die ganze Seite.
- [ ] Leer ohne Filter: `AdminEmptyState` wie heute („Noch nichts geteilt.“, „Zu Meine Materialien“).
- [ ] Leer wegen Filter: `AdminFilterEmpty`. Bei „Von mir“ ohne Treffer zusätzlich der Satz „Du hast noch nichts ins Regal gestellt.“
- [ ] Schnellsuche-Treffer (`?material=…`, PROJ-141) zeigen weiterhin nur diesen Eintrag (jetzt als Listenzeile) und „Ganzes Regal anzeigen“.
- [ ] Moderation (Umschalter Regal/Moderation für den Super-Admin) bleibt unverändert.

### E. Hilfe und Begriffe
- [ ] Der Hilfetext „Werkzeugkiste: Regal des Kollegiums“ beschreibt Ansehen, ⋯-Menü und den Filter „Von“. Knopfnamen stehen wörtlich so in der Oberfläche. `hilfe-texte.test.ts` und `begriffe.test.ts` bleiben grün, danach `npm run hilfe:leseseite`.

## Edge Cases
- **Sehr langer Titel oder Name:** wird mit „…“ gekürzt, der volle Text steht im `title`. Die Tabelle wird nie breiter als der Rahmen.
- **Material ohne Fach:** Die Spalte Fach zeigt „–“. Beim Sortieren nach Fach stehen diese Einträge am Ende.
- **Filter „Von mir“, Material wird gerade von der Moderation entnommen:** Die Zeile verschwindet beim nächsten Laden. Ansehen zeigt wie bisher „Dieses Material gibt es im Regal nicht mehr.“
- **Alter Link mit `regal-sort=geladen`** (Lesezeichen): Die Liste sortiert nach „Geladen“. Unbekannte Werte fallen auf „neueste“ zurück.
- **Filter „Von“ plus Fach ergibt nichts:** `AdminFilterEmpty` mit „Zurücksetzen“, die Liste verschiebt sich nicht.
- **Handy, Ansehen-Fenster offen und „Kopie bearbeiten“:** Das Fenster schließt sich vorher (nie Dialog im Dialog).
- **Super-Admin ohne eigene Materialien:** Der Filter „Von mir“ ist trotzdem wählbar und führt zum Leerzustand-Satz.

## Nicht in diesem Feature
- Vorschaubilder in der Liste
- Gruppierte Abschnitte je Fach mit Zwischenüberschriften. Sortieren nach Fach reicht vorerst. Ein Wunsch dazu wird nach dem Ausrollen geprüft.
- Neue Filter nach Stufe oder Klasse (Regal-Materialien haben dazu keine Angabe)
- Azubi-Link aus dem Regal → PROJ-150

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Kurz:** Fast alles ist Oberfläche. Auf dem Server bekommt die bestehende Regal-Abfrage **einen neuen Filter („Von“) und zwei neue Sortierungen** (Titel, Fach). Es gibt keine neue Tabelle, nur eine kleine Datenbank-Änderung an einer Funktion mit Rückweg.

### Was es schon gibt und was sich ändert
| Baustein | Heute | Mit PROJ-149 |
|---|---|---|
| Regal-Reiter (`regal-reiter.tsx`) | Karten-Raster, 4 Knöpfe je Karte | `AdminList` mit 5 Spalten, „Ansehen“ plus ⋯-Menü |
| Listen-Baustein `AdminList` (PROJ-139) | genutzt in „Meine Materialien“ u. a. | unverändert wiederverwendet |
| Sortierbare Kopfzeile `SortableTableHead` | genutzt in der Nutzerliste | wiederverwendet für 4 Spalten |
| Zeilenaktionen `AdminRowActions` | Bearbeiten-Symbol + ⋯ | „Ansehen“ als sichtbarer Knopf + ⋯ |
| Filterleiste `AdminFilterBar` + `useListFilters` | Fach, Werkzeug, Sortier-Auswahl | dazu Hauptfilter „Von“; Sortier-Auswahl nur noch im Filter-Fenster am Handy |
| Ansehen-Fenster (`ansehen-dialog.tsx`, PROJ-143) | Titel, „von …“, Vorschau, Knöpfe | zeigt zusätzlich die Notiz |
| Datenbankfunktion **Regal-Liste** | Suche, Fach, Werkzeug, Sortierung „neueste“ / „geladen“ | **neu:** Filter „Von“ (alle / Kollegium / mir) und Sortierung „Titel“ und „Fach“ |
| Regal-Schnittstelle (`GET …/werkzeugkiste/regal`) | reicht Filter durch | reicht auch „Von“ und die neuen Sortierungen durch (geprüfte Werteliste) |

### Aufbau der Oberfläche
```
Reiter „Regal des Kollegiums“
+-- (nur Super-Admin) Umschalter Regal / Moderation   ← unverändert
+-- Filterleiste
|   +-- Suche „Titel oder Notiz suchen“
|   +-- Hauptfilter „Von“: Alle · Kollegium · Von mir
|   +-- „Filter (n)“: Fach, Werkzeug (am Handy auch Sortierung)
|   +-- „Filter aktiv:“-Marken mit × und „Zurücksetzen“
+-- Liste (AdminList)
|   +-- Laptop ab 1024 px: Tabelle
|   |   +-- Material ↕ (Titel als Link → Ansehen; 2. Zeile: Werkzeug · Format · ggf. „mit dir geteilt“)
|   |   +-- Fach ↕   (Kürzel, voller Name beim Darüberfahren)
|   |   +-- Von      („dir“ oder Name)
|   |   +-- Geteilt ↕ (relativ, genaues Datum beim Darüberfahren)
|   |   +-- Geladen ↕
|   |   +-- Aktionen (bleibt stehen): [Ansehen] [⋯]
|   +-- Handy: Karten mit denselben Angaben, Aktionen unten rechts
|   +-- ⋯-Menü: Lösungen ansehen · Herunterladen · Kopie bearbeiten (je nur, wenn möglich)
+-- „Mehr laden“ (ab 30 Einträgen)
+-- Zustände: Laden (Tabellen-Skelett) · Leer · Leer wegen Filter · Fehler
+-- Ansehen-Fenster (bestehend) + Notiz
+-- Lösungen-Fenster (bestehend)
+-- Rückfrage „Du hast davon schon eine Kopie“ (bestehend)
```

### Daten
Keine neuen Daten. Jede Zeile kommt wie bisher aus der Regal-Liste: Titel, Werkzeug, Format, Fach, Notiz, Name der Besitzerin, „von mir“, „mit mir geteilt“, Datei vorhanden, anpassbar, Zahl der Downloads und Datum. Die Sichtbarkeit entscheidet weiterhin allein die Datenbank (`regal_darf_sehen`). Daran ändert sich nichts.

**Neue Einstellungen in der Adresse** (wie bei allen Listen, PROJ-139):
- `regal-von` = `kollegium` | `mir` (fehlt = Alle)
- `regal-sort` = `titel` | `fach` | `geladen` (fehlt = neueste). Der alte Wert `geladen` gilt weiter, Lesezeichen funktionieren also.

### Entscheidungen und Begründung
1. **Filtern und Sortieren auf dem Server, nicht im Browser.** Das Regal lädt seitenweise (30 Einträge, dann „Mehr laden“). Im Browser zu sortieren hieße, nur die erste Seite zu ordnen. Das sähe richtig aus, wäre aber falsch. Deshalb erweitert die Datenbank-Funktion ihre bestehende Sortier- und Filterlogik.
2. **Feste Richtung je Spalte statt Auf/Ab-Umschalten.** Titel und Fach von A bis Z, Geteilt neueste zuerst, Geladen häufigste zuerst. Ein zweiter Klick ändert nichts. Das hält die Adresse einfach, und „Z bis A“ braucht im Regal niemand. Die Kopfzeile zeigt den Pfeil der aktiven Spalte (`aria-sort`).
3. **„Von“ als Hauptfilter.** Das ist die häufigste Frage („Was haben die anderen?“). Er ist deshalb auch am Handy sichtbar. Fach und Werkzeug wandern ins Filter-Fenster, wie es die Filter-Regel für drei Filter vorsieht.
4. **Nur „Ansehen“ sichtbar, Rest im ⋯-Menü.** Das folgt der Regel „Aktionen in Zeilen sind Umriss, höchstens ein sichtbarer Knopf plus ⋯“ (PROJ-83/135). Die Knöpfe im Ansehen-Fenster bleiben, weil man dort nach dem Ansehen entscheidet.
5. **Funktion mit neuer Unterschrift, alte entfernt.** Die Datenbank-Funktion bekommt einen zusätzlichen Eingang „Von“ mit Vorgabe „alle“. Die alte Fassung wird ersetzt, damit es nicht zwei gleichnamige Funktionen gibt. Die Schnellsuche (`schnellsuche/_lib/gruppen.ts`) und die Einzeltreffer-Suche rufen die Funktion weiter ohne „Von“ auf und verhalten sich unverändert. Für die Datenbank-Änderung gibt es eine Rückweg-Datei.
6. **Kein neues Paket.** Alles ist mit vorhandenen Bausteinen gebaut (`AdminList`, `AdminFilterBar`, `SortableTableHead`, `AdminRowActions`, shadcn `DropdownMenu`).

### Vorbereitung für PROJ-150
Das ⋯-Menü wird so gebaut, dass PROJ-150 den Eintrag „Für Azubis (Link) …“ und den Zeilentext „Link für Azubis an“ ohne Umbau ergänzen kann.

### Tests
- Unit: Spalten- und Menü-Regel (welcher Eintrag bei welchem Material), Auslesen der Adress-Einstellungen inkl. altem `regal-sort=geladen`, Prüfung der neuen Werte in der Schnittstelle.
- Schnittstelle: „Von“ und Sortierung werden durchgereicht, ungültige Werte → 400.
- E2E: Regal am Laptop als Tabelle, am Handy als Karten; Filter „Von mir“; Sortieren nach Titel; „Ansehen“ öffnet das Fenster.

### Reihenfolge beim Bauen
1. Datenbank: Regal-Liste um „Von“ und Sortierung Titel/Fach erweitern (Backend)
2. Schnittstelle und Abfrage-Prüfung erweitern (Backend)
3. Regal-Reiter auf `AdminList` umbauen, Filter „Von“, Sortier-Köpfe, ⋯-Menü, Notiz im Ansehen-Fenster (Frontend)
4. Hilfetext anpassen, `npm run hilfe:leseseite`

### Abhängigkeiten (Pakete)
Keine neuen.

## Implementation Notes (Backend, 2026-12-07)
- **Datenbank:** `supabase/migrations/20261207_proj149_regal_liste.sql` (Rückweg `…_down.sql`). `regal_liste` hat einen 7. Eingang `p_von` (`alle` als Vorgabe, `kollegium`, `mir`) und die Sortierungen `titel` (A–Z, Umlaute angeglichen über `schnellsuche_falten`) und `fach` (A–Z, ohne Fach am Ende), danach jeweils neueste zuerst. Die alte Fassung mit 6 Eingängen ist entfernt. Rechte wie zuvor (nur `authenticated`, Sichtbarkeit allein über `regal_darf_sehen`).
- **Live eingespielt** am 07.12.2026 (Projekt „Spedilern App“). Vorher geprüft: Die Live-Fassung entsprach der Datei aus PROJ-141. Danach als Lehrkraft geprüft: Alle 7 = Kollegium 5 + Von mir 2, keine Zeile im falschen Filter, Titel- und Fach-Sortierung korrekt. Der ausgerollte Code (ruft ohne `p_von` auf) läuft unverändert weiter.
- **Schnittstelle** `GET /api/admin/werkzeugkiste/regal`: neuer Parameter `von` (`alle` | `kollegium` | `mir`, Vorgabe `alle`), `sortierung` nimmt zusätzlich `titel` und `fach`. Andere Werte → 400. Schnellsuche und Einzeltreffer unverändert.
- **Gemeinsame Werte** in `src/lib/werkzeugkiste-regal.ts`: `REGAL_SORTIERUNGEN`, `REGAL_VON`, Typ `RegalVon`. `ladeRegal()` schickt `von` mit, wenn er nicht „alle“ ist.
- **Tests:** zwei neue Fälle in `regal.test.ts` (Durchreichen von „Von“ und Sortierung; Vorgabe „alle“ und 400 bei unbekannten Werten). `src/lib`, `src/components/werkzeugkiste` und Regal-/Schnellsuche-Tests grün, Typprüfung und Lint sauber.

## Implementation Notes (Frontend, 2026-12-07)
- **Regal-Reiter** (`src/components/werkzeugkiste/regal-reiter.tsx`) nutzt jetzt `AdminList`: Spalten Material · Fach · Von · Geteilt · Geladen; ab 1024 px Tabelle, darunter Karten. Die Karten-Komponente ist entfallen; Ansehen-, Lösungen- und Rückfrage-Fenster gehören jetzt der Liste (je ein Fenster, nicht je Zeile).
- **Zeilenaktionen:** sichtbar nur „Ansehen“ (bei H5P „Herunterladen“), Rest im ⋯-Menü (Lösungen ansehen · Herunterladen · Kopie bearbeiten, je nur wenn möglich). Der Titel öffnet ebenfalls „Ansehen“ (nicht bei H5P). „Kopie bearbeiten“ schließt ein offenes Ansehen-Fenster vorher.
- **Regeln ohne React** in `src/lib/werkzeugkiste-regal-liste.ts` (`regalAktionen`, `geladenKurz`, `regalUntertitel`, `leseSortierung`, `SORT_RICHTUNG`, `VON_OPTIONEN`), getestet in `werkzeugkiste-regal-liste.test.ts`.
- **Filter:** Hauptfilter „Von“ (Alle · Kollegium · Von mir, Adresse `regal-von`), dazu Fach und Werkzeug im Filter-Fenster. „Von mir“ ohne Treffer: „Du hast noch nichts ins Regal gestellt.“
- **Sortieren:** am Laptop über `SortableTableHead` in Material, Fach, Geteilt, Geladen (feste Richtung je Spalte), am Handy als Auswahl im Filter-Fenster. Adresse `regal-sort` (alte Lesezeichen mit `geladen` gelten weiter).
- **Ansehen-Fenster** (`ansehen-dialog.tsx`): zeigt die Notiz unter „von …“. Bei Materialien ohne Datei steht dort „… keine Datei zum Herunterladen.“
- **Abweichung von der Spezifikation:** Spalte „Geladen“ zeigt „12-mal“ bzw. „Noch nie“ (die Spaltenüberschrift sagt „Geladen“), statt „12-mal geladen“.
- **Hilfe:** Text „Werkzeugkiste: Regal des Kollegiums“ nennt Kollegium/Von mir, Sortieren und das Menü ⋯; `docs/vorschau/proj140-hilfetexte.html` neu erzeugt.
- **Tests:** `regal-reiter.test.tsx` an Liste und Menü angepasst, 9 neue Fälle (Tabelle/Karten, Filter „Von“, Sortier-Köpfe, ⋯-Menü, H5P, nur Texte). Werkzeugkiste-, Admin-, Lib- und API-Tests: 4050 grün. Typprüfung sauber, keine neuen Lint-Warnungen.
- **Nicht geprüft:** Ansicht im echten Browser (in dieser Umgebung fehlen die Zugangsdaten zum Anmelden) → in `/qa`.

## QA Test Results

**Getestet:** 2026-12-07
**Umgebung:** lokaler Entwicklungsserver mit vorübergehender Prüfseite (`/s/qa-regal-149`, nicht committet), die den echten `RegalReiter` zeigt; die Regal-Schnittstelle wurde im Browser mit Testdaten beantwortet (Filter und Sortierung wie der Server nachgebildet). Datenbank-Prüfungen live in „Spedilern App“ (nur lesend, in zurückgerollten Transaktionen).
**Tester:** QA Engineer (AI)
**Browser:** Chromium (Desktop 1440 px, Tablet 768 px, Handy 375 px) und die Geräte-Nachbildung „iPhone 13“ (Touch). Echtes Firefox und Safari sind in dieser Umgebung nicht installiert, **nicht geprüft**.

### Acceptance Criteria Status

#### A. Liste
- [x] Ab 1024 px Tabelle, darunter Karten (768 und 375 px: Karten); Druck nutzt die Tabelle (AdminList-Regel, unverändert)
- [x] Spalten Material · Fach · Von · Geteilt · Geladen in dieser Reihenfolge (+ Aktionen)
- [x] Notiz nicht in der Liste, sondern im Ansehen-Fenster; langer Titel zweizeilig gekürzt, voller Titel im `title`, Tabelle bleibt im Rahmen (scrollWidth = clientWidth)
- [x] „mit dir geteilt“ als Text in der zweiten Titelzeile, keine Pille
- [x] Titel öffnet „Ansehen“; bei H5P ist der Titel kein Knopf

#### B. Aktionen je Zeile
- [x] Sichtbar nur „Ansehen“, bei H5P „Herunterladen“
- [x] ⋯-Menü: Lösungen ansehen · Herunterladen · Kopie bearbeiten, nur was geht (eigene ohne „Kopie bearbeiten“, H5P ohne Menü)
- [x] Nichts Ausgegrautes; „nur Texte“ erklärt das Ansehen-Fenster
- [x] Aktionsspalte rechts, in Karten unten rechts
- [x] Ansehen-Fenster behält „Kopie bearbeiten“ und „Herunterladen“

#### C. Finden
- [x] Hauptfilter „Von“ (Alle · Kollegium · Von mir), in der Adresse `regal-von`, Marke „Von: Kollegium“
- [x] Fach und Werkzeug im Filter-Fenster; am Handy nur der Hauptfilter offen
- [x] Sortieren über Spaltenköpfe (Material, Fach, Geteilt, Geladen), `aria-sort` gesetzt; Fach-Sortierung: ohne Fach am Ende; zurück auf „Geteilt“ entfernt `regal-sort`; am Handy Auswahl im Filter-Fenster
- [x] Suche bleibt, nicht in der Adresse
- [x] „5 Materialien im Regal“ erst nach dem Laden
- [x] „Mehr laden“ bleibt (Vitest)

#### D. Zustände
- [x] Laden: Tabellen-Skelett am Laptop, Listen-Skelett am Handy
- [x] Leer ohne Filter: „Noch nichts geteilt.“ (Vitest)
- [x] Leer wegen Filter: „Keine Einträge zu diesen Filtern“; bei „Von mir“ zusätzlich „Du hast noch nichts ins Regal gestellt.“
- [x] Schnellsuche-Treffer (`?material=`) als Listenzeile + „Ganzes Regal anzeigen“ (Code geprüft; Datenbank-Aufruf der Schnellsuche live ok)
- [x] Moderation unverändert (Vitest)

#### E. Hilfe und Begriffe
- [x] Hilfetext angepasst, `hilfe-texte.test.ts` und `begriffe.test.ts` grün

### Edge Cases Status
- [x] Sehr langer Titel/Name: gekürzt, voller Text im `title`, kein seitliches Scrollen (1440/768/375)
- [x] Material ohne Fach: „–“, beim Sortieren nach Fach am Ende (live und im Browser)
- [x] Alter Link `regal-sort=geladen` funktioniert; unbekannte Werte → „neueste“; unbekanntes `regal-von` wird übergangen
- [x] Filter „Von“ + Fach ohne Treffer: Leer-Hinweis mit „Zurücksetzen“
- [x] „Kopie bearbeiten“ aus dem Ansehen-Fenster schließt das Fenster vorher (Code; nie Dialog im Dialog)
- [x] Fokus kehrt nach dem Schließen des Ansehen-Fensters zum Titel zurück; sichtbarer Fokusring
- [x] Touch-Geräte: alle Knöpfe in den Karten 44 px hoch (iPhone 13)
- [x] Dunkler Modus: Tabelle, Filter und Ansehen-Fenster lesbar (Bildschirmfotos)

### Security Audit Results
- [x] Ohne Anmeldung: `/admin/werkzeugkiste?tab=regal` → 307 auf `/login`; `GET /api/admin/werkzeugkiste/regal` mit allen neuen Angaben → 401, keine Daten in der Antwort (E2E)
- [x] Rechte der Datenbank-Funktion: nur `authenticated`, nicht `anon`; genau eine Fassung (keine alte Überladung übrig)
- [x] „Von“ grenzt nur ein: Sichtbarkeit weiter allein über `regal_darf_sehen`; Alle 7 = Kollegium 5 + Von mir 2 (live)
- [x] Eingaben: Schnittstelle lässt nur `alle|kollegium|mir` und vier Sortierungen zu (400 sonst); direkt an die Funktion geschickter Unsinn (auch `' or 1=1 --`) verhält sich wie „Alle“
- [x] Texte (Titel, Notiz, Name) werden als Text gezeigt, nicht als HTML
- [x] Abwärtskompatibel: Aufruf mit den bisherigen 6 benannten Angaben (ausgerollte App, Schnellsuche) liefert weiter Ergebnisse; Schema-Neuladen der Schnittstelle über `pgrst_ddl_watch` aktiv

### Regression
- [x] Komplette Vitest-Suite: 423 Dateien, 5751 Tests grün
- [x] Schnellsuche (`regal_liste` ohne „Von“) live geprüft
- [ ] Hinweis (keine Regression): Die Login-Weiterleitungs-Tests (auch die bestehenden aus PROJ-147) scheitern lokal, weil die Login-Seite ohne echte Zugangsdaten abbricht; die Weiterleitung selbst (307) ist korrekt.

### Bugs Found

#### BUG-1: Untertitel wiederholt den Werkzeugnamen, wenn der Titel nur der Werkzeugname ist
- **Severity:** Low
- **Schritte:** Regal mit dem Material „Kahoot-Quiz“ (live: 1 von 7 Einträgen) öffnen.
- **Erwartet:** zweite Zeile ohne Wiederholung (oder nur Format).
- **Tatsächlich:** „Kahoot-Quiz“ / darunter „Kahoot-Quiz“.
- **Priorität:** Nice to have (Titel-Pflicht aus PROJ-143 verhindert neue Fälle)
- **Behoben (2026-12-07):** `regalUntertitel` lässt den Werkzeugnamen weg, wenn er dem Titel entspricht (ohne Leerzeichen und Groß-/Kleinschreibung); ist die Zeile dann leer, entfällt sie. Test in `werkzeugkiste-regal-liste.test.ts`.

### Beobachtungen (kein Fehler)
- Am Handy zeigt die Fach-Zeile nur das Kürzel (z. B. „STG“); der volle Name steckt im `title` und für Vorleseprogramme im versteckten Text. Das entspricht der Regel `FachKuerzel` aus PROJ-135.

### Summary
- **Acceptance Criteria:** 22/22 bestanden
- **Bugs:** 1 (0 kritisch, 0 hoch, 0 mittel, 1 niedrig)
- **Security:** bestanden
- **Production Ready:** JA
- **Empfehlung:** ausrollen; BUG-1 behoben

## Deployment
**Live seit 2026-12-07** auf https://spedilern.vercel.app und https://touristiklern.vercel.app, Deployment `dpl_6S9rJQLwV4okwp5xEfRBNMEnnmsC`, Commit `5f55269` (mit Behebung von BUG-1). Die Datenbank-Änderung (`20261207_proj149_regal_liste`, neue Angabe `p_von` in `regal_liste`) lief schon vorher live und ist abwärtskompatibel. Keine neuen Umgebungsvariablen.

**Geprüft:** Build READY, Aliase gesetzt, keine Laufzeitfehler nach dem Deploy.
**Nicht geprüft:** Aufruf der Seite von hier aus (Proxy lässt die Adresse nicht durch), Firefox/Safari, Abläufe mit Anmeldung. Von Hand prüfen: Regal am Laptop (Spalten, Sortieren per Überschrift, Filter „Von“/Fach/Werkzeug, Menü ⋯ mit „Kopie bearbeiten“) und am Handy (Karten, Sortier-Auswahl).
**Rollback:** Vercel → Deployments → `dpl_2SSnRLMXnNAYtgaGEU6U7zHcFdki` „Promote to Production“. Die Datenbank-Funktion kann bleiben (alte App ruft sie ohne `p_von` auf); bei Bedarf `20261207_proj149_regal_liste_down.sql`.
