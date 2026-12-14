# PROJ-156: Baukasten aufgeräumt – Menü, Status, Verbesserungsvorschläge und Gliederung

## Status: Approved
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Kontext
Durchsicht des Baukastens mit dem Nutzer (zwei Screenshots, dazu ein eigener Klick-Durchgang in Chrome, 2026-12-14, Material „Meinungsfreiheit im Berufsalltag (Kopie)“). Das Grundgerüst stimmt: eine grüne Aktion, Rückgängig und Wiederholen, Bearbeiten/Ausprobieren und eine einheitliche Block-Leiste. Funde:

1. **⋯-Menü oben** enthält nur „Aus Material übernehmen“ und ein ausgegrautes „Entwurf verwerfen“. Was man nach dem Bearbeiten braucht (Teilen, Lösungen ansehen, Herunterladen), fehlt.
2. **Zwei Wörter für einen Zustand:** Im Baukasten steht „Entwurf gespeichert“, in der Liste „Änderungen noch nicht übernommen“. **Verdacht:** Auf dem Screenshot des Nutzers stand „Noch nichts geändert“. Kurz danach stand beim Öffnen „Entwurf gespeichert“, und die Liste zeigte die orange Pille. Möglicherweise legt schon das Öffnen einen Entwurf an. Das würde erklären, warum viele Zeilen diese Pille tragen.
3. **Verbesserungsvorschläge:** Das ist der auffälligste Kasten der Gliederung, aber die Hinweise lassen sich nicht anklicken. Sie sagen nicht, wo das Problem steckt und was zu tun ist („Kapitel 1 – Du-Form statt Sie-Form“, ausgelöst vermutlich durch „Dein Einstieg“).
4. **Gliederung zu luftig:** Jedes Element ist eine fast 80 px hohe Karte, Titel sind abgeschnitten. Zwei Mal „Offene Frage Vervollständi…“ lassen sich nicht unterscheiden.
5. **Farbe ohne Bedeutung:** „Lösungen sichtbar – nur in ‚Bearbeiten‘“ ist grün, obwohl Grün für Erfolg und Hauptaktion steht.
6. **Block-Leiste** liegt bei großen Blöcken am unteren Rand über dem Text, den man gerade liest.

## Entscheidungen
- **E1 – Nutzer (2026-12-14):** Alle sechs Punkte umsetzen, als eigener Spec neben PROJ-155.
- **E2 – „Passt so“** bei einem Verbesserungsvorschlag gilt **für dieses Material**: gemerkt am Material, auch nach Neuladen und für alle, die es bearbeiten. Der Hinweis kommt nur wieder, wenn sich die betroffene Stelle ändert.
- **E3 – Teilen nach dem Übernehmen:** Toast mit „Teilen …“ (siehe PROJ-155 E4).

## Dependencies
- Baut auf: PROJ-89 ff. (Baukasten), PROJ-99 (Abwechslungs-/Qualitätsprüfung, Quelle der Verbesserungsvorschläge), PROJ-108 (Aus Material übernehmen), PROJ-117/118 (Bearbeiten-Leiste, `bedien-design.ts`, `bedien-woerter.ts`), PROJ-146 (Leiste verdeckt keine Überschrift)
- Hängt zusammen mit: PROJ-155 (Teilen-Fenster; „Teilen …“ wird hier ins Menü eingehängt)

## User Stories
- Als Lehrkraft möchte ich im Baukasten alles finden, was ich nach dem Bearbeiten brauche (Teilen, Lösungen ansehen, Herunterladen), ohne zurück in die Liste zu gehen.
- Als Lehrkraft möchte ich Inhalte aus anderen Materialien dort finden, wo ich auch sonst etwas hinzufüge.
- Als Lehrkraft möchte ich, dass nur echtes Ändern einen Entwurf anlegt, damit die Liste nicht bei jedem bloß geöffneten Material „noch nicht übernommen“ meldet.
- Als Lehrkraft möchte ich mit einem Klick auf einen Verbesserungsvorschlag an die betroffene Stelle springen und lesen, was ich tun soll.
- Als Lehrkraft möchte ich einen Vorschlag, der für mein Material nicht passt, dauerhaft ausblenden.
- Als Lehrkraft möchte ich in der Gliederung mehr Elemente auf einmal sehen und sie am Titel unterscheiden können.

## Acceptance Criteria

### 1. ⋯-Menü und Hinzufügen
- [x] „Aus Material übernehmen“ steht im Katalog von **„+ Element“** (eigene Kachel oder Reiter „Aus Material“), nicht mehr im ⋯-Menü. Der Ablauf selbst (PROJ-108) bleibt gleich.
- [x] Das ⋯-Menü enthält in dieser Reihenfolge: **Teilen …**, **Lösungen ansehen**, **Herunterladen** · Trenner · **Entwurf verwerfen** (rot).
- [x] Teilen, Lösungen ansehen und Herunterladen beziehen sich auf die **übernommene** Fassung. Vor dem ersten Übernehmen sind sie ausgegraut mit „Erst Änderungen übernehmen“. Was beim Format nie geht, fehlt.
- [x] „Entwurf verwerfen“ erscheint nur, wenn ein Entwurf existiert, und fragt weiter per `AlertDialog`.
- [x] Nach erfolgreichem „Änderungen übernehmen“: Erfolgs-Toast mit Knopf „Teilen …“ (E3).

### 2. Status und Entwurf
- [x] **Zuerst prüfen**, ob bloßes Öffnen (oder Umschalten Bearbeiten/Ausprobieren, Aufklappen, Auswählen) einen Entwurf anlegt. Wenn ja, ist das ein Fehler. Ein Entwurf entsteht erst bei einer echten inhaltlichen Änderung.
- [x] Bestehende „leere“ Entwürfe (Entwurf inhaltsgleich mit der übernommenen Fassung) zeigen in der Liste **keine** Pille „Änderungen noch nicht übernommen“ mehr.
- [x] Die Statuszeile im Baukasten nutzt dieselben Wörter wie die Liste: „Noch nichts geändert“ · „Wird gespeichert …“ · „Entwurf gespeichert · noch nicht übernommen“ · nach dem Übernehmen „Alles übernommen“.
- [x] Rückgängig bis zum Ausgangsstand macht den Entwurf wieder inhaltsgleich, und die Statuszeile zeigt dann „Noch nichts geändert“.

### 3. Verbesserungsvorschläge
- [x] Zugeklappt ist der Kasten eine schmale Zeile („3 Verbesserungsvorschläge“), in neutraler oder oranger Tönung laut Farbregel (höchstens /15–/20).
- [x] Jeder Vorschlag ist anklickbar. Der Klick springt in der Vorschau zur betroffenen Stelle, wählt den Block aus und markiert die Fundstelle (z. B. das Wort „Dein“).
- [x] Jeder Vorschlag hat einen Satz, was zu tun ist, z. B. „Hier steht ‚Dein Einstieg‘. Schülermaterial siezt: ‚Ihr Einstieg‘.“. Die Richtung (Du → Sie) ist eindeutig.
- [x] Jeder Vorschlag hat „Passt so“. Er verschwindet dann für dieses Material (E2) und kommt erst wieder, wenn sich die Stelle ändert.
- [x] Sind alle Vorschläge erledigt oder ausgeblendet, verschwindet der Kasten ganz (kein „0 Vorschläge“).
- [x] Gibt es zu einem Vorschlag keine genaue Stelle, springt der Klick zum Kapitel.

### 4. Gliederung
- [x] Elementzeilen sind höchstens 44 px hoch (Touch: 44 px Mindesthöhe), ohne Kartenrahmen je Element. Das Kapitel bleibt als Gruppe erkennbar.
- [x] Je Zeile: Griff, Typ-Icon (mit Typname im `title` und `aria-label`), Titel, ⋯. Der Typname steht nicht mehr als Text, damit mehr Titel sichtbar ist.
- [x] Ist der Titel bei mehreren Elementen gleich angefangen, ist er durch die größere Breite unterscheidbar. Der volle Titel steht im `title`.
- [x] Bei 1280 × 720 sind mindestens doppelt so viele Elemente sichtbar wie heute (heute: 4).
- [x] Ziehen, Auswählen, Mehrfachauswahl und ⋯-Menü funktionieren wie bisher (PROJ-101/102).

### 5. Lösungs-Anzeige
- [x] „Lösungen sichtbar – nur in ‚Bearbeiten‘“ ist neutral (`ws-muted`, Icon ohne Grün).

### 6. Block-Leiste
- [x] Die Block-Leiste verdeckt keinen Text des ausgewählten Blocks. Ist der Block höher als der sichtbare Bereich, steht sie am oberen Rand des sichtbaren Teils oder außerhalb des Blockrahmens, nicht über dem Text.
- [x] `bedien-design.test.tsx` läuft durch, keine eigenen Farben und Wörter.

### Texte
- [x] Neue Wörter stehen in `bedien-woerter.ts`. Der Hilfetext des Baukastens ist angepasst („Aus Material übernehmen“ jetzt unter „+ Element“).

## Edge Cases
- **Material ohne übernommene Fassung** (eigene Seite, nie übernommen): Teilen, Lösungen ansehen und Herunterladen ausgegraut mit Grund. Der Toast nach dem ersten Übernehmen bietet „Teilen …“.
- **H5P oder Format ohne Lösungsansicht:** „Lösungen ansehen“ fehlt.
- **Vorschlag zeigt auf eine Stelle, die inzwischen gelöscht ist:** Der Vorschlag verschwindet beim nächsten Prüflauf. Bis dahin springt der Klick zum Kapitel.
- **„Passt so“ bei einem Material, das zwei Lehrkräfte bearbeiten:** gilt für beide (E2).
- **Kopie aus dem Regal:** „Passt so“ des Originals wird nicht mitkopiert.
- **Sehr viele Elemente (> 100):** Die Gliederung bleibt flüssig, kein Ruckeln beim Ziehen.
- **Handy:** Die Gliederung liegt in der Schublade. Die kompakten Zeilen gelten dort auch, die Mindesthöhe ist 44 px.

## Nicht in diesem Spec
- Teilen-Fenster selbst, Liste „Meine Materialien“ → PROJ-155.
- Neue Prüfungen für Verbesserungsvorschläge (nur Darstellung und Bedienung der bestehenden).

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Was schon da ist (Bestandsaufnahme 2026-12-14)
- **⋯-Menü** (`baukasten-editor.tsx`): Seit PROJ-155 stehen dort schon „Teilen …“ (ausgegraut mit „Erst Änderungen übernehmen“) und der Toast mit „Teilen …“ nach dem Übernehmen. **E3 und der Toast sind damit erledigt.** Es fehlen „Lösungen ansehen“ und „Herunterladen“. „Aus Material übernehmen“ muss umziehen. „Entwurf verwerfen“ ist heute nur ausgegraut statt ganz weg.
- **Entwurf:** Nur eine einzige Stelle schreibt einen Entwurf, das automatische Speichern (PUT `…/editor`). Es speichert, sobald sich die Struktur im Speicher ändert. Ob sie danach anders ist als die übernommene Fassung, prüft niemand. Einen Entwurf, der wieder gleich der Fassung ist, entfernt niemand. Die Pille in der Liste liest nur „Gibt es einen Entwurf?“ (Spalte `hat_entwurf`).
  → Ursache für Fund 2: Jede Aktion, die etwas schreibt, ohne den Inhalt zu ändern, legt einen Entwurf an und lässt ihn liegen. Beispiele sind eine Umsortierung hin und zurück, Rückgängig bis zum Anfang oder ein Schreib-/Formularfeld, das den Text nur anders darstellt. Die Schreib-Sitzung in der Seite fängt das schon ab (PROJ-118). Andere Wege tun das nicht unbedingt. Welcher Weg es beim Nutzer war, klärt `/frontend` im ersten Schritt mit einem Test („Öffnen, umschalten, auswählen, aufklappen → kein PUT“).
- **Verbesserungsvorschläge:** Sie kommen aus zwei Quellen. Die Prüfstelle im Kern liefert z. B. „Kapitel 1 – Du-Form statt Sie-Form“. Dazu kommen eigene Prüfungen der App (Beispielinhalt, Video-Adresse). Jeder Vorschlag hat eine Stelle, beim Kern meist nur das **Kapitel**, kein Element und kein Wort. Die Liste ist anklickbar, wenn es eine Stelle gibt. Sie öffnet dann aber die Schublade, statt in der Seite zu springen. Den Satz „was tun“ gibt es nur für einen Teil der Titel (`werkzeugkiste-hinweise.ts`).
- **Gliederung** (`editor-gliederung.tsx`): Karten je Element mit Typname als Text. Ziehen läuft über dnd-kit (bleibt).

### A) Aufbau der Oberfläche

```
Baukasten
+-- Kopfzeile
|   +-- Schließen · Titel
|   +-- Statuszeile (gleiche Wörter wie die Liste)
|   |     „Noch nichts geändert“ / „Wird gespeichert …“ /
|   |     „Entwurf gespeichert · noch nicht übernommen“ / „Alles übernommen“
|   +-- Rückgängig · Wiederholen
|   +-- ⋯-Menü
|   |     Teilen …              (ausgegraut vor dem 1. Übernehmen, mit Grund)
|   |     Lösungen ansehen      (fehlt bei Formaten ohne Lösungsansicht)
|   |     Herunterladen         (ausgegraut vor dem 1. Übernehmen, mit Grund)
|   |     ──────────
|   |     Entwurf verwerfen     (rot, nur wenn ein Entwurf existiert → AlertDialog)
|   +-- [Änderungen übernehmen]  (grün, einzige Hauptaktion)
|
+-- Gliederung (links; am Handy in der Schublade)
|   +-- [+ Element] [+ Kapitel]
|   +-- Verbesserungsvorschläge (nur wenn ≥ 1, zugeklappt eine schmale Zeile)
|   |     +-- Vorschlag: Ort · Satz „was tun“ · [Passt so]
|   |         Klick auf den Satz → Sprung in die Seite
|   +-- Deckblatt (kompakte Zeile)
|   +-- Kapitel (Gruppe mit Kopfzeile, eingerückte Zeilen darunter)
|   |     +-- Elementzeile, höchstens 44 px: Griff · Typ-Icon · Titel · ⋯
|   +-- Lernzielkontrolle (kompakte Zeile)
|
+-- Vorschau (Mitte)
|   +-- Hinweis „Lösungen sichtbar – nur in ‚Bearbeiten‘“ (neutral)
|   +-- Block-Leiste: über dem Block; bei hohen Blöcken am oberen Rand
|   |   des sichtbaren Teils, nie über dem Text am unteren Rand
|   +-- Markierung der Fundstelle (nach Klick auf einen Vorschlag)
|
+-- Katalog „+ Element“
    +-- bisherige Typen
    +-- Kachel „Aus Material übernehmen“ → bestehender Ablauf (PROJ-108)
```

### B) Daten (in Worten)

**1. Kein Entwurf ohne echte Änderung (Fund 2)**
- Jedes Material bekommt einen **Fingerabdruck der übernommenen Fassung**. Das ist eine kurze Prüfsumme über den Inhalt in fester Schreibweise. Er wird beim Übernehmen gesetzt. Fehlt er bei alten Materialien, wird er beim nächsten Öffnen nachgetragen: Der Server übersetzt die Fassung dann ohnehin.
- Beim automatischen Speichern vergleicht der Server den neuen Inhalt mit diesem Fingerabdruck. **Gleich → der Entwurf wird gelöscht statt gespeichert.** Die Antwort sagt dem Baukasten „kein Entwurf“. Die Statuszeile zeigt dann „Noch nichts geändert“ (deckt auch Rückgängig bis zum Anfang ab).
- Zusätzlich speichert der Baukasten nur, wenn sich der Inhalt wirklich geändert hat. Ein bloß neu erzeugtes, aber gleiches Objekt löst nichts aus. Die Server-Regel ist das Sicherheitsnetz, falls ein Weg das übersieht.
- **Alte leere Entwürfe:** Ein einmaliges Skript (`scripts/`) vergleicht alle bestehenden Entwürfe mit ihrer Fassung und löscht die inhaltsgleichen. Danach sind die falschen Pillen weg, ohne dass jemand etwas tun muss. Das Skript zeigt zuerst nur an, was es löschen würde (Trockenlauf).
- Eigene Seiten, die noch nie übernommen wurden, haben keine Fassung und behalten ihren Entwurf wie bisher.
- Die Zwei-Fenster-Regel bleibt: Ein gelöschter Entwurf gilt als neuer Stand. Ein zweites Fenster mit altem Stand bekommt wie bisher „Neu laden“.

**2. „Passt so“ (E2)**
- Neu am Material: eine Liste **ausgeblendeter Vorschläge**. Jeder Eintrag merkt sich die Art des Vorschlags (z. B. „Du-Form statt Sie-Form“), die Stelle (Kapitel/Element) und einen **Fingerabdruck des betroffenen Inhalts**: das Element oder, ohne Element, das ganze Kapitel.
- Ein Vorschlag wird ausgeblendet, wenn Art, Stelle und Fingerabdruck übereinstimmen. Ändert jemand die Stelle, stimmt der Fingerabdruck nicht mehr, und der Vorschlag kommt wieder. Ein verschobenes, aber unverändertes Element bleibt ausgeblendet, weil der Abgleich über den Inhalt läuft.
- Die Liste gehört zum Material, nicht zum Entwurf. Sie gilt für alle, die es bearbeiten, bleibt beim Verwerfen und Übernehmen erhalten und ist nicht Teil von Rückgängig. Stattdessen zeigt ein Toast „Rückgängig“.
- **Kopie aus dem Regal:** Die Kopie fängt mit einer leeren Liste an. Die Kopier-Route übernimmt nur ausgewählte Felder, die neue Spalte ist nicht dabei.
- Obergrenze: höchstens 200 Einträge je Material. Die ältesten fallen heraus, falls ein Material über Jahre wächst.

**3. Fundstelle eines Vorschlags**
- Der Kern bleibt unverändert, denn der Spec schließt neue Prüfungen aus. Die App sucht die genaue Stelle selbst, **nur innerhalb des Kapitels, das der Kern nennt**:
  - „Du-Form statt Sie-Form“: erstes Element im Kapitel mit einem typischen Du-Wort (du, dein, dir, dich …, ganzes Wort), dazu das gefundene Wort.
  - „Platzhalter im Text“: erstes Element mit dem Platzhalter-Muster.
  - Weitere Titel bei Bedarf über dieselbe Regeltabelle.
  - Nichts gefunden → Sprung zum Kapitel (laut Spec).
- Der Satz „was tun“ steht in derselben Tabelle wie heute (`werkzeugkiste-hinweise.ts`). Kennt die App das gefundene Wort, setzt sie es ein: „Hier steht ‚Dein Einstieg‘. Schülermaterial siezt: ‚Ihr Einstieg‘.“ Für die Sie-Form gibt es eine kleine Wortliste (dein → Ihr, du → Sie …). Ohne passende Form steht nur „Schülermaterial siezt. Bitte in die Sie-Form setzen.“
- Klick: Die Vorschau scrollt hin, wählt den Block aus und hebt das Wort kurz hervor. Dafür gibt es eine neue Nachricht an das Vorschau-Skript über den bestehenden Kanal (`vorschau-nachrichten.ts`). Die Schublade öffnet sich nicht mehr von selbst.

**4. Was nicht in der Datenbank landet**
Gliederung, Menü, Farben und Block-Leiste sind reine Darstellung.

### C) Technische Entscheidungen (warum)
- **Inhaltsgleich prüft der Server, nicht nur der Browser.** Nur der Server kennt die übernommene Fassung sicher (zweites Fenster, alte Entwürfe). Der Fingerabdruck spart dabei bei jedem Speichern die teure Übersetzung der Fassung.
- **„Passt so“ als eigene Liste am Material statt im Entwurf.** E2 verlangt, dass es für alle und nach Neuladen gilt, auch ohne Entwurf. Im Entwurf ginge es beim Verwerfen verloren und würde den Entwurf selbst anlegen, also genau den Fehler aus Fund 2.
- **Fundstelle in der App statt im Kern.** Das hält den Spec im Rahmen: nur Darstellung, keine neuen Prüfungen und keine Änderung am Kern-Repository. Der Preis: Die App findet nicht in jedem Fall das genaue Wort. Dann springt der Klick zum Kapitel, wie im Spec vorgesehen.
- **Menü-Regeln aus einer Quelle.** Ob „Lösungen ansehen“ bei einem Format überhaupt geht, entscheidet die schon vorhandene Regel aus „Meine Materialien“ (`werkzeugkiste-materialien-menue.ts`). Der Baukasten fragt dieselbe Regel, damit Liste und Baukasten nie auseinanderlaufen. „Lösungen ansehen“ und „Herunterladen“ öffnen dieselben Ziele wie in der Liste (bestehende Routen `…/loesungen`, `…/download`).
- **Gliederung ohne Karten, ohne neues Paket.** Feste Zeilenhöhe von 44 px und schlanke Zeilen genügen für > 100 Elemente. dnd-kit bleibt, eine Listen-Virtualisierung braucht es nicht. Typname nur noch im `title`/`aria-label`, Icon aus der bestehenden Typ-Tabelle.
- **Block-Leiste:** Die Lage regelt das Vorschau-Skript (wie bei PROJ-146). Ragt der Block über den sichtbaren Bereich hinaus, klebt die Leiste oben am sichtbaren Teil statt unten über dem Text. Farben und Wörter kommen weiter aus `bedien-design.ts` / `bedien-woerter.ts`, der Test `bedien-design.test.tsx` bleibt der Wächter.
- **Wörter:** Neue Wörter (Statuszeile, „Passt so“, „Lösungen ansehen“, „Herunterladen“, „Erst Änderungen übernehmen“, Kachel „Aus Material übernehmen“) stehen in `bedien-woerter.ts`. Statuswörter, die auch die Liste benutzt, kommen aus einer gemeinsamen Konstante, damit beide gleich bleiben. Danach `npm run schreibwerk:bauen`/`aufgabenwerk:bauen` (nur falls das Vorschau-Skript Wörter liest), den Hilfetext anpassen und `npm run hilfe:leseseite`.

### D) Änderungen im Überblick

| Bereich | Was | Wo |
|---|---|---|
| Datenbank | 2 neue Felder am Material: Fingerabdruck der Fassung, ausgeblendete Vorschläge (mit Obergrenze) | Migration `werkzeug_ablaeufe` (+ Down-Migration) |
| Server | Speichern: inhaltsgleich → Entwurf löschen; Übernehmen/Öffnen: Fingerabdruck setzen; neue Route „Passt so“ setzen/zurücknehmen; Öffnen liefert die ausgeblendete Liste mit | `…/editor`, `…/editor/veroeffentlichen`, neu `…/editor/hinweise` |
| Skript | Einmalige Bereinigung leerer Entwürfe (mit Trockenlauf) | `scripts/` |
| Baukasten | Menü neu, Katalog-Kachel, Statuszeile, Vorschläge-Kasten, Gliederungszeilen, Lösungs-Hinweis neutral | `baukasten-editor.tsx`, `editor-gliederung.tsx`, `katalog-dialog.tsx` |
| Vorschau | Sprung mit Wort-Markierung, Lage der Block-Leiste | `vorschau-skript.ts`, `vorschau-nachrichten.ts` |
| Texte | Wörter, Hinweissätze, Fundstellen-Regeln, Hilfetext | `bedien-woerter.ts`, `werkzeugkiste-hinweise.ts`, `hilfe-texte.ts` |

**Reihenfolge:** `/frontend` beginnt mit dem Test zu Fund 2 und dem Menü (schnell sichtbar), dann folgen Gliederung, Vorschläge und Block-Leiste. `/backend` übernimmt Fingerabdruck, Speicher-Regel, „Passt so“-Route, Migration und Bereinigungs-Skript.

### E) Pakete
Keine neuen Pakete. Gebraucht werden die vorhandenen: dnd-kit, shadcn (`DropdownMenu`, `AlertDialog`, `Collapsible`), sonner (Toast), lucide (Icons).

## Implementation Notes (Frontend + Backend)
**Fund 2 bestätigt:** Das Öffnen allein schrieb keinen Entwurf. Aber jede neue Objekt-Referenz der Struktur (Umschalten, Aufgabe öffnen und schließen, Rückgängig bis zum Anfang) speicherte einen inhaltsgleichen Entwurf, und nichts räumte ihn wieder weg. Behoben an drei Stellen:
- **Baukasten:** Das automatische Speichern überspringt inhaltsgleiche Stände.
- **Server:** Die übernommene Fassung bekommt einen Fingerabdruck (`fassung_fingerabdruecke`, höchstens zwei, sha256 über JSON mit sortierten Schlüsseln). Ein Entwurf, der ihr gleicht, wird nicht gespeichert bzw. gelöscht (`{stand:null}`); die Statuszeile zeigt dann „Noch nichts geändert“.
- **Alte leere Entwürfe:** Statt eines einmaligen Skripts räumt der tägliche Aufräumlauf (`/api/cron/werkzeugkiste-aufraeumen`, Aufgabe 3) bis zu 40 Zeilen je Lauf auf. **Abweichung vom Tech Design:** Die Übersetzung der Fassung braucht den Kern, der nur in Produktion erreichbar ist. Ein Lauf setzt dabei immer den Fingerabdruck, damit jede Zeile nur einmal geprüft wird; die Bedingung `entwurf_am` schützt gleichzeitige Bearbeitung.

**„Passt so“:** neue Route `PUT …/editor/hinweise` (Lehrkraft/Admin, Zod, nur eigene bzw. bearbeitbare Materialien über `editorZeileOderFehler`). Gespeichert in `ausgeblendete_hinweise` (Titel, Ort, Kurz-Abdruck der Stelle; höchstens 200). Ändert sich die Stelle, passt der Abdruck nicht mehr und der Vorschlag kommt wieder. Kopien starten leer.

**Vorschläge mit Sprung:** `werkzeugkiste-fundstelle.ts` sucht das Wort (du/dein/dir … bzw. Platzhalter) in den sichtbaren Texten und baut den Satz („Kapitel 1 – Hier steht ‚Dein Einstieg‘. Schülermaterial siezt: ‚Ihr Einstieg‘.“). Der Klick wählt den Block, schaltet auf „Bearbeiten“ und markiert das Wort in der Vorschau 5 s lang (CSS Custom Highlight, ändert das DOM nicht). Ohne Fund: Sprung zum Kapitel.

**Gliederung:** Zeilen 32 px am Rechner (Touch 44 px), ohne Kartenrahmen, Typname im `title` und als Vorlesetext. **Block-Leiste:** steht unter dem Block, sonst über der Kapitelüberschrift, sonst am oberen Rand – nie über dem Text.

**Menü:** Teilen … · Lösungen ansehen · Herunterladen · Trenner · Entwurf verwerfen (rot, nur mit Entwurf). Vor dem ersten Übernehmen ausgegraut mit „Erst Änderungen übernehmen“, mit Entwurf der Hinweis „Zeigt den übernommenen Stand“. Toast nach dem Übernehmen mit „Teilen …“. „Aus Material übernehmen“ steht nur noch im Katalog. Im Baukasten gibt es nur Interaktive Seiten, daher hat „Lösungen ansehen“ dort immer eine Ansicht.

**Migration:** `20261214b_proj156_baukasten_aufgeraeumt.sql` – zwei Spalten an `werkzeug_ablaeufe` mit CHECKs, keine RLS-Änderung.

## QA Test Results
**Datum:** 2026-12-14 · **Ergebnis:** bestanden, keine kritischen oder hohen Fehler.

| Kriterium | Ergebnis |
|---|---|
| 1. Menü, Reihenfolge, ausgegraut, Verwerfen nur mit Entwurf, Toast „Teilen …“ | bestanden (Vitest + Browser) |
| 2. Kein Entwurf ohne Änderung, Rückgängig → „Noch nichts geändert“, gleiche Wörter wie die Liste | bestanden (Vitest: 5 Server-Tests, 2 Client-Tests) |
| 2. Alte leere Entwürfe verschwinden | bestanden (Vitest Aufräumlauf, 2 Tests); wirkt in Produktion ab dem nächsten Lauf |
| 3. Vorschläge: schmale Zeile, Klick springt und markiert, Satz mit Richtung, „Passt so“, Kasten verschwindet, Kapitel-Fallback | bestanden (Vitest + Browser: „Dein“ markiert, 0 Speicheraufrufe) |
| 4. Gliederung bei 1280 × 720: vorher 4, jetzt 8 Elemente sichtbar; Handy 46 px | bestanden (Browser-Messung) |
| 5. Lösungs-Hinweis neutral | bestanden |
| 6. Block-Leiste verdeckt keinen Blocktext; `bedien-design.test.tsx` grün | bestanden |
| Texte in `bedien-woerter.ts`, Hilfetext ergänzt (`hilfe-texte.test.ts` grün) | bestanden |

**Tests:** 80 betroffene Testdateien, 1470 Tests grün; voller Lauf zuvor 6135 grün. `tsc` sauber, `npm run build` erfolgreich. Lint: 2 Fehler in unberührten Dateien (bekannt, nicht aus diesem Feature). E2E: `tests/PROJ-156-baukasten-aufgeraeumt.spec.ts` (ohne Anmeldung 401/403).

**Sicherheit:** Neue Route prüft Anmeldung und Rolle, validiert mit Zod (Aktion, Titel ≤ 200, Ort als Liste, Abdruck nur Hex) und erreicht nur Zeilen, die der Nutzer im Baukasten bearbeiten darf. Speicherobergrenzen per CHECK in der Datenbank. Keine RLS-Änderung.

**Bekannte Grenze:** Steht eine Kapitelüberschrift ganz oben im sichtbaren Bereich, kann die Leiste die Überschrift verdecken (nie den Blocktext).

## Deployment
- **Datum:** 2026-12-14
- **Migration:** `proj156_baukasten_aufgeraeumt` in Produktion angewendet (vor dem Code).
- **Code:** liegt fertig auf `claude/modest-noether-fjp6xj`. `main` und Tag `v1.156.0-PROJ-156` stehen noch aus (aus dieser Sitzung nicht erlaubt). Danach baut Vercel („spedilern“) automatisch, und der Status wird „Deployed“.
- Die Migration ist rein ergänzend; der bisherige Code läuft mit ihr unverändert.
