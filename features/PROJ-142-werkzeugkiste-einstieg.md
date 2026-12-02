# PROJ-142: Werkzeugkiste – klarer Einstieg und KI-Weg erklärt (Phase 6, Teil 4a)

## Status: Planned
**Created:** 2026-12-02
**Last Updated:** 2026-12-02

## Worum es geht

Wer die Werkzeugkiste zum ersten Mal öffnet, weiß heute nicht, wie sie funktioniert und womit man anfängt. Dieses Feature löst die Befunde **B51–B54** aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md):

| # | Befund heute |
|---|---|
| B51 | Der KI-Weg (Auftrag kopieren → in eigene KI einfügen → Antwort zurückholen) wird nirgends erklärt, außer im Hilfe-Text, den niemand von selbst öffnet. |
| B52 | Grüner Knopf „Skript hochladen“ und zwölf Werkzeug-Kacheln konkurrieren. Der Knopf wählt still das Werkzeug „Ganzes Skript“. Wer ein Kahoot-Quiz wollte, merkt das erst später. |
| B53 | „Podcast – kommt bald“ steht gleichrangig zwischen fertigen Werkzeugen. |
| B54 | Im Ablauf steht die Hilfe-Karte am Handy und Tablet über dem Upload-Feld und schiebt es aus dem Bild. |

Materialien und Regal (B56, B57, B59, B61) kommen in ein eigenes Feature (Teil 4b).

## Entscheidungen (Nutzer, 2026-12-02)

- **E1 – KI-Weg:** Karte oben im Reiter „Werkzeuge“ mit drei Schritten in Bildern. Sie lässt sich ausblenden. Das bleibt **pro Konto** gemerkt. Sie öffnet sich nie als Fenster.
- **E2 – Einstieg:** Erst Werkzeug, dann Skript. Im Reiter „Werkzeuge“ gibt es keinen grünen Knopf mehr, die Kacheln sind der Einstieg. In „Meine Materialien“ und im Regal führt die Hauptaktion **„Neues Material“** zum Reiter „Werkzeuge“. Es gibt keine stille Vorgabe „Ganzes Skript“ mehr.
- **E3 – Unfertige Werkzeuge:** ganz ausblenden (heute nur Podcast), bis sie fertig sind.
- **E4 – Hilfe im Ablauf:** Unter 1280 px steht die Hilfe-Karte **unter** dem Inhalt des Schritts (Upload-Feld, Einstellungen …). Ab 1280 px bleibt das Seitenfeld rechts wie heute.

## Dependencies
- Requires: PROJ-51 (Werkzeugkiste Rahmen), PROJ-54 (Werkzeuge), PROJ-87 (Assistent „Schritt für Schritt“), PROJ-94 (Eigene Seite bauen)
- Folgt den Regeln aus PROJ-135 (eine grüne Aktion, Farbe = Bedeutung) und PROJ-140 (Hilfe-Knopf, kein Begrüßungsfenster, Fokus beim Ausblenden)

## User Stories
- Als **Lehrkraft, die die Werkzeugkiste zum ersten Mal öffnet**, möchte ich auf einen Blick sehen, wie der Weg über meine eigene KI funktioniert, damit ich mich traue anzufangen.
- Als **Lehrkraft** möchte ich zuerst wählen, *was* ich machen will (Kahoot-Quiz, Arbeitsblatt …), und dann mein Skript hochladen, damit ich nicht aus Versehen etwas anderes bekomme.
- Als **Lehrkraft, die die Werkzeugkiste kennt**, möchte ich die Erklärung ausblenden können, damit sie mir nicht jedes Mal Platz wegnimmt.
- Als **Lehrkraft** möchte ich nur Werkzeuge sehen, die ich auch benutzen kann, damit ich nicht auf „kommt bald“ klicke.
- Als **Lehrkraft am Handy oder Tablet** möchte ich im ersten Schritt sofort das Upload-Feld sehen, damit ich nicht erst an der Hilfe vorbeiscrollen muss.
- Als **Lehrkraft, die die Erklärung ausgeblendet hat**, möchte ich sie über „Hilfe“ wiederfinden.

## Acceptance Criteria

### A. Erklärung des KI-Wegs (B51)
- [ ] Im Reiter „Werkzeuge“ steht über den Kacheln eine Karte mit dem Titel „So funktioniert die Werkzeugkiste“ und drei nummerierten Schritten: **Auftrag kopieren** → **in deine KI einfügen** → **Antwort zurück in die App**. Jeder Schritt hat ein kleines Bild bzw. Symbol und höchstens einen kurzen Satz.
- [ ] Die Karte sagt in einem Satz, dass das kostenlos ist und mit jeder gängigen KI geht (z. B. ChatGPT, Copilot, Claude).
- [ ] Die Karte hat einen Knopf „Ausblenden“ (Umriss oder Symbol mit `aria-label`). Danach erscheint sie für dieses Konto nicht mehr, auch nicht auf anderen Geräten oder nach dem Abmelden.
- [ ] Nach dem Ausblenden bekommt die Überschrift der ersten Werkzeug-Gruppe den Fokus (nicht der Seitenanfang).
- [ ] Bis bekannt ist, ob die Karte ausgeblendet wurde, zeigt die Seite an ihrer Stelle nichts (kein Aufblitzen der Karte).
- [ ] Der Hilfe-Text „Werkzeugkiste: Werkzeuge“ (`hilfe-texte.ts`) erklärt den KI-Weg weiterhin. Die ausgeblendete Karte lässt sich dort über „So funktioniert die Werkzeugkiste wieder anzeigen“ zurückholen.
- [ ] Am Handy stehen die drei Schritte untereinander, ab Tablet nebeneinander. Kein Seitwärtsscrollen.
- [ ] Die Karte ist keine Pille und kein Hinweis in Warnfarbe: neutrale Fläche (`ws-surface`, Rand `ws-line`), Schrittnummern neutral.

### B. Einstieg über die Werkzeuge (B52)
- [ ] Im Reiter „Werkzeuge“ gibt es im Seitenkopf **keinen** grünen Knopf. Ein Satz über den Kacheln sagt: „Wähle, was du machen willst. Danach lädst du dein Skript hoch.“
- [ ] Ein Klick auf eine Werkzeug-Kachel startet den Ablauf mit diesem Werkzeug (wie heute).
- [ ] In den Reitern „Meine Materialien“ und „Regal“ heißt die grüne Hauptaktion **„Neues Material“** und wechselt zum Reiter „Werkzeuge“ (gleiche Seite, Adresse ohne `?tab=`, Fokus auf den Seitentitel oder die Karte).
- [ ] Der Leerzustand von „Meine Materialien“ führt ebenfalls zu „Neues Material“ → Reiter „Werkzeuge“ (nicht mehr direkt zum Hochladen).
- [ ] „Eigene Seite bauen“ bleibt als Umriss-Knopf in „Meine Materialien“ und als Kachel unter „Selbst bauen“.
- [ ] Wird `/admin/werkzeugkiste/neu` **ohne** gültiges, fertiges Werkzeug aufgerufen (alter Link, Lesezeichen, `?werkzeug=podcast`), leitet die App zum Reiter „Werkzeuge“ weiter. Es gibt keine stille Vorgabe „Ganzes Skript“ mehr.
- [ ] Schritt 1 des Ablaufs zeigt oben, welches Werkzeug gewählt ist (heute schon als Kurzinfo), mit dem Link „Anderes Werkzeug wählen“ zurück zum Reiter „Werkzeuge“. Solange noch nichts hochgeladen ist, geht dabei nichts verloren.
- [ ] Die Hilfe-Texte (`hilfe-texte.ts`, `werkzeugkiste-hilfe-texte.ts`) und andere Stellen, die „Skript hochladen“ als Knopfnamen nennen, werden angepasst. Der Test `hilfe-texte.test.ts` bleibt grün (Knopfnamen kommen wörtlich in der Oberfläche vor).

### C. Unfertige Werkzeuge (B53)
- [ ] Werkzeuge, die noch nicht fertig sind (heute: Podcast), erscheinen weder als Kachel noch in einer Auswahl noch in der Schnellsuche.
- [ ] Eine Gruppe, die dadurch nur noch ein Werkzeug hat („Zum Hören“: Lernlied), bleibt mit diesem einen stehen. Hätte eine Gruppe gar keins mehr, entfällt ihre Überschrift.
- [ ] Ein Test stellt sicher, dass keine Kachel „kommt bald“ mehr erscheinen kann.

### D. Hilfe im Ablauf (B54)
- [ ] Unter 1280 px steht die Hilfe-Karte des Assistenten **unter** dem Inhalt des Schritts, in Schritt 1 also unter dem Upload-Feld bzw. dem Feld für Link und Transkript. Das Upload-Feld ist bei 375 × 667 px ohne Scrollen sichtbar.
- [ ] Ab 1280 px bleibt das Seitenfeld rechts unverändert.
- [ ] „Zeig mir die Stelle“ (Hervorheben eines Felds aus der Hilfe) funktioniert weiter. Das Feld wird dabei in den sichtbaren Bereich geholt.
- [ ] Der Hilfe-Knopf in der Kopfzeile des Ablaufs bleibt. Öffnet man die Hilfe darüber, springt die Seite zur Karte und gibt ihr den Fokus.

### E. Absicherung
- [ ] Bestehende Tests der Werkzeugkiste bleiben grün oder werden bewusst angepasst (Begründung in den Implementation Notes).
- [ ] Neue Tests: Karte ausblenden und gemerkt, Weiterleitung von `/neu` ohne Werkzeug, keine unfertigen Werkzeuge, Reihenfolge der Hilfe-Karte unter 1280 px.
- [ ] B51–B54 werden im Plan abgehakt.

## Edge Cases
- **Speichern des Ausblendens scheitert** (offline, Server-Fehler): Die Karte verschwindet trotzdem für diese Sitzung. Kein Fehler-Toast. Beim nächsten Besuch erscheint sie wieder.
- **Abfrage, ob ausgeblendet, scheitert:** Die Karte erscheint (lieber einmal zu viel erklären als nie).
- **Lehrkraft wechselt zwischen Geräten:** Ausgeblendet gilt überall, weil es am Konto hängt.
- **Alter Link mit Werkzeug, das inzwischen fertig ist** (`?werkzeug=kahoot`): startet wie heute direkt.
- **Alter Link mit unbekanntem oder unfertigem Werkzeug:** Weiterleitung zum Reiter „Werkzeuge“, ohne Fehlermeldung.
- **Ablauf schon angelegt (nach dem Upload)** und Lehrkraft will ein anderes Werkzeug: nicht Teil dieses Features. Der Link „Anderes Werkzeug wählen“ steht nur in Schritt 1 vor dem Hochladen.
- **Super-Admin, Bereichs-Admin, Lehrkraft:** alle sehen dieselbe Karte und dieselben Werkzeuge. Die Werkzeugkiste ist bereichsfrei.
- **„Bewegung reduzieren“:** Die Karte erscheint und verschwindet ohne Animation.
- **Druck:** Die Karte wird nicht mitgedruckt.

## Technical Requirements
- Wörter nach der Wörterliste (DESIGN.md): „Auftrag für die KI“, „Antwort der KI“, keine Wörter wie Prompt oder JSON.
- Farben nur über `ws-*`-Tokens, eine grüne Aktion je Seite (im Reiter „Werkzeuge“ keine).
- Bedienelemente mindestens 44 × 44 px.
- Die Karte lädt keine großen Bilder: Symbole (Lucide) oder kleine Inline-Grafiken.
- Kein Dev-Server und kein Playwright auf dem MacBook. Geprüft wird mit Vitest, Build und von Hand im Browser nach dem Deploy.

## Nicht in diesem Feature
- Meine Materialien: „Bearbeiten“ sichtbar, Suchfeld, ⋯-Menü (B56, B57, B59) → Teil 4b
- Regal: Vorschau, sprechende Titel, Urheber (B61) → Teil 4b
- Baukasten: Block-Leiste, Gliederung (B63, B64)
- Neue Werkzeuge oder den Podcast fertig bauen
- Werkzeug nach dem Hochladen wechseln

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
