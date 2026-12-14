# PROJ-155: Teilen auf einen Blick – Teilen-Fenster, Liste „Meine Materialien“ und Teilen aus dem Baukasten

## Status: Deployed
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Kontext
Durchsicht der Werkzeugkiste mit dem Nutzer (drei Screenshots, 2026-12-14): Liste „Meine Materialien“, ⋯-Menü einer Regal-Kopie und das Fenster „Teilen“. Was es kann, stimmt. Die Darstellung ist doppelt und zu lang:

- **Teilen-Fenster:** Es mischt zwei Arten zu speichern. Das Regal braucht „Speichern“, und dieser Knopf steht mitten im Fenster. Die beiden Links wirken dagegen sofort. Es gibt zwei grüne Knöpfe („Speichern“ und „Link erzeugen und kopieren“), drei blaue Hinweiskästen und einen Datenschutz-Hinweis. Ein Satz steht doppelt da („Wer das Material im Regal sieht, kann dazu …“, `werkzeugkiste-links.ts:35` und `:72`). Für eine einzige Auswahl gibt es vier große Karten, deshalb muss man scrollen. „Lösungslink“ widerspricht der Wörterliste.
- **Liste:** Der Teilen-Stand steht an drei Orten (Spalte „Fürs Kollegium (Regal)“ mit „an · alle“, Unterzeile „Lösungen per Link an“), und der Azubi-Link fehlt ganz. Die Unterzeile sagt fast immer „Interaktive Seite“, und „aus dem Regal“ wiederholt die Spalte „Von“. Die orange Pille steht über dem Titel und macht die Zeilen unterschiedlich hoch.
- **⋯-Menü:** 7 Einträge in 5 Gruppen. „Gleiches Skript, anderes Werkzeug“ ist bei Regal-Kopien ausgegraut und braucht deshalb einen Erklärsatz. „Mit KI neu erzeugen … / Baut die Seite aus dem Skript neu auf“ ist bei einer Regal-Kopie ohne Skript wählbar.
- **Baukasten:** Nach „Änderungen übernehmen“ muss man zurück in die Liste, um zu teilen.

## Entscheidungen
- **E1 – Nutzer (2026-12-14):** Der erste Vorschlag (drei kompakte Zeilen, sofort wirksam, Spalte „Geteilt“) wird auf jeden Fall umgesetzt.
- **E2 – Ausschalten eines Links:** wirkt sofort, ohne Rückfrage. Der Toast bietet 10 Sekunden lang „Rückgängig“, danach funktioniert **derselbe** Link wieder.
- **E3 – Download-Knopf:** bleibt sichtbar neben „Bearbeiten“ (bewusste Ausnahme vom Muster „Bearbeiten + ⋯“, weil Herunterladen häufig ist).
- **E4 – Nach „Änderungen übernehmen“:** Der Erfolgs-Toast bietet den Knopf „Teilen …“. Zusätzlich steht „Teilen …“ immer im ⋯-Menü des Baukastens.
- **E5 – Begriffe** nach der Wörterliste: „Fürs Kollegium (Regal)“, „Für Azubis (Link)“, „Lösungen (Link)“. „Lösungslink“ kommt in sichtbaren Texten nicht mehr vor.

## Dependencies
- Baut auf: PROJ-53 (Regal), PROJ-67/150 (Für Azubis (Link)), PROJ-151 (Lösungen (Link)), PROJ-143 (Materialien und Regal aufgeräumt), PROJ-139 (Listen-Muster), PROJ-89 ff. (Baukasten)
- Hängt zusammen mit: PROJ-156 (Baukasten aufgeräumt), dort wird das ⋯-Menü des Baukastens neu geordnet. „Teilen …“ aus diesem Spec wird dort eingehängt.

## User Stories
- Als Lehrkraft möchte ich im Teilen-Fenster auf einen Blick sehen, wer mein Material sieht (Kollegium, Azubis, Lösungen), ohne zu scrollen.
- Als Lehrkraft möchte ich, dass jede Änderung im Teilen-Fenster sofort gilt, damit ich nicht rätseln muss, ob ich noch „Speichern“ drücken muss.
- Als Lehrkraft möchte ich einen versehentlich abgeschalteten Link sofort zurückholen können, ohne dass die verschickten Links kaputtgehen.
- Als Lehrkraft möchte ich in der Liste an einer Stelle sehen, was geteilt ist, statt es aus drei Spalten und Unterzeilen zusammenzusuchen.
- Als Lehrkraft möchte ich im ⋯-Menü nur Aktionen sehen, die bei diesem Material gehen.
- Als Lehrkraft möchte ich direkt nach „Änderungen übernehmen“ teilen können, ohne zurück in die Liste zu gehen.

## Acceptance Criteria

### Teilen-Fenster
- [ ] Das Fenster hat drei Zeilen in dieser Reihenfolge: **Fürs Kollegium (Regal)**, **Für Azubis (Link)**, **Lösungen (Link)**. Jede Zeile hat links den Namen und rechts das Bedienelement.
- [ ] **Regal:** Eine Auswahl (Dropdown) mit „Nur ich“, „Mein Bereich“, „Alle Lehrkräfte“, „Ausgewählte Kolleginnen und Kollegen“. Bei „Ausgewählte …“ klappt die Personenwahl unter der Zeile auf. Bei „Mein Bereich“ steht der Name des Bereichs dabei.
- [ ] **Azubi-Link und Lösungen-Link:** je ein Schalter. Ist er an, stehen darunter die Adresse, „Link kopieren“ und die Zahl der Aufrufe in Worten („12 Aufrufe“). Beim Einschalten wird der Link erzeugt und gleich kopiert (Toast „Link kopiert“).
- [ ] Jede Änderung gilt **sofort**, mit Toast. Es gibt keinen Knopf „Speichern“ und kein „Abbrechen“. Unten steht nur „Fertig“ (Umriss).
- [ ] **Ausschalten** eines Links: sofort, Toast mit „Rückgängig“ (10 s). „Rückgängig“ schaltet **denselben** Link wieder an, die Aufrufzahl bleibt.
- [ ] Wechselt das Regal von „Nur ich“ auf eine Freigabe oder zurück, kommt ebenfalls ein Toast mit „Rückgängig“.
- [ ] Das Fenster hat **keine** grün gefüllte Aktion: Schalter-an ist grün (laut Farbregel), Knöpfe sind Umriss.
- [ ] Hinweise sind höchstens eine kurze Zeile je Abschnitt: Regal „Dein Skript bleibt privat.“, Azubis „Ohne Konto. Keine Namen oder Noten von Schülerinnen und Schülern ins Material.“, Lösungen „Nur an Lehrkräfte weitergeben.“ Der Satz über den Lernfortschritt im Link steht hinter einem „Mehr dazu“ (aufklappen oder Tooltip), nicht offen. Der doppelte Satz „Wer das Material im Regal sieht, kann dazu …“ entfällt.
- [ ] Am Laptop (1280 × 720) passt das Fenster ohne Scrollen, auch wenn beide Links an sind. Am Handy erscheint es als Schublade von unten.
- [ ] Geht eine Zeile bei diesem Material nicht (z. B. Lösungen-Link bei H5P oder vor dem ersten „Änderungen übernehmen“), ist der Schalter aus, nicht bedienbar und der Grund steht in einer Zeile darunter.
- [ ] Schlägt eine Änderung fehl, springt das Bedienelement auf den alten Stand zurück, und es kommt ein verständlicher Fehler-Toast.
- [ ] Bei einer Regal-Kopie (fremdes Material) gelten dieselben drei Zeilen wie heute nach PROJ-150/151.

### Liste „Meine Materialien“
- [ ] Die Spalte „Fürs Kollegium (Regal)“ wird zu **„Geteilt“** mit Klartext, z. B. „Kollegium (alle) · Azubi-Link · Lösungen-Link“, „Kollegium (Bereich)“, „Kollegium (3 Personen)“ oder „—“. Die Überschrift ist einzeilig.
- [ ] „Lösungen per Link an“ steht nicht mehr in der Unterzeile des Titels.
- [ ] Die Spalte „Werkzeug“ entfällt. Das Werkzeug steht in der Unterzeile („Kreative Einheit · aus GüKG_26_27_Lösung.pdf“), Filtern nach Werkzeug geht weiter über den bestehenden Filter.
- [ ] „Interaktive Seite“ steht nur noch in der Unterzeile, wenn das Format **nicht** die Interaktive Seite ist (z. B. „H5P“, „Texte zum Kopieren“).
- [ ] „aus dem Regal“ entfällt in der Unterzeile, die Herkunft zeigt die Spalte „Von“. Steht dort heute nur „Lehrkraft“ (Name fehlt), zeigt die Zeile „Lehrkraft (Name unbekannt)“ oder den echten Namen, falls er vorhanden ist.
- [ ] Die Pille „Änderungen noch nicht übernommen“ steht **unter** dem Titel in der Unterzeile, nicht darüber. Die Zeilenhöhe bleibt damit gleichmäßig.
- [ ] Höchstens 5 Spalten (laut Listen-Muster): Titel, Von, Geteilt, Erstellt (+ Aktionen).
- [ ] Zeilenaktionen: Bearbeiten, Herunterladen (sichtbar, E3), ⋯.

### ⋯-Menü in der Liste
- [ ] Aktionen, die bei diesem Material **nie** gehen, fehlen statt ausgegraut zu sein: „Gleiches Skript, anderes Werkzeug“ und „Mit KI neu erzeugen …“ fehlen bei Materialien ohne Skript (Regal-Kopien, Skript entfernt, eigene Seiten).
- [ ] Ausgegraut mit Grund bleiben nur Aktionen, die **später** gehen („Erst Änderungen übernehmen“).
- [ ] Der Erklärsatz „Baut die Seite aus dem Skript neu auf“ erscheint nur, wenn es ein Skript gibt.
- [ ] Höchstens 3 Gruppen: Ansehen/Teilen · Erzeugen · Löschen.

### Teilen aus dem Baukasten
- [ ] Nach erfolgreichem „Änderungen übernehmen“ zeigt der Erfolgs-Toast den Knopf **„Teilen …“**, der das Teilen-Fenster öffnet.
- [ ] Im ⋯-Menü des Baukastens steht „Teilen …“ (Einordnung siehe PROJ-156). Vor dem ersten Übernehmen ist es ausgegraut mit „Erst Änderungen übernehmen“.

### Texte
- [ ] Hilfetexte (`hilfe-texte.ts`) für Meine Materialien und Teilen sind angepasst. Knopfnamen stimmen wörtlich, `hilfe-texte.test.ts` läuft durch, danach `npm run hilfe:leseseite`.
- [ ] `begriffe.test.ts` läuft durch, „Lösungslink“ kommt in sichtbaren Texten nicht mehr vor.

## Edge Cases
- **„Rückgängig“ nach Fensterschließen:** Der Toast bleibt auch nach „Fertig“ sichtbar, „Rückgängig“ wirkt weiter.
- **Zweimal schnell schalten** (an–aus–an): Am Ende gilt der letzte Stand, und es entsteht kein zweiter Link.
- **„Ausgewählte …“ ohne Personen gewählt:** Die Freigabe gilt erst, wenn mindestens eine Person gewählt ist. Bis dahin bleibt der alte Stand, und unter der Auswahl steht „Wähle mindestens eine Person.“
- **Material wird gerade von jemand anderem geändert/gelöscht:** Fehler-Toast, das Fenster schließt, die Liste lädt neu.
- **Kein Bereich zugeordnet:** „Mein Bereich“ fehlt in der Auswahl.
- **Regal-Freigabe auf „Nur ich“ zurück, während Kolleginnen schon Kopien haben:** Die Kopien bleiben (wie heute). Der Toast sagt nichts anderes.
- **Sehr langer Titel** im Fenster: gekürzt mit „…“, voller Titel im `title`.
- **Liste am Handy (Karten):** „Geteilt“ steht als Zeile in der Karte, „—“ entfällt dort.

## Nicht in diesem Spec
- Neuordnung des Baukasten-⋯-Menüs, Statuswörter, Verbesserungsvorschläge, Gliederung → PROJ-156.
- Neue Freigabe-Arten oder Ablaufdaten für Links.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Entscheidungen aus der Architektur (Nutzer, 2026-12-14)
- **E6 – Titel, Fach, Notiz:** Fach und Notiz stehen unter „Mehr zum Regal“ zum Aufklappen und gelten, sobald man das Feld verlässt. Ist der Titel nur der Werkzeugname, erscheint beim Teilen zuerst das Feld „Titel fürs Regal“ mit dem Knopf „Teilen“ (Umriss). Die Freigabe gilt erst, wenn der Titel passt. Bis dahin bleibt der alte Stand.
- **E7 – Fremde Links:** Gibt es Links von Kolleginnen und Kollegen zu diesem Material, fragt „Nur ich“ vorher per `AlertDialog` nach, weil sich deren Links nicht zurückholen lassen. Das ist die einzige Rückfrage im Fenster, alles andere gilt sofort mit „Rückgängig“.

### Ausgangslage im Code
| Was | Wo heute | Was passiert |
|---|---|---|
| Teilen-Fenster | `teilen-dialog.tsx` (Formular mit „Speichern“, Regal als Karten-Auswahl, zwei Link-Abschnitte darunter) | wird neu aufgebaut |
| Link-Bereich | `link-fuer-alle.tsx` → `LinkFeld` (Erzeugen, Kopieren, QR, Abschalten mit Rückfrage), auch genutzt in „Fertig“-Schritt und Regal | wird um eine kompakte Zeilen-Form ergänzt; die bisherige Form bleibt für die anderen Stellen |
| Texte | `werkzeugkiste-links.ts` (`LINK_TEXTE`, `LOESUNGSLINK_TEXTE`), `werkzeugkiste-regal.ts` | doppelter Satz und „Lösungslink“ raus, neue Kurzhinweise rein |
| Liste | `meine-materialien.tsx` (Spalten Titel · Werkzeug · Von · Fürs Kollegium (Regal) · Erstellt; Pillen im Titel; ⋯-Menü mit Gruppen) | Spalten, Unterzeile und Menü umgebaut |
| Baukasten | `baukasten-editor.tsx` (Toast „Änderungen übernommen“, ⋯-Menü) | Toast mit „Teilen …“, Menüpunkt „Teilen …“ |
| Schnittstellen | `ablaeufe/[id]/freigabe` (lesen, setzen, entfernen), `ablaeufe/[id]/link` (lesen, erzeugen, abschalten je Art) | Freigabe bleibt; Link bekommt „wieder anschalten“ |

### A) Aufbau des Teilen-Fensters
```
Teilen-Fenster (Laptop: Dialog · Handy: Schublade von unten)
+-- Kopf: „Teilen“ + Titel (gekürzt, voller Titel im title)
+-- Zeile 1: Fürs Kollegium (Regal)
|   +-- links Name + Kurzhinweis „Dein Skript bleibt privat.“
|   +-- rechts Auswahl: Nur ich · Mein Bereich (Name) · Alle Lehrkräfte · Ausgewählte Kolleginnen und Kollegen
|   +-- bei „Mein Bereich“ mit mehreren Bereichen: Häkchen je Bereich (aufgeklappt)
|   +-- bei „Ausgewählte …“: Personenwahl (bestehende Suche + Chips), Hinweis „Wähle mindestens eine Person.“
|   +-- falls nötig: Titel fürs Regal + „Teilen“ (E6)
|   +-- „Mehr zum Regal“ (zugeklappt): Fach, Notiz (E6)
|   +-- bei vom Admin entnommen: eine Zeile mit Grund, Auswahl gesperrt
+-- Zeile 2: Für Azubis (Link)
|   +-- links Name + „Ohne Konto. Keine Namen oder Noten …“ + „Mehr dazu“ (Lernfortschritt)
|   +-- rechts Schalter
|   +-- wenn an: Adresse · „Link kopieren“ · „12 Aufrufe“ · QR-Code hinter „QR-Code zeigen“
|   +-- wenn nicht möglich: Schalter aus und gesperrt, Grund in einer Zeile
+-- Zeile 3: Lösungen (Link)
|   +-- links Name + „Nur an Lehrkräfte weitergeben.“
|   +-- rechts Schalter (wenn an: Adresse · „Link kopieren“ · Aufrufe)
|   +-- wenn nicht möglich (H5P, noch nicht übernommen): gesperrt mit Grund
+-- Fuß: „Fertig“ (Umriss)
+-- Rückfrage (nur E7): „Wirklich auf Nur ich?“
```
- Der QR-Code steht hinter einem kleinen Umriss-Knopf, damit das Fenster bei 1280 × 720 ohne Scrollen passt, auch wenn beide Links an sind.
- Laptop und Handy teilen sich **einen** Inhalt. Nur der Rahmen wechselt (Dialog bzw. `Sheet` von unten, Umschaltung über den vorhandenen `use-mobile`-Haken, wie beim Filter-Muster).

### B) Was gespeichert wird (Daten)
Keine neue Tabelle. Alles, was das Fenster zeigt, gibt es schon:
- **Regal-Freigabe** je Material: Stufe, Bereiche, Personen, Fach, Notiz, Regal-Titel, ggf. „vom Admin entnommen“.
- **Links** je Material und Art (Azubis, Lösungen): Code, erzeugt am, abgeschaltet am/von, Aufrufe.

**Einzige Erweiterung:** Ein abgeschalteter Link kann von der Besitzerin oder dem Besitzer **wieder angeschaltet** werden, und zwar nur
- derselbe Link (gleicher Code, Aufrufe bleiben),
- nur innerhalb von **2 Minuten** nach dem Abschalten (der Toast bietet 10 Sekunden, die Datenbank lässt etwas Luft für langsame Verbindungen),
- nur wenn für diese Art inzwischen kein anderer Link aktiv ist (sonst gilt „höchstens ein aktiver Link“ weiter).
Abschalten durch den Super-Admin oder durch Rollenentzug lässt sich so **nicht** zurückholen.

### C) Wie „sofort wirksam“ funktioniert
- Jede Änderung ruft sofort die bestehende Schnittstelle auf. Das Bedienelement zeigt den neuen Stand gleich an und springt bei einem Fehler zurück, mit Fehler-Toast.
- **Rückgängig** (10 s, Toast von `sonner`):
  - Link aus → „Rückgängig“ schaltet denselben Link wieder an (neue Funktion oben).
  - Regal geteilt ↔ „Nur ich“ → „Rückgängig“ setzt den vorher gemerkten Stand (Stufe, Bereiche, Personen, Fach, Notiz) wieder.
  - Der Toast lebt außerhalb des Fensters weiter. „Rückgängig“ wirkt also auch nach „Fertig“ und meldet der Liste den Stand.
- **Schnelles Schalten** (an–aus–an): Jede Zeile arbeitet ihre Änderungen nacheinander ab, es gilt immer der letzte Stand. Weil „erzeugen“ einen schon aktiven Link zurückgibt und „wieder an“ denselben Code nimmt, entsteht nie ein zweiter Link.
- **Material weg oder geändert** (404/409 von der Schnittstelle): Fehler-Toast, das Fenster schließt, die Liste lädt neu.

### D) Liste „Meine Materialien“
```
Tabelle (≤ 5 Spalten): Titel | Von | Geteilt | Erstellt | Aktionen
Titel-Zelle
+-- Titel (Link in den Baukasten wie heute)
+-- Unterzeile: Werkzeug · aus <Datei>  [· Format, nur wenn nicht Interaktive Seite]
+-- Pille „Änderungen noch nicht übernommen“ (unter dem Titel)
Geteilt-Zelle: „Kollegium (alle) · Azubi-Link · Lösungen-Link“ oder „—“
Aktionen: Bearbeiten · Herunterladen · ⋯
```
- Die Spalte „Werkzeug“ entfällt. Der Werkzeug-Filter bleibt.
- Der Text „Geteilt“ entsteht in **einer** reinen Hilfsfunktion (mit Unit-Test), die Liste, Karte und Fenster gemeinsam nutzen.
- Die grüne Pille „Für Azubis (Link): an“ und die Zeile „Lösungen per Link an“ entfallen, beides steht jetzt in „Geteilt“.
- „Von“: Fehlt der Name, steht „Lehrkraft (Name unbekannt)“. Die Daten liefert die Materialliste schon.

### E) ⋯-Menü
- Drei Gruppen: **Ansehen/Teilen** (Vorschau, Lösungen ansehen, Teilen …, Umbenennen) · **Erzeugen** (Mit KI neu erzeugen …, Gleiches Skript, anderes Werkzeug, Antwort der KI herunterladen) · **Löschen**.
- „Mit KI neu erzeugen …“ und „Gleiches Skript, anderes Werkzeug“ **fehlen**, wenn es kein Skript gibt (Regal-Kopie, Skript entfernt, eigene Seite). Ausgegraut mit Grund bleibt nur, was später geht („Erst Änderungen übernehmen“).
- Die Regeln, was im Menü steht, wandern in eine reine Hilfsfunktion mit Unit-Test.

### F) Baukasten
- Nach erfolgreichem „Änderungen übernehmen“: Toast „Änderungen übernommen“ mit Knopf **„Teilen …“**, der dasselbe Teilen-Fenster öffnet.
- Im ⋯-Menü des Baukastens: „Teilen …“. Vor dem ersten Übernehmen ist es ausgegraut mit „Erst Änderungen übernehmen“. Wo genau es steht, legt PROJ-156 fest. Bis dahin steht es oben in der ersten Gruppe.

### G) Texte und Tests
- Neue Kurzhinweise in `werkzeugkiste-links.ts` bzw. `werkzeugkiste-regal.ts`. `regalTeilenHinweis` (beide Fassungen) entfällt. „Lösungslink“ kommt in sichtbaren Texten nicht mehr vor, `begriffe.test.ts` bekommt das Wort in die Sperrliste.
- `hilfe-texte.ts` für Meine Materialien und Teilen anpassen, danach `npm run hilfe:leseseite`.
- Tests: Unit (Geteilt-Text, Menü-Regeln, Rückgängig-Ablauf im Fenster), Datenbank-Probe für „wieder anschalten“ (nur Besitzer, nur 2 Minuten, nicht nach Admin-Abschaltung, nie zwei aktive), E2E für Fenster ohne Scrollen bei 1280 × 720.

### H) Technische Entscheidungen, kurz begründet
- **Kein „Speichern“, sondern sofort plus Rückgängig:** Lehrkräfte müssen nicht mehr raten, ob etwas schon gilt. Rückgängig ersetzt die Rückfragen und ist schneller.
- **Derselbe Link beim Rückgängig:** Verschickte Links an Azubis bleiben gültig. Ein neuer Code würde sie still brechen.
- **2-Minuten-Grenze in der Datenbank:** Abschalten bleibt ein echtes Abschalten. Niemand kann einen alten Link Tage später wiederbeleben.
- **Ein Inhalt, zwei Rahmen:** Laptop und Handy zeigen dasselbe, das hält Test und Pflege klein.
- **Hilfsfunktionen statt Logik in der Liste:** „Geteilt“-Text und Menü-Regeln werden prüfbar, die 986 Zeilen lange Liste wird kürzer.

### I) Pakete
Keine neuen. Genutzt werden die vorhandenen shadcn-Bausteine `Dialog`, `Sheet`, `Select`, `Switch`, `Collapsible`, `AlertDialog`, `Checkbox`, `Popover`/`Tooltip` sowie `sonner` und `qrcode.react`.

### J) Backend-Bedarf
Klein: **eine** neue Datenbankfunktion „Link wieder anschalten“ (mit Migration und Probe) und dazu eine Schnittstelle am bestehenden Link-Endpunkt. Freigabe und Liste kommen mit den vorhandenen Schnittstellen aus.

## Umsetzung (Frontend + Backend)
- **Backend:** Datenbankfunktion `link_wieder_an` (Migration `20261214_proj155_link_wieder_an.sql`, Rückweg `_down.sql`). Sie schaltet **denselben** Link wieder an, aber nur den eigenen, selbst abgeschalteten, höchstens 2 Minuten alten, solange kein neuer Link dieser Art aktiv ist und das Material noch fertig ist. Schnittstelle: `PATCH /api/admin/werkzeugkiste/ablaeufe/[id]/link?art=…` mit `{ code }`.
- **Teilen-Fenster** (`teilen-dialog.tsx`) neu: drei Zeilen, jede Änderung gilt sofort, Toast mit „Rückgängig“ (10 s), unten nur „Fertig“. Am Handy erscheint es als Schublade. „Nur ich“ fragt nur dann nach, wenn Kolleginnen schon Links haben (E7). Fach und Notiz stehen unter „Mehr zum Regal“ (E6).
- **Liste:** Spalten Titel · Von · Geteilt · Erstellt. Klartext kommt aus `werkzeugkiste-geteilt.ts`. Die Unterzeile zeigt das Werkzeug, das Format nur außer bei „Interaktive Seite“, und das Skript. `AdminList` hat dafür neu `emptyTable` („—“, nur in der Tabelle).
- **⋯-Menü:** drei Gruppen. Ohne Skript fehlen „anderes Werkzeug“ und „Mit KI neu erzeugen …“.
- **Baukasten:** „Teilen …“ steht als erster Menüpunkt (vor dem ersten Übernehmen ausgegraut) und im Toast nach „Änderungen übernommen“.
- **Texte:** Hilfetext „Meine Materialien“ angepasst, Begriffsregel gegen „Lösungslink“.

## QA Test Results
**Datum:** 2026-12-14 · **Ergebnis:** bestanden, keine kritischen oder hohen Fehler offen

### Akzeptanzkriterien
- [x] Teilen-Fenster: drei Zeilen in fester Reihenfolge, Regal als Auswahl, Links als Schalter, sofort wirksam, kein Speichern, nur „Fertig“ (Umriss), keine grün gefüllte Aktion
- [x] Ausschalten mit „Rückgängig“ (10 s) holt **denselben** Link zurück. Datenbank-Probe T1–T7 und Route-Test bestanden.
- [x] Regal „Nur ich“ ↔ Freigabe mit „Rückgängig“. Fehler setzen den alten Stand zurück und zeigen einen Toast.
- [x] Kurze Hinweise. Der Satz zum Lernfortschritt steht hinter „Mehr dazu“.
- [x] 1280 × 720 im Browser gemessen (Playwright, Schnittstellen nachgebildet): Mit beiden Links an passt das Fenster ohne Scrollen (618 px). Bei aufgeklappter Personenwahl oder „Mehr zum Regal“ scrollt es innerhalb des Fensters. Am Handy erscheint es als Schublade von unten.
- [x] Gesperrte Zeilen mit Grund, Regal-Kopien wie nach PROJ-150/151
- [x] Liste: „Geteilt“ im Klartext, „—“ nur in der Tabelle, keine Spalte „Werkzeug“, Unterzeile neu, „Lehrkraft (Name unbekannt)“, die Pille steht unter dem Titel, 4 Spalten
- [x] ⋯-Menü: Unmögliches fehlt, höchstens 3 Gruppen
- [x] Baukasten: „Teilen …“ im Toast und im Menü
- [x] Hilfetexte und Begriffe: `hilfe-texte.test.ts` und `begriffe.test.ts` grün, `npm run hilfe:leseseite` ausgeführt

### Edge Cases
- [x] „Rückgängig“ nach dem Schließen wirkt weiter (Toast liegt außerhalb des Fensters).
- [x] Schnelles An–Aus–An: Die Änderungen laufen nacheinander, am Ende gilt der letzte Stand und es entsteht kein zweiter Link (Test).
- [x] „Ausgewählte …“ ohne Person: Der alte Stand bleibt, darunter steht ein Hinweis.
- [x] Material weg (404): einmal Fehler-Toast, das Fenster schließt, die Liste lädt neu.
- [x] Ohne Bereich fehlt „Mein Bereich“. Lange Titel werden mit „…“ gekürzt, der volle Titel steht im `title`.

### Gefundene und behobene Fehler
- **BUG-1 (mittel, behoben):** Am Laptop machte ein langer Titel das Fenster breiter als den sichtbaren Rahmen. Schalter, Auswahl und „Fertig“ waren rechts abgeschnitten. Ursache: Die Grid-Spalte von `DialogContent` wuchs mit dem einzeiligen Titel. Behoben mit `grid-cols-[minmax(0,1fr)]`, im Browser nachgemessen.

### Sicherheit
- `link_wieder_an`: `SECURITY DEFINER`, prüft Lehrkraft-Rolle, Eigentum, Art, Codeformat, Zeitfenster und Abschalter. `anon` und `PUBLIC` sind entzogen. Die Route prüft den Code vorher mit Zod (400) und gibt bei fremdem Material 404 zurück, damit nichts verraten wird. Ohne Anmeldung kommt 401 (E2E-Test `tests/PROJ-155-…spec.ts`).
- Keine Änderung an RLS-Richtlinien.

### Läufe
- Vitest gesamt: 6108 bestanden, 1 wackelig. `baukasten-editor.test.tsx › … (QA BUG-5)` scheitert nur unter Volllast; einzeln läuft er 3/3 grün, mit und ohne diese Änderungen.
- `tsc --noEmit` sauber, `npm run build` erfolgreich.
- `npm run lint`: 2 Fehler, beide schon vorher vorhanden und in nicht berührten Dateien (`shop-items/route.test.ts`, `quiz-round-client.tsx`).

## Deployment
- **Datum:** 2026-12-14
- **Datenbank:** Migration `proj155_link_wieder_an` in der Produktion eingespielt. Die Probe (T1–T7) lief live und ist bestanden, alle Daten wurden zurückgerollt.
- **App:** `main` auf 91cac9d gebracht, Vercel-Projekt „spedilern“ baut automatisch.
- **Tag:** `v1.155.0-PROJ-155`
