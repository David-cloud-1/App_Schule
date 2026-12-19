'use client'

import { useMemo, useRef, useState } from 'react'
import { CheckCircle2, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { feldSetzen, feldSichtbar, findeWerkzeug, type Ablauf, type AblaufEinstellungen, type Werkzeug } from '@/lib/werkzeugkiste'
import { FALL_MAX_ZEICHEN, FALL_MIN_ZEICHEN, belegeAusEinstellung, pruefeFall, unpassendeBelege, vorwahl } from '@/lib/werkzeugkiste-belege'
import { FeldAnsicht } from '@/components/werkzeugkiste/schritt-einstellungen'
import { Hinweis } from '@/components/werkzeugkiste/schritt-skript'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'

const FELD = 'min-h-11 rounded-xl border-ws-line bg-ws-bg text-ws-text focus-visible:ring-ws-green'

const FALL_DIREKT = ['fehler', 'fehlerzahl']

const BEISPIEL = 'Komplettladung Kühlware von Nürnberg nach Mailand, 18 Paletten, Zahlung per Nachnahme'

/** Einstellungen der Belege-Werkstatt in `AblaufEinstellungen`-Form lesen (fehlende Werte → Standard des Werkzeugs) */
export function belegeVorwahlFuer(einstellungen: AblaufEinstellungen, fall: string): string {
  return vorwahl({
    verkehrstraeger: einstellungen.verkehrstraeger ?? 'strasse',
    raum: einstellungen.raum ?? 'national',
    fall,
  }).join(',')
}

/**
 * Schritt 1 der Belege-Werkstatt (PROJ-164): Fall beschreiben, Verkehrsträger, national/grenzüberschreitend,
 * Belege zum Anhaken (vorgewählt nach Fall, jede Vorwahl änderbar), Fehler zum Finden, mehr Optionen.
 * Solange die Lehrkraft die Belege nicht selbst ändert, folgt die Vorwahl dem Fall.
 */
export function FallEingabe({
  werkzeug,
  fall,
  setFall,
  einstellungen,
  setEinstellungen,
  deaktiviert,
}: {
  werkzeug: Werkzeug
  fall: string
  setFall: (f: string) => void
  einstellungen: AblaufEinstellungen
  setEinstellungen: (e: AblaufEinstellungen) => void
  deaktiviert?: boolean
}) {
  const handgewaehlt = useRef(false)
  const [beruehrt, setBeruehrt] = useState(false)
  const laenge = fall.trim().length
  const problem = pruefeFall(fall)
  const zeigeProblem = !!problem && (beruehrt || laenge > FALL_MAX_ZEICHEN)

  const sichtbar = werkzeug.felder.filter((f) => feldSichtbar(f, einstellungen))
  // Im Fall-Schritt gehört „Fehler zum Finden“ zur Hauptsache (Spec), in Schritt 2 steht er unter „Mehr Optionen“
  const imFallDirekt = (f: { id: string; ort: string }) => f.ort === 'direkt' || FALL_DIREKT.includes(f.id)
  const direkt = sichtbar.filter(imFallDirekt)
  const mehr = sichtbar.filter((f) => !imFallDirekt(f))

  const hinweise = useMemo(
    () =>
      unpassendeBelege(belegeAusEinstellung(einstellungen.belege), {
        verkehrstraeger: einstellungen.verkehrstraeger ?? 'strasse',
        raum: einstellungen.raum ?? 'national',
      }),
    [einstellungen.belege, einstellungen.verkehrstraeger, einstellungen.raum],
  )

  /** Eine Einstellung ändern; Verkehrsträger, Transport und Fall passen die Belege an, solange sie nicht von Hand gewählt wurden */
  function aendere(next: AblaufEinstellungen, neuerFall = fall) {
    if (!handgewaehlt.current) next = { ...next, belege: belegeVorwahlFuer(next, neuerFall) }
    setEinstellungen(next)
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Label htmlFor="wk-fall" className="text-sm font-semibold text-ws-text">
          Fall
        </Label>
        <Textarea
          id="wk-fall"
          value={fall}
          disabled={deaktiviert}
          maxLength={FALL_MAX_ZEICHEN + 200}
          onChange={(e) => {
            setFall(e.target.value)
            if (!handgewaehlt.current) setEinstellungen({ ...einstellungen, belege: belegeVorwahlFuer(einstellungen, e.target.value) })
          }}
          onBlur={() => setBeruehrt(true)}
          placeholder={`z. B. ${BEISPIEL}`}
          aria-invalid={zeigeProblem}
          aria-describedby="wk-fall-info"
          className={cn(FELD, 'min-h-32 resize-y leading-relaxed', zeigeProblem && 'border-ws-orange')}
        />
        <p id="wk-fall-info" className={cn('text-sm', zeigeProblem ? 'text-ws-orange' : 'text-ws-faint')}>
          {zeigeProblem
            ? problem
            : laenge === 0
              ? `Ein, zwei Sätze genügen (mindestens ${FALL_MIN_ZEICHEN} Zeichen).`
              : `${laenge.toLocaleString('de-DE')} von höchstens ${FALL_MAX_ZEICHEN.toLocaleString('de-DE')} Zeichen`}
        </p>
      </div>

      {direkt.map((f) => (
        <FeldAnsicht
          key={f.id}
          feld={f}
          einstellungen={einstellungen}
          optionen={null}
          optionenFehler={false}
          onChange={(wert) => {
            if (f.id === 'belege') handgewaehlt.current = true
            aendere(feldSetzen(werkzeug.id, einstellungen, f.id, wert))
          }}
        />
      ))}

      {hinweise.length > 0 && (
        <Hinweis ton="warnung">
          <span className="font-semibold">{hinweise.join(' ')}</span>
          <span className="mt-1 block text-ws-muted">Du kannst trotzdem weitermachen.</span>
        </Hinweis>
      )}

      {mehr.length > 0 && (
        <Collapsible className="border-t border-ws-line pt-4">
          <CollapsibleTrigger className="group flex min-h-11 items-center gap-2 rounded-xl text-sm text-ws-muted hover:text-ws-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green">
            <ChevronDown className="size-4 -rotate-90 transition-transform duration-200 group-data-[state=open]:rotate-0" aria-hidden />
            Mehr Optionen
            <span className="text-ws-faint">· {mehr.map((f) => f.label).join(', ')}</span>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {mehr.map((f) => (
                <FeldAnsicht
                  key={f.id}
                  feld={f}
                  einstellungen={einstellungen}
                  optionen={null}
                  optionenFehler={false}
                  onChange={(wert) => aendere(feldSetzen(werkzeug.id, einstellungen, f.id, wert))}
                />
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      <p className="text-sm text-ws-faint">Bitte keine echten Firmen oder Personen nennen. Die KI denkt sich alle Namen aus.</p>
    </div>
  )
}

/** Schritt 1 eines angelegten Belege-Ablaufs: der beschriebene Fall mit Möglichkeit zum Neuanfang */
export function FallErgebnis({ ablauf, andererFall }: { ablauf: Ablauf; andererFall?: () => void }) {
  const fall = ablauf.kennzahlen?.fall
  const werkzeug = findeWerkzeug(ablauf.werkzeug)
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-2xl border border-ws-green/30 bg-ws-green/10 p-5 sm:flex-row sm:items-center">
        <CheckCircle2 className="size-6 shrink-0 text-ws-green" aria-hidden />
        <div className="grid min-w-0 flex-1 gap-1">
          <span className="font-semibold">Fall gespeichert</span>
          <span className="text-sm text-ws-muted line-clamp-4" title={fall}>
            {fall ?? 'Der Fall liegt vor.'}
          </span>
        </div>
        {andererFall && (
          <Button variant="outline" onClick={andererFall} className={NEBENAKTION}>
            Anderer Fall
          </Button>
        )}
      </div>
      {werkzeug && <p className="text-sm text-ws-muted">{werkzeug.beschreibung}</p>}
    </div>
  )
}
