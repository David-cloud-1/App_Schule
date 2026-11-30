/**
 * PROJ-135: eine Quelle für „gewählt“ und „aktiv“ im Lehrkräfte-Bereich.
 *
 * Grün heißt Hauptaktion, Erfolg, „läuft/fertig“, Schalter an und Tastatur-Fokus.
 * Gewählt und aktiv sind deshalb neutral: Fläche `ws-raised`, Rand `ws-muted`
 * (mindestens 3 : 1 gegen die Umgebung), Schrift `ws-text`, halbfett. So bleibt
 * der Zustand auch ohne Farbe erkennbar. Der grüne Fokus ist immer ein Ring,
 * der gewählte Zustand nie – beide sind auch gleichzeitig unterscheidbar.
 *
 * Neue Auswahl-Stellen benutzen diese Klassen, statt eigene zu erfinden.
 * Die Klassen stehen ausgeschrieben da, weil Tailwind zusammengesetzte Namen nicht findet.
 */

/** Filter-Pille, Auswahlkarte, Kachel: braucht am Element eine Rahmenstärke (`border`) */
export const GEWAEHLT = 'border-ws-muted bg-ws-raised font-semibold text-ws-text'
export const NICHT_GEWAEHLT = 'border-ws-line text-ws-muted hover:bg-ws-raised hover:text-ws-text'

/** Kurzform für selbst gebaute Auswahl-Knöpfe */
export function auswahlOptik(gewaehlt: boolean): string {
  return gewaehlt ? GEWAEHLT : NICHT_GEWAEHLT
}

/** Zeile mit gesetztem Häkchen (das Häkchen selbst bleibt grün) */
export const ZEILE_GEWAEHLT = 'bg-ws-raised'

/** Wie `GEWAEHLT`, für Radix-Bausteine mit `data-state="on"` (Segmente, Toggles) */
export const GEWAEHLT_STATE_ON =
  'data-[state=on]:border-ws-muted data-[state=on]:bg-ws-raised data-[state=on]:font-semibold data-[state=on]:text-ws-text'

/** Wie `GEWAEHLT`, für Radix-Radiogruppen mit `data-state="checked"` (Menü-Auswahl) */
export const GEWAEHLT_STATE_CHECKED =
  'data-[state=checked]:border-ws-muted data-[state=checked]:bg-ws-raised data-[state=checked]:font-semibold data-[state=checked]:text-ws-text'

/** Reiter: Unterstrich statt Fläche, für Radix-Bausteine mit `data-state="active"` */
export const REITER_AKTIV =
  'data-[state=active]:border-ws-text data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-ws-text data-[state=active]:shadow-none'

/** Menüpunkt: Fläche, halbfett und ein senkrechter Strich links (auch eingeklappt sichtbar) */
export const MENUEPUNKT_AKTIV =
  "data-[active=true]:bg-ws-raised data-[active=true]:font-semibold data-[active=true]:text-ws-text data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-full data-[active=true]:before:bg-ws-text data-[active=true]:before:content-['']"

/** Zähler, der nur informiert. Wartet etwas auf die Lehrkraft, ist er orange. */
export const ZAEHLER_NEUTRAL = 'border-ws-line bg-ws-raised text-ws-text'
export const ZAEHLER_WARTET = 'border-ws-orange/30 bg-ws-orange/15 text-ws-orange'
