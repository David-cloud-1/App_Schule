'use client'

import { useState } from 'react'
import { BookOpen, CircleAlert, CircleCheck, CircleHelp, CircleX, FileSignature } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AdminSegmented } from '@/components/admin/admin-segmented'
import {
  ANTWORT_TITEL,
  EMPFAENGER,
  angelegenheitenFuer,
  type Antwort,
  type AntwortArt,
  type Empfaenger,
} from '@/lib/leitlinien/weitergabe'
import { cn } from '@/lib/utils'

const SYMBOL: Record<AntwortArt, React.ReactNode> = {
  pflicht: <CircleCheck className="size-6 shrink-0" aria-hidden />,
  'nicht-vorgesehen': <CircleX className="size-6 shrink-0" aria-hidden />,
  'mit-einwilligung': <FileSignature className="size-6 shrink-0" aria-hidden />,
  'auf-verlangen': <CircleAlert className="size-6 shrink-0" aria-hidden />,
  'nicht-geregelt': <CircleHelp className="size-6 shrink-0" aria-hidden />,
}

/** Farbe nur als Zusatz: Symbol und Überschrift der Antwort sagen es auch ohne Farbe */
const FARBE: Record<AntwortArt, string> = {
  pflicht: 'border-ws-blue/30 bg-ws-blue/15 text-ws-blue',
  'nicht-vorgesehen': 'border-ws-red/30 bg-ws-red/15 text-ws-red',
  'mit-einwilligung': 'border-ws-orange/30 bg-ws-orange/15 text-ws-orange',
  'auf-verlangen': 'border-ws-blue/30 bg-ws-blue/15 text-ws-blue',
  'nicht-geregelt': 'border-ws-line bg-ws-raised text-ws-text',
}

/**
 * „Darf ich weitergeben?“ (PROJ-124): an wen, was, wie. Die Auswahl lebt nur in diesem Fenster; sie steht
 * nicht in der Adresse und wird nirgends gespeichert.
 */
export function WeitergabeHilfe({ onZumOriginal }: { onZumOriginal: (zitat: string) => void }) {
  const [wen, setWen] = useState<Empfaenger>('betrieb')
  const [was, setWas] = useState<string | null>(null)
  const [wie, setWie] = useState<string | null>(null)

  const liste = angelegenheitenFuer(wen)
  const gewaehlt = liste.find((a) => a.id === was) ?? null
  const wege = gewaehlt?.wege ?? null
  const weg = wege?.find((w) => w.id === wie) ?? null
  const antwort: Antwort | null = gewaehlt ? (gewaehlt.antwort ?? weg?.antwort ?? null) : null

  return (
    <div className="max-w-3xl space-y-6">
      <p className="text-base text-ws-muted">
        Drei kurze Fragen, dann steht da, was die Leitlinie sagt. Es wird nichts gespeichert.
      </p>

      <div className="space-y-2">
        <p className="text-sm font-medium text-ws-text" id="wh-wen">
          1. An wen?
        </p>
        <AdminSegmented
          ariaLabel="An wen soll etwas weitergegeben werden?"
          value={wen}
          onChange={(v) => {
            setWen(v)
            setWas(null)
            setWie(null)
          }}
          options={EMPFAENGER.map((e) => ({ value: e.id, label: e.label }))}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="wh-was" className="text-sm font-medium text-ws-text">
          2. Was?
        </Label>
        <Select
          value={was ?? undefined}
          onValueChange={(v) => {
            setWas(v)
            setWie(null)
          }}
        >
          <SelectTrigger id="wh-was" className="h-11 max-w-md bg-ws-bg border-ws-line text-ws-text">
            <SelectValue placeholder="Bitte wählen" />
          </SelectTrigger>
          <SelectContent className="bg-ws-surface border-ws-line text-ws-text">
            {liste.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {wege && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-ws-text">3. Wie?</p>
          <AdminSegmented
            ariaLabel="Auf welchem Weg soll es weitergegeben werden?"
            value={(wie ?? '') as string}
            onChange={setWie}
            options={wege.map((w) => ({ value: w.id, label: w.label }))}
          />
        </div>
      )}

      <div aria-live="polite" className="space-y-3">
        {antwort && (
          <section className={cn('space-y-3 rounded-2xl border p-4', FARBE[antwort.art])}>
            <h3 className="flex items-start gap-2 text-lg font-bold">
              {SYMBOL[antwort.art]}
              <span>{ANTWORT_TITEL[antwort.art]}</span>
            </h3>
            <p className="text-base leading-relaxed text-ws-text">{antwort.text}</p>
            {antwort.hinweise && (
              <ul className="list-disc space-y-1 pl-5 text-base leading-relaxed text-ws-text">
                {antwort.hinweise.map((h) => (
                  <li key={h.zitat}>{h.text}</li>
                ))}
              </ul>
            )}
            <p className="text-sm text-ws-text">
              <span className="font-medium">Fundstelle:</span> {antwort.fundstelle}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => onZumOriginal(antwort.zitat)}
              className="min-h-11 rounded-xl border-ws-muted bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
            >
              <BookOpen className="mr-2 size-4" aria-hidden />
              Stelle im Originaltext zeigen
            </Button>
          </section>
        )}
        {wege && !weg && gewaehlt && <p className="text-base text-ws-muted">Wähle noch, auf welchem Weg.</p>}
      </div>

      <p className="text-sm text-ws-muted">
        Das ist keine Rechtsberatung. Für Einzelfälle fragt die Schulleitung oder die Rechtsabteilung. Verbindlich ist das PDF der Schulleitung.
      </p>
    </div>
  )
}
