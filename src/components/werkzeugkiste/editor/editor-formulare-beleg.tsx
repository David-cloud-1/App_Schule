'use client'

import { useEffect, useRef } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { Feld, Liste, s, type FormProps } from '@/components/werkzeugkiste/editor/formular-bausteine'
import { VORLAGEN, feldName, istBeleg, istBelegArt, type BelegBlock } from '@/lib/werkzeugkiste-belege'
import type { Block } from '@/lib/werkzeugkiste-editor'

/** Feld, zu dem ein Klick in „Zu prüfen“ springen soll; das Formular holt es beim Öffnen ab */
let gemerktesFeld: string | null = null
const SPRUNG_EREIGNIS = 'wk-beleg-feld'

/** Merkt das Feld für den Sprung aus „Zu prüfen“ vor (Schublade öffnet sich danach oder ist schon offen) */
export function springeZuBelegFeld(feld: string) {
  gemerktesFeld = feld
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SPRUNG_EREIGNIS))
}

/**
 * Formular des Blocks „Beleg“ (PROJ-164): Die Felder des Belegs lassen sich ändern, das Aussehen
 * der Vorlage nicht. Absichtliche Fehler stehen darunter, jeder lässt sich entfernen (der richtige
 * Wert kommt zurück, Zahl und Lösung passen sich an).
 */
export function BelegFormular({
  block,
  onChange,
  onFehlerEntfernen,
}: FormProps & {
  /** Entfernt den Fehler mit diesem Index (Seite und Lösung ändern sich mit, deshalb Sache der Schublade) */
  onFehlerEntfernen?: (index: number) => void
}) {
  const wurzel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fokus = () => {
      const feld = gemerktesFeld
      if (!feld || !wurzel.current) return
      const ziel = wurzel.current.querySelector<HTMLElement>(`[data-beleg-feld="${CSS.escape(feld)}"] :is(input, textarea)`)
      if (!ziel) return
      gemerktesFeld = null
      ziel.scrollIntoView({ block: 'center' })
      ziel.focus({ preventScroll: true })
    }
    // Die Schublade öffnet sich gerade erst: einen Augenblick warten, bis das Feld da ist
    const t = window.setTimeout(fokus, 50)
    window.addEventListener(SPRUNG_EREIGNIS, fokus)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener(SPRUNG_EREIGNIS, fokus)
    }
  }, [])

  if (!istBeleg(block) || !istBelegArt(block.art)) {
    return <p className="text-sm text-ws-orange">Diese Belegart kennt die Seite nicht. Der Quelltext lässt sich weiter bearbeiten.</p>
  }
  const b: BelegBlock = block
  const vorlage = VORLAGEN[b.art]
  // Füllt die Lehrkraft einen nicht gelieferten Beleg aus, ist er ab dann ein normaler Beleg
  const ohneLeerMarke = (neu: BelegBlock): Block => {
    if (!neu.nicht_geliefert) return neu as Block
    const gefuellt = Object.values(neu.felder ?? {}).some((w) => String(w ?? '').trim()) || (neu.positionen ?? []).some((z) => Object.values(z).some((w) => String(w ?? '').trim()))
    if (!gefuellt) return neu as Block
    const { nicht_geliefert: _weg, ...rest } = neu
    void _weg
    return rest as Block
  }
  const setzeFeld = (key: string, wert: string) => onChange(ohneLeerMarke({ ...b, felder: { ...(b.felder ?? {}), [key]: wert } }), `feld-${key}`)
  const fehlerMarken = new Map((b.fehler ?? []).map((f, i) => [f.feld, i + 1]))
  const fehlerHinweis = <span>Hier steckt ein absichtlicher Fehler.</span>

  return (
    <div ref={wurzel} className="space-y-6">
      {b.nicht_geliefert && (
        <p role="note" className="rounded-xl border border-ws-orange/30 bg-ws-orange/15 p-3 text-sm text-ws-orange">
          Von der KI nicht geliefert. Füll die Felder aus oder lösch den Beleg.
        </p>
      )}

      <div className="space-y-4">
        {vorlage.felder.map((f) => {
          const wert = s(b.felder?.[f.key])
          const nr = fehlerMarken.get(f.key)
          const lang = f.max > 60 || f.breite >= 6
          return (
            <div key={f.key} data-beleg-feld={f.key}>
            <Feld
              label={f.label}
              pflicht={f.pflicht}
              mehrzeilig={lang}
              zeilen={f.max > 200 ? 5 : 2}
              wert={wert}
              onChange={(v) => setzeFeld(f.key, v)}
              hinweis={
                // Ein absichtlich leeres Pflichtfeld ist kein Versehen: erst den Fehler nennen
                nr ? (
                  fehlerHinweis
                ) : wert.length > f.max ? (
                  <span className="text-ws-orange">Zu lang für den Beleg ({wert.length} von höchstens {f.max} Zeichen).</span>
                ) : f.pflicht && wert.trim() === '' ? (
                  <span className="text-ws-orange">Pflichtfeld, hier fehlt noch etwas.</span>
                ) : (
                  f.hinweis
                )
              }
            />
            </div>
          )
        })}
      </div>

      {vorlage.positionen && (
        <Liste
          titel="Positionen"
          einzahl="Position"
          eintraege={b.positionen ?? []}
          neu={() => Object.fromEntries(vorlage.positionen!.map((p) => [p.key, '']))}
          onChange={(l) => onChange(ohneLeerMarke({ ...b, positionen: l }), 'positionen')}
        >
          {(zeile, i, setze) => (
            <div className="grid gap-2 sm:grid-cols-2">
              {vorlage.positionen!.map((p) => (
                <div key={p.key} data-beleg-feld={`positionen.${i}.${p.key}`}>
                  <Feld
                    label={`Position ${i + 1}: ${p.label}`}
                    wert={s(zeile[p.key])}
                    onChange={(v) => setze({ ...zeile, [p.key]: v })}
                    hinweis={fehlerMarken.has(`positionen.${i}.${p.key}`) ? fehlerHinweis : undefined}
                  />
                </div>
              ))}
            </div>
          )}
        </Liste>
      )}

      {(b.fehler?.length ?? 0) > 0 && (
        <section aria-labelledby="beleg-fehler" className="space-y-2">
          <h3 id="beleg-fehler" className="text-sm font-semibold">
            Absichtliche Fehler in diesem Beleg
          </h3>
          <p className="text-sm text-ws-muted">Nur du siehst sie. Die Azubis bekommen den Beleg mit dem falschen Wert, aber ohne Hinweis.</p>
          <ul className="space-y-2">
            {b.fehler!.map((f, i) => (
              <li key={`${f.feld}-${i}`} className="flex gap-2 rounded-xl border border-ws-line bg-ws-bg p-3">
                <div className="min-w-0 flex-1 space-y-1 text-sm">
                  <p className="font-semibold">{feldName(b.art, f.feld)}</p>
                  <p>
                    Steht: <span className="font-medium">„{f.falsch || 'leer'}“</span> · Richtig: <span className="font-medium">„{f.richtig}“</span>
                  </p>
                  <p className="text-ws-muted">{f.begruendung}</p>
                </div>
                {onFehlerEntfernen && (
                  <Button
                    type="button"
                    variant="outline"
                    className={`${NEBENAKTION} shrink-0 self-start`}
                    onClick={() => onFehlerEntfernen(i)}
                    aria-label={`Fehler ${i + 1} entfernen: ${feldName(b.art, f.feld)}`}
                  >
                    <Trash2 className="mr-2 size-4" aria-hidden /> Entfernen
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
