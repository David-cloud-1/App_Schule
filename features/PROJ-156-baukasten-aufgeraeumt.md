# PROJ-156: Baukasten aufgeräumt – Menü, Status, Verbesserungsvorschläge und Gliederung

## Status: Planned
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
- [ ] „Aus Material übernehmen“ steht im Katalog von **„+ Element“** (eigene Kachel oder Reiter „Aus Material“), nicht mehr im ⋯-Menü. Der Ablauf selbst (PROJ-108) bleibt gleich.
- [ ] Das ⋯-Menü enthält in dieser Reihenfolge: **Teilen …**, **Lösungen ansehen**, **Herunterladen** · Trenner · **Entwurf verwerfen** (rot).
- [ ] Teilen, Lösungen ansehen und Herunterladen beziehen sich auf die **übernommene** Fassung. Vor dem ersten Übernehmen sind sie ausgegraut mit „Erst Änderungen übernehmen“. Was beim Format nie geht, fehlt.
- [ ] „Entwurf verwerfen“ erscheint nur, wenn ein Entwurf existiert, und fragt weiter per `AlertDialog`.
- [ ] Nach erfolgreichem „Änderungen übernehmen“: Erfolgs-Toast mit Knopf „Teilen …“ (E3).

### 2. Status und Entwurf
- [ ] **Zuerst prüfen**, ob bloßes Öffnen (oder Umschalten Bearbeiten/Ausprobieren, Aufklappen, Auswählen) einen Entwurf anlegt. Wenn ja, ist das ein Fehler. Ein Entwurf entsteht erst bei einer echten inhaltlichen Änderung.
- [ ] Bestehende „leere“ Entwürfe (Entwurf inhaltsgleich mit der übernommenen Fassung) zeigen in der Liste **keine** Pille „Änderungen noch nicht übernommen“ mehr.
- [ ] Die Statuszeile im Baukasten nutzt dieselben Wörter wie die Liste: „Noch nichts geändert“ · „Wird gespeichert …“ · „Entwurf gespeichert · noch nicht übernommen“ · nach dem Übernehmen „Alles übernommen“.
- [ ] Rückgängig bis zum Ausgangsstand macht den Entwurf wieder inhaltsgleich, und die Statuszeile zeigt dann „Noch nichts geändert“.

### 3. Verbesserungsvorschläge
- [ ] Zugeklappt ist der Kasten eine schmale Zeile („3 Verbesserungsvorschläge“), in neutraler oder oranger Tönung laut Farbregel (höchstens /15–/20).
- [ ] Jeder Vorschlag ist anklickbar. Der Klick springt in der Vorschau zur betroffenen Stelle, wählt den Block aus und markiert die Fundstelle (z. B. das Wort „Dein“).
- [ ] Jeder Vorschlag hat einen Satz, was zu tun ist, z. B. „Hier steht ‚Dein Einstieg‘. Schülermaterial siezt: ‚Ihr Einstieg‘.“. Die Richtung (Du → Sie) ist eindeutig.
- [ ] Jeder Vorschlag hat „Passt so“. Er verschwindet dann für dieses Material (E2) und kommt erst wieder, wenn sich die Stelle ändert.
- [ ] Sind alle Vorschläge erledigt oder ausgeblendet, verschwindet der Kasten ganz (kein „0 Vorschläge“).
- [ ] Gibt es zu einem Vorschlag keine genaue Stelle, springt der Klick zum Kapitel.

### 4. Gliederung
- [ ] Elementzeilen sind höchstens 44 px hoch (Touch: 44 px Mindesthöhe), ohne Kartenrahmen je Element. Das Kapitel bleibt als Gruppe erkennbar.
- [ ] Je Zeile: Griff, Typ-Icon (mit Typname im `title` und `aria-label`), Titel, ⋯. Der Typname steht nicht mehr als Text, damit mehr Titel sichtbar ist.
- [ ] Ist der Titel bei mehreren Elementen gleich angefangen, ist er durch die größere Breite unterscheidbar. Der volle Titel steht im `title`.
- [ ] Bei 1280 × 720 sind mindestens doppelt so viele Elemente sichtbar wie heute (heute: 4).
- [ ] Ziehen, Auswählen, Mehrfachauswahl und ⋯-Menü funktionieren wie bisher (PROJ-101/102).

### 5. Lösungs-Anzeige
- [ ] „Lösungen sichtbar – nur in ‚Bearbeiten‘“ ist neutral (`ws-muted`, Icon ohne Grün).

### 6. Block-Leiste
- [ ] Die Block-Leiste verdeckt keinen Text des ausgewählten Blocks. Ist der Block höher als der sichtbare Bereich, steht sie am oberen Rand des sichtbaren Teils oder außerhalb des Blockrahmens, nicht über dem Text.
- [ ] `bedien-design.test.tsx` läuft durch, keine eigenen Farben und Wörter.

### Texte
- [ ] Neue Wörter stehen in `bedien-woerter.ts`. Der Hilfetext des Baukastens ist angepasst („Aus Material übernehmen“ jetzt unter „+ Element“).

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
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
