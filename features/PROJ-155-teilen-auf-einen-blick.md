# PROJ-155: Teilen auf einen Blick – Teilen-Fenster, Liste „Meine Materialien“ und Teilen aus dem Baukasten

## Status: Planned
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
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
