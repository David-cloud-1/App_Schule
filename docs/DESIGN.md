# Design System

> Inspiriert von Duolingo & Instagram — modern, gamifiziert, jugendlich.

## Kernprinzipien

- **Mobile-First:** Alles wird zuerst für das Smartphone designt
- **Gamification-Ästhetik:** Runde Ecken, Animationen, Fortschrittsbalken — wie Duolingo
- **Social Media Feel:** Karten, Stories-ähnliche Layouts, klare Hierarchie — wie Instagram
- **Dark Mode als Standard:** Zeitgemäß, augenschonend, energiesparend
- **Touch-optimiert:** Alle interaktiven Elemente mindestens 44px groß

## Farben

```
Primary:      #58CC02   (Duolingo-Grün — XP, Erfolg, Bestätigung)
Secondary:    #1CB0F6   (Hellblau — Infos, Links, Highlights)
Accent:       #FF9600   (Orange — Streaks, Warnungen, Energie)
Danger:       #FF4B4B   (Rot — Fehler, falsche Antworten)
Gold:         #FFD700   (Gold — Badges, Top-Platzierungen)

Background:   #111827   (Dark — Haupthintergrund)
Surface:      #1F2937   (Cards, Modal-Hintergrund)
Surface2:     #374151   (Erhöhte Elemente, Hover-Zustände)
Border:       #4B5563   (Trennlinien, Input-Rahmen)

Text:         #F9FAFB   (Primärer Text)
TextMuted:    #9CA3AF   (Sekundärer Text, Labels)
```

## Typografie

- **Font:** Inter (Google Fonts) — klar, modern, gut lesbar
- **Headings:** `font-bold`, `tracking-tight`
- **Body:** `font-normal`, `leading-relaxed`
- **Größen:** Mobile-first, mindestens 16px Fließtext (kein eye-strain)

```
H1: text-3xl font-bold
H2: text-2xl font-bold
H3: text-xl font-semibold
Body: text-base
Small: text-sm text-muted
```

## Komponenten-Stil

### Buttons
- Runde Ecken: `rounded-2xl`
- Dicke, solide Buttons mit leichtem Schatten (Duolingo-Stil)
- Hover/Active: leichte Scale-Animation (`scale-95` on press)
- Primary: grüner Hintergrund, weißer Text
- Ghost: transparenter Hintergrund, farbiger Rand

### Cards
- `rounded-2xl`, `bg-surface`, `border border-border`
- Leichter Schatten: `shadow-lg`
- Padding: `p-4` bis `p-6`

### Inputs
- `rounded-xl`, dunkler Hintergrund, farbiger Fokus-Ring
- Keine weißen Inputs — passend zum Dark Mode

### Fortschrittsbalken
- Abgerundet: `rounded-full`
- Grüner Fill mit Shimmer-Animation (wie Duolingo)

### Badges & XP-Chips
- Kleine Pills: `rounded-full px-3 py-1`
- Icon + Text nebeneinander
- Leuchtende Farben auf dunklem Hintergrund

## Animationen

- **Übergangszeit:** 200ms (schnell, nicht störend)
- **Easing:** `ease-out` für Einblenden, `ease-in` für Ausblenden
- **Erfolgs-Animation:** kurzes Bounce/Pulse bei richtiger Antwort
- **Fehler-Animation:** kurzes Shake bei falscher Antwort
- **Streak/XP-Anstieg:** Zahlen-Counter-Animation (`+10 XP` auftauchen)
- Tailwind-Klassen: `transition-all duration-200`, `animate-bounce`, `animate-pulse`

## Icons

- Bibliothek: **Lucide React** (bereits in shadcn/ui enthalten)
- Größen: `size-4` (inline), `size-5` (Buttons), `size-6` (Navigation)
- Keine bunten SVGs — Icons erben Textfarbe

## Layout & Abstände

- **Max-Width:** `max-w-md mx-auto` (Smartphone-Breite, zentriert auf Desktop)
- **Padding:** `px-4` seitlich, `py-6` vertikal
- **Gap:** `gap-3` bis `gap-4` zwischen Cards/Elementen
- **Bottom Navigation:** Fixiert am unteren Rand (wie Instagram/Duolingo)

## Gamification-spezifische UI

- **XP-Anzeige:** Grüne Pill oben rechts mit Blitz-Icon ⚡
- **Streak:** Flammen-Icon mit Tages-Counter 🔥
- **Level-Badge:** Runder Badge mit Nummer, farblich nach Level-Stufe
- **Rangliste:** Nutzer-Avatar + Name + XP, Top-3 mit Gold/Silber/Bronze
- **Richtig/Falsch-Feedback:** Ganzer Screen-Flash (grün/rot) für 500ms

## Dos & Don'ts

**Do:**
- Viel Weißraum (auch im Dark Mode — Luft zwischen Elementen)
- Klare visuelle Hierarchie — eine Hauptaktion pro Screen
- Micro-Animationen für Feedback
- Emojis sparsam als visuelle Anker einsetzen

**Don't:**
- Keine hellen/weißen Hintergründe (Dark Mode only)
- Kein serifenloses Design mit zu vielen verschiedenen Farben
- Keine langen Textwände — kurze Lerneinheiten, kurze Texte
- Kein Desktop-first Layout

---

## Lehrkräfte-Bereich (PROJ-45)

> Die Schülerseite bleibt wie oben beschrieben (Mobile-First, immer dunkel). Der Lehrkräfte-Bereich unter `/admin` ist ein ruhiges Arbeitswerkzeug für Laptop, Beamer und Handy (Vorbilder: Linear, Notion, Vercel).

### Farben nur über Tokens
Im Lehrkräfte-Bereich gibt es **keine festen Farbwerte** (`#111827`, `text-white`, `green-500` …). Jede Farbe kommt aus der Farb-Schicht in `src/app/globals.css` und heißt in Tailwind `ws-*` (Deckkraft geht: `bg-ws-green/15`).

| Token | Zweck | Dunkel | Hell (Standard) |
|---|---|---|---|
| `ws-bg` | Seitenhintergrund | #141714 | #F7F6F2 |
| `ws-surface` | Karten, Tabellen, Dialoge, Seitenleiste | #1B1F1B | #FFFFFF |
| `ws-raised` | Hover, erhöhte Flächen | #242924 | #EFEDE7 |
| `ws-line` | Rahmen, Trennlinien | #343B34 | #DDD9CF |
| `ws-text` | Haupttext | #F1F3EF | #1D2420 |
| `ws-muted` | Nebentext, Labels | #A3ACA4 | #5C655F |
| `ws-faint` | Hinweise, Gruppentitel | #8E978F | #6A726C |
| `ws-green` / `-hover` | Hauptaktion, Erfolg, aktiv | #7ED33C / #6BBB2F | #26640C / #1F520A |
| `ws-blue` / `-hover` | Info, Links | #3EBCF7 / #1CB0F6 | #095F90 / #074E77 |
| `ws-red` / `-hover` | Fehler, Löschen | #FF7B7B / #FF5C5C | #AA2222 / #8E1C1C |
| `ws-orange` | Warnung, „läuft noch“ | #FF9600 | #8D4700 |
| `ws-gold` | Auszeichnungen, „episch“ | #FFD700 | #715900 |
| `ws-on-accent` | Schrift auf gefüllten Farbflächen | #141714 | #FFFFFF |

- **Gefüllte Buttons:** `bg-ws-green hover:bg-ws-green-hover text-ws-on-accent`. Im dunklen Modus ist die Schrift darauf fast schwarz, im hellen weiß. So erreichen beide Modi WCAG AA (Entscheidung 2026-10-26).
- **Getönte Pills/Hinweise:** `bg-ws-<farbe>/15 text-ws-<farbe> border-ws-<farbe>/30`. Die Tönung hinter gleichfarbigem Text beträgt **höchstens /20, bei Rot höchstens /15**. Sonst reicht der Kontrast nicht, und der Test schlägt fehl.
- **Ausnahmen:** Papier-Ansichten (Druckbögen, QR-Code-Hintergrund) bleiben bewusst `bg-white text-black`.
- Neue Tokens immer in **beiden** Modi (und im Block „Wie System“) anlegen. Der Test `src/lib/workspace-theme.test.ts` prüft die Kontraste (Text ≥ 4,5 : 1).

### Farbe = Bedeutung (PROJ-135)
| Farbe | Steht für | Nie für |
|---|---|---|
| **Grün** | Hauptaktion (höchstens eine je Seite, im Dialog der bestätigende Knopf), Erfolg (Toast, Häkchen, richtige Antwort, Fortschritt), Status „läuft“ und „fertig“, Schalter und Checkbox an, Tastatur-Fokus | aktiv, gewählt, Zähler, Zeilenaktionen |
| **Neutral** (`ws-text` auf `ws-raised`, Rand `ws-muted`) | aktiver Menüpunkt, gewähltes Segment, aktiver Reiter, Filter-Pille, Auswahlkarte, Zeile mit Häkchen, Zähler, aktueller Schritt, „heute“, angeheftet | – |
| **Blau** | Info, Links, Datei wird über ein Feld gezogen; im Baukasten die Bearbeiten-Leiste | gefüllte Knöpfe |
| **Orange** | Warnung, „Vertretung fehlt“, „wartet auf dich“ (auch Zähler) | – |
| **Rot** | Fehler, Löschen, wirklich Dringendes | bloße Aufmerksamkeit |
| **Gold** | Auszeichnungen | – |

- **Eine Quelle:** `src/components/admin/auswahl-optik.ts` (gewählt, aktiv, Reiter, Menüpunkt, Zähler). Neue Auswahl-Stellen benutzen diese Klassen. Der Zustand muss auch ohne Farbe erkennbar sein (Fläche, Rand, Schriftstärke, Strich).
- **Eine grüne Aktion:** Grün gefüllt ist immer nur der nächste Schritt. Hängt er vom Stand ab (erst „Auftrag kopieren“, dann „Weiter“), wechselt das Grün mit. Aktionen in Zeilen und Listen sind Umriss.
- **Ausnahmen:** Messwerte mit Ampel (Aufgabenanalyse, Lösungsquote) dürfen Grün, Orange und Rot zeigen. Kennfarben, die Nutzer selbst wählen oder die Gruppen unterscheiden (Abwesenheitsarten, Werkzeug-Gruppen, Avatare), sind keine Zustände.
- **Pillen:** höchstens **zwei** je Zeile, zuerst Status, dann was zu tun ist. Alles andere ist Text. Bereich über `DepartmentTag` (nur bei „Alle Bereiche“), Fach über `FachKuerzel` (Kürzel, voller Name im `title`).
- **Fokus ist ein grüner Ring, „gewählt“ nie ein Ring.** Sonst überdeckt das eine das andere.
- **Text:** Titel, Datum und Status einer Zeile in `ws-text`. `ws-muted` nur für Nebentext und Labels, `ws-faint` nur für Hinweise und Gruppentitel, nie auf `ws-raised`.

### Darstellung
- Wählbar im Konto-Menü und in der Schnellsuche: **Hell** (Standard, warmes Beige), **Dunkel**, **Wie System**. Schrift im Bereich: Figtree (Schülerseite bleibt Inter). Gemerkt als Cookie `ws_theme`, deshalb erscheint die Seite ohne Aufblitzen.
- Der Rahmen setzt `data-ws-theme` an `.ws-root`. Über `html:has(.ws-root…)` gelten die Werte auch für Dialoge, Menüs und Toasts.
- Druck ist immer hell auf weiß, ohne Navigation und Kopfzeile.

### Layout
- **Rahmen:** shadcn-`Sidebar` (einklappbar auf Icons, Zustand im Cookie `sidebar_state`, ⌘B / Strg+B) ab 1024 px. Darunter (Handy, Tablet hochkant) eine Schublade, die nach Auswahl, beim Tippen daneben und per Wischen schließt.
- **Kopfzeile:** Desktop mit Brotkrumen und Suchfeld (⌘K), Handy mit Menü, Seitentitel, Suche und Konto.
- **Seitenkopf:** Jede Seite beginnt mit `AdminPageHeader` (Titel, ein Satz Beschreibung, rechts die Aktionen). Es gibt **höchstens eine** grüne Hauptaktion, weitere Aktionen sind `variant="outline"`. Detailseiten übergeben `breadcrumb={titel}`.
- **Breite:** Inhalt bis `max-w-screen-2xl`, Tabellen und Listen nutzen die Breite. Formulare und Lesetexte bleiben schmal (`max-w-xl` bis `max-w-3xl`, Beschreibungen `max-w-prose`).
- **Tabellen:** Nur über `AdminList` (siehe „Listen“). Der Rahmen scrollt in sich, die Seite nie seitlich. `ws-table-sticky` (stehende erste Spalte) bleibt den begründeten Ausnahmen vorbehalten, z. B. der CSV-Vorschau.
- **Bedienelemente** mindestens 44 × 44 px (`min-h-11`, `size-11`). Auf Touch-Geräten vergrößert `globals.css` alle Buttons im Bereich automatisch auf 44 px; Checkboxen und Schalter sind ausgenommen und bekommen ihre Fläche über das Label.
- **Hauptaktion:** Im Seitenkopf rechts, auch auf Detailseiten (Status-Aktionen). Bei leerer Liste steht sie nur im Leerzustand, nicht zusätzlich im Kopf.
- **Tastenkürzel** über `useIsApplePlatform()` anzeigen: ⌘ auf Apple-Geräten, sonst Strg.

### Listen (PROJ-139)
- **Ein Baustein:** `AdminList` aus `src/components/admin/liste`. Die Seite beschreibt ihre Spalten **einmal** (`title`, `status`, `detail`). Ab 1024 px entsteht daraus eine Tabelle, darunter Karten. Es wird nur eine Form gebaut, gedruckt wird immer die Tabelle.
- **Höchstens 5 Spalten;** Häkchen- und Aktionsspalte zählen nicht mit. Reihenfolge: was es ist, Status, Wichtigstes, Datum. Der Rest steht in der zweiten Zeile des Titels, beim Aufklappen oder in der Detailansicht. Keine Angabe geht verloren.
- **Lange Texte** in Zellen mit `line-clamp` und `title` kürzen, nicht mit `truncate`: Das hält die volle Breite und drückt die Tabelle über den Rand.
- **Aktionen rechts,** die Spalte bleibt stehen (`ws-table-actions`). In Karten stehen sie unten rechts. Ohne Aktionen entfällt die Spalte.
- **Zahlen in Worten,** wo sie sonst rätselhaft sind („2 von 3 abgegeben“ statt „2/3“).
- **Leer wegen Filter:** `AdminFilterEmpty`. Leer ohne Filter: `AdminEmptyState` mit der Hauptaktion.

### Filter (PROJ-139)
- **Ein Baustein:** `AdminFilterBar` mit `useListFilters`. Die Seite beschreibt ihre Filter einmal, der erste ist der Hauptfilter.
- **Sichtbar:** Suche, Hauptfilter, „Filter (n)“. Am Laptop stehen bis zu zwei Filter offen, ab drei nur der Hauptfilter. Am Handy immer nur er.
- **Öffnen:** Laptop = Fenster am Knopf, Handy = Schublade von unten. Änderungen wirken sofort, die Liste verschiebt sich nie.
- **„Filter aktiv:“** je Filter eine Marke mit × und „Zurücksetzen“. Eine Vorgabe (laufendes Schuljahr) ist als Marke sichtbar, zählt aber nicht mit. Marken sind keine Pillen im Sinn der Zwei-Pillen-Regel.
- **Merken:** Filter stehen in der Adresse, der Suchtext nie (er kann Namen enthalten); ihn hebt der Verlaufseintrag auf. Eine Änderung legt keinen Verlaufseintrag an.
- **Sortieren** ist kein Filter: in den Spaltenüberschriften, sonst im Filter-Fenster.
- **Bereich** wählt nur der Umschalter oben (Ausnahme Lehrerzimmer). Filter stehen nie vor einer leeren Liste ohne Einträge.

### Anlegen (PROJ-135)
- **Kurz = Dialog:** bis etwa 5 Felder, ein Schritt (Fach, Thema, Konto, Shop-Gegenstand).
- **Lang = eigene Seite mit Schritten,** Vorbild „Leistungsnachweis anlegen“ (PROJ-133).
- **Nie Dialog im Dialog.** Braucht ein Schritt einen zweiten: Schritt im selben Dialog, ausklappbarer Bereich oder eigene Seite. Erlaubt ist die Rückfrage per `AlertDialog` („Wirklich löschen?“). Wechselt ein Dialog zu einem anderen, schließt sich der erste vorher.
- **Ausnahme:** Im Baukasten am Handy darf über der Schublade ein Auswahlfenster liegen (Katalog, Bildauswahl, Bild beschriften).
- **Ungespeichertes** auf einer eigenen Seite fragt vor dem Verlassen nach: `useLeaveGuard` aus `src/hooks/use-leave-guard.ts`.

### Hilfe und Start (PROJ-140)
- **Ein Hilfe-Knopf:** Den Knopf „Hilfe“ setzt `AdminPageHeader` selbst, immer Umriss, ganz rechts oben (am Handy nur „?“ neben dem Titel). Keine Seite baut einen eigenen. Seiten ohne Text haben keinen Knopf, nie ein leeres Feld. Werkzeug-Abläufe und Baukasten behalten ihre eigene Hilfe.
- **Neue Seite:** Adresse in `src/lib/hilfe-seiten.ts`, Text in `src/lib/hilfe-texte.ts`. Teilen sich Reiter eine Adresse, nennt die Seite ihren Text über `hilfe`. Ändert sich ein Ablauf oder ein Knopfname, ändert sich der Hilfetext mit; danach `npm run hilfe:leseseite`.
- **Aufbau der Texte:** Wozu? (1–2 Sätze) · So geht’s (2–5 Aufgaben mit höchstens 5 Schritten, je höchstens 20 Wörter) · Begriffe (0–5). Duzen, Wörterliste, keine Technik-Wörter. Knopfnamen stehen als `**Name**` und müssen wörtlich so in der Oberfläche vorkommen. Der Test `hilfe-texte.test.ts` prüft das.
- **Das Feld** öffnet sich nie von selbst, schließt beim Seitenwechsel, liegt unter jedem Dialog und hält den Fokus nicht fest. Laptop: Feld rechts ohne Abdunkeln. Handy: Schublade von unten. Beim Schließen geht der Fokus zum Knopf zurück.
- **Verschwindet ein Element samt Knopf** (z. B. Karte ausblenden), bekommt ein sinnvolles Ziel den Fokus, nie der Seitenanfang.
- **Start:** Hinweise zu Abwesenheiten, Zu erledigen, Erste Schritte, Läuft gerade, Weitermachen, Meine Fächer. Karten, die nachladen, zeigen bis dahin nichts. Keine feste Linkliste und kein Begrüßungsfenster.
- **Schrittliste:** „2 von 5 erledigt“ in Worten; erledigt = Häkchen und Vorlesetext; der nächste Schritt neutral hervorgehoben (Fläche, Strich, „Als Nächstes“). Alle Knöpfe Umriss. Geht ein Schritt noch nicht, steht der Grund da.

### Bedienmuster (PROJ-83)
- **Auswahl mit wenigen Werten:** bis 4 Werte = `AdminSegmented` (alle Werte sichtbar, 44 px, Pfeiltasten), mehr als 4 = Dropdown. Pflicht: `ariaLabel`. Nie Pillen-Gruppen mit `aria-pressed` für eine Auswahl nachbauen.
- **Tabs:** `AdminTabs*` aus `admin-tabs.tsx` (neutral unterstrichen, 44 px, scrollt in sich). Tabs wechseln Ansichten, Segmente wählen Werte. `ui/tabs.tsx` bleibt für die Schülerseite.
- **Zeilenaktionen:** `AdminRowActions` = ein sichtbares Bearbeiten-Symbol plus `⋯`-Menü (Verlauf, weitere Aktionen). Löschen steht im Menü ganz unten, rot, und fragt weiter per `AlertDialog`. Icons als fertiges Element übergeben, nie als Funktion (Server/Client-Grenze).
- **Zahlen in Seitenköpfen** („N Fragen insgesamt“) erscheinen erst nach dem Laden; bis dahin „Wird geladen …“, nie „0“.
- **Zuletzt geändert:** Bestandsinhalte mit dem Urheber „Stand bei Einführung“ zeigen die Zeile nicht.

### Zustände (`src/components/admin/admin-states.tsx`)
- **Laden:** `AdminLoadingState` (`table`, `list`, `cards`, `form`) oder Skeleton-Zeilen in Tabellenform. Kein Drehkreis über die ganze Seite.
- **Leer:** `AdminEmptyState`: Icon, ein Satz, die passende Hauptaktion.
- **Fehler:** `AdminErrorState`: verständlicher Satz und „Erneut versuchen“, keine technischen Texte.
- **Erfolg:** kurzer Toast (`toast.success`). Löschen immer erst nach `AlertDialog`.

### Barrierefreiheit
- Link „Zum Inhalt springen“, sichtbarer Fokus (`focus-visible:ring-ws-green`), Icons ohne Text mit `aria-label`.
- Animationen höchstens 200 ms. Bei „Bewegung reduzieren“ entfallen sie im ganzen Bereich.
- Lange Namen werden mit „…“ gekürzt, der volle Text steht im `title`.

### Bearbeiten-Leiste im Baukasten (PROJ-117, PROJ-118)
- **Eine Leiste für alles:** Lehrtext, Aufgabe, Thema, Deckblatt und Bildunterschrift zeigen beim Bearbeiten in der Seite dieselbe Leiste: links der Name des Elements, in der Mitte nur, was dort geht, rechts immer „Fertig“. Am Rechner klebt sie oben am geöffneten Element, am Handy unten über der Tastatur. Esc = Fertig. Während ein Element in der Seite offen ist, ist die Schublade zu (nie zwei Leisten).
- **Eine Quelle:** Grundform (`elementLeisteCss`), Farben und Maße in `src/components/werkzeugkiste/editor/bedien-design.ts`; alle Wörter in `bedien-woerter.ts` (Textknöpfe, Kasten, Fertig, Element-Leiste, Block-Leiste). Schreibwerk, Aufgabenwerk, Vorschau-Skript und Schublade (`text-editor.tsx`) lesen daraus.
- **Ganze Wörter, keine Kürzel:** Fett, Kursiv, Überschrift, Unterüberschrift, Aufzählung, Nummerierung, Link, „Kasten einfügen …“ (im Kasten: „Kasten ändern …“), „Als HTML bearbeiten“, Fertig. Aufgaben: Duplizieren, Löschen, „Mehr …“ (Aufgabentyp ändern, Quelltext), Fertig – keine Formatknöpfe.
- **Block-Leiste beim Anklicken:** immer Name · Bearbeiten · Darunter einfügen · Duplizieren · ⋯ · Löschen (was nicht geht, fehlt; die Reihenfolge bleibt). „Bearbeiten“, Doppelklick und Enter öffnen die Leiste oben, wo das in der Seite geht, sonst die Schublade.
- **Maße:** Knopfhöhe 36 px am Rechner, 44 px auf Touch-Geräten. Rundung 8 px, Leiste 10 px. Ist die Leiste schmaler als 560 px, bleibt sie einzeilig und die Mitte scrollt waagerecht.
- **Regel:** Neue Bearbeitungsstellen übernehmen diese Leiste und Quelle, statt eine eigene Optik oder eigene Wörter zu erfinden. Der Test `bedien-design.test.tsx` schlägt fehl, wenn eine Stelle eine eigene Bedien-Farbe, eigene Beschriftungen oder Kürzel einbaut. Nach Änderungen an der Quelle `npm run schreibwerk:bauen` und `npm run aufgabenwerk:bauen`.

### Wörterliste (PROJ-130)
**Ein Wort, eine Bedeutung.** Gilt für alle sichtbaren Texte im Lehrkräfte-Bereich, „Übungsprüfung“ auch auf der Schülerseite. Namen für Menü und Seitenköpfe stehen in `src/lib/begriffe.ts`, die Wörter des Baukastens in `bedien-woerter.ts`. Der Test `src/lib/begriffe.test.ts` schlägt fehl, wenn ein alter Begriff zurückkommt. Code, Datenbank und Seitenadressen behalten ihre Namen.

| Wir sagen | Bedeutung | Nicht mehr |
|---|---|---|
| **Bereich** | Spedition oder Tourismus | Fachbereich, Zielbereich |
| **Gebiet** | Gliederung der Leitlinien (z. B. „Interne Kommunikation“) | Bereich (das bleibt Spedition/Tourismus) |
| **Abteilung** (mit Erklärsatz) | Abteilung der Schule, nur bei den Abwesenheiten | – |
| **Übungsprüfung** | frei, ohne Note | Prüfungssimulation, Prüfungsset, Prüfung üben |
| **Stufe** | Jahrgangsstufe 10, 11, 12 | Klasse, Klassenstufe, „Kl.“ |
| **Klasse** | nur SP10C usw. | – |
| **Thema** | nur Lernthema | – |
| **Kapitel** | Abschnitt einer Lernseite im Baukasten | Thema |
| **Abwesenheiten** | wer fehlt wann | Kalender |
| **Vertretung fehlt** | Status und Filter bei Abwesenheiten | Offen |
| **Offen** | nur: Leistungsnachweis läuft | – (Meldungen: „Neu“ / „Zu prüfen“, Fragentyp: „Freitext“) |
| **Für Azubis (Link)**: an / aus | Link ohne Konto | Öffentlich, Link für alle |
| **Lösungen (Link)** | Link ohne Anmeldung zu allen Lösungen einer Interaktiven Seite, für Lehrkräfte (PROJ-151); in Zeilen „Lösungen per Link an“ | Lösungsfreigabe, Lösungs-Link für alle |
| **Fürs Kollegium (Regal)**: an / aus | Teilen mit Lehrkräften | privat („Teilen …“ ist seit PROJ-143 der Menüpunkt für Regal und Azubi-Link) |
| **Änderungen übernehmen** | neue Fassung im Baukasten | Veröffentlichen (im Lehrerzimmer bleibt es) |
| **Kopie bearbeiten** | aus dem Regal | Anpassen |
| **Eigene Seite bauen** | leere Seite im Baukasten | Leere Seite anlegen |
| **Shop-Gegenstände** | Katalog im Shop | Items, Hof-Items |
| **Ausgeschlossene Fragen** | Fragen, die frühere Auswertungen für Nachweise ausgeschlossen haben | Gesperrte Fragen |
| **Dauer** | Zeit zum Bearbeiten, ab dem Start einer Person | Bearbeitungszeit je Teilnehmer |
| **Was?** · **Prüfen** · **Wann und für wen?** | die drei Schritte beim Anlegen eines Nachweises | – |
| **Level**, **Lernrunde** | – | Lvl, Session |
| **Auftrag für die KI**, **Antwort der KI** | kopieren und einfügen | Prompt, Antwort (als Schrittname) |

Jede Seitenbeschreibung ist **ein** Satz, der sagt, was man auf der Seite tut. „Nicht zu verwechseln mit …“ zeigt einen unklaren Begriff und ist nicht erlaubt.
